#!/usr/bin/env python3
"""Prepare page cues and import reviewed OpenAI Sound story readings.

Run with --plan to print the script, or --import-take WAV CUES.json to
split one finished reading into local MP3s. See tools/README.md.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ADVENTURE = ROOT / "games/adventure/audio"
SOURCES = [HERE.parent / name for name in ("storybook.js", "classics.js", "family-stories.js", "volume-two.js", "ellie-stories.js")]
# Listening for pauses: the voice is "sounding" while a 10 ms window's RMS
# level is above this fraction of the loudest window in the sentence, and a
# quiet stretch only counts as a pause once it is this long. Rendered speech
# has closure gaps inside words of up to ~100 ms (the "p" in "pumpkin"); a
# real pause at a comma or dash is 150-400 ms. Sentence ends run longer.
SPEECH_LEVEL = 0.03
MIN_PAUSE = 0.12


def fingerprint(text):
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:12]


def pages():
    # Match the source contract in tests/storybook-library.cjs. The quiz
    # section can repeat an earlier book id without repeating its pages.
    src = "\n".join(path.read_text(encoding="utf-8") for path in SOURCES)
    books = {}
    for match in re.finditer(r'\b(id|text|ending|ask):\s*"((?:[^"\\]|\\.)*)"', src):
        key, value = match[1], json.loads('"' + match[2] + '"')
        if key == "id":
            story = value
            book = books.setdefault(story, {})
            page = question = 0
        elif key == "ask":
            book[f"{story}-q{question}"] = value
            question += 1
        else:
            book[f"{story}-{page}"] = value
            page += 1
    for book in books.values():
        for name, raw in book.items():
            yield HERE, name, strip_emoji(raw), fingerprint(clean(raw))
    lines = subprocess.check_output(["node", ROOT / "tools/extract_texts.js", "--stories"])
    for entry in json.loads(lines):
        yield ADVENTURE, entry["file"], entry["text"], fingerprint(entry["text"])


def strip_emoji(text):
    return re.sub(r'[\U0001F300-\U0001FAFF✨⭐❤️]', '', text).strip()


# Preserve the original text fingerprints used by the reader tests.
CAPS_WORD = re.compile(r"\b[A-Z][A-Z']*[A-Z]\b")


def soften_caps(t):
    def lower_one(m):
        w = m.group(0).lower()
        before = t[:m.start()].rstrip(' "\'([')  # quotes/brackets don't count
        if not before or before[-1] in '.!?':    # still starts a sentence
            return w[0].upper() + w[1:]
        return w
    return CAPS_WORD.sub(lower_one, t)


def clean(t):
    # strip decorative emojis, normalise curly quotes/dashes for clear TTS
    t = strip_emoji(t)
    t = (t.replace('“', '"').replace('”', '"')
           .replace('’', "'").replace('‘', "'")
           .replace('—', ', ').replace('…', '...'))
    t = soften_caps(t)
    return re.sub(r'\s+', ' ', t.replace(' , ', ', ')).strip()


def speech_runs(pcm, rate):
    """Where the voice is sounding in a recorded page: [[start, end], ...]
    in seconds, in order, with the pauses (>= MIN_PAUSE of quiet) left out.
    Leading and trailing silence are dropped too, so the first run starts
    when the narrator actually begins to speak."""
    n = len(pcm) // 2
    samples = struct.unpack("<%dh" % n, pcm[:n * 2])
    win = max(1, int(rate * 0.01))
    levels = []
    for i in range(0, n - win + 1, win):
        w = samples[i:i + win]
        levels.append((sum(v * v for v in w) / win) ** 0.5)
    if not levels or max(levels) < 200:
        raise ValueError("Silent page")
    thr = max(max(levels) * SPEECH_LEVEL, 40.0)
    step = win / rate
    runs, on, start = [], False, 0.0
    for k, lv in enumerate(levels):
        if lv > thr and not on:
            on, start = True, k * step
        elif lv <= thr and on:
            on = False
            runs.append([start, k * step])
    if on:
        runs.append([start, len(levels) * step])
    merged = []
    for r in runs:
        if merged and r[0] - merged[-1][1] < MIN_PAUSE:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    merged = [r for r in merged if r[1] - r[0] >= 0.04]
    return [[round(a, 3), round(b, 3)] for a, b in merged]


RATE = 32000
VARIABLE = {HERE: "SPOOKY_NARRATION", ADVENTURE: "ADVENTURE_NARRATION"}


def manifest(folder):
    path = folder / "manifest.js"
    if not path.exists():
        return {}
    script = path.read_text(encoding="utf-8")
    return json.loads(script.split("window." + VARIABLE[folder] + " = ")[1].rstrip(";\n"))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:16]


def decode(path):
    return subprocess.check_output(["ffmpeg", "-v", "error", "-i", path,
                                    "-ac", "1", "-ar", str(RATE), "-f", "s16le", "-"])


def encode(pcm, path):
    # Keep a little room on either side of speech. Reject a cut through
    # a spoken word rather than clipping the end of a page.
    runs = speech_runs(pcm, RATE)
    duration = len(pcm) / (2 * RATE)
    if not runs or runs[0][0] < .04 or runs[-1][1] > duration - .04:
        raise ValueError(f"Check page boundaries for {path.name}")
    start = int(max(0, runs[0][0] - .18) * RATE)
    end = int((runs[-1][1] + .25) * RATE)
    subprocess.run(["ffmpeg", "-v", "error", "-f", "s16le", "-ac", "1", "-ar", str(RATE),
                    "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-ar", str(RATE), "-c:a", "libmp3lame", "-b:a", "96k", path],
                   input=pcm[start*2:end*2], check=True)
    # One continuous reading. The reader distributes words across all
    # measured runs, including the natural pauses between sentences.
    intervals = speech_runs(decode(path), RATE)
    if not intervals:
        raise ValueError(f"No speech in {path.name}")
    return [intervals]


def import_take(wav, cues, catalog):
    if not cues:
        raise ValueError("No pages supplied")
    pcm = decode(wav)
    folder = catalog[cues[0]["name"]][0]
    entries = manifest(folder)
    with tempfile.TemporaryDirectory() as tmp:
        staged = []
        for i, cue in enumerate(cues):
            name = cue["name"]
            target, script, fp = catalog[name]
            if target != folder or cue["text"] != script or not re.fullmatch(r'[\w-]+', name):
                raise ValueError(f"Page or script mismatch for {name}")
            start = (cues[i-1]["end"] + cue["start"]) / 2 if i else 0
            end = (cue["end"] + cues[i+1]["start"]) / 2 if i+1 < len(cues) else len(pcm)/(2*RATE)
            if not start <= cue["start"] < cue["end"] <= end:
                raise ValueError(f"Invalid cue for {name}")
            path = Path(tmp) / (name + ".mp3")
            if path.exists():
                raise ValueError(f"Repeated cue for {name}")
            runs = encode(pcm[2*round(start*RATE):2*round(end*RATE)], path)
            entry = dict(text=fp, source="OpenAI Sound", revision=digest(path))
            if folder == HERE:
                entry["voice"] = runs
            entries[name] = entry
            staged.append(path)
        for path in staged:
            (folder / path.name).write_bytes(path.read_bytes())
        write_manifest(folder, entries)


def write_manifest(folder, entries):
    lines = ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in sorted(entries.items()))
    (folder / "manifest.js").write_text(
        "/* Generated by games/spooky-stories/audio/build_audio.py.\n"
        "   text identifies the script, revision identifies the MP3.\n"
        "   voice holds groups of voiced intervals in seconds. */\n"
        "window." + VARIABLE[folder] + " = {\n" + lines + "\n};\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--plan", action="store_true")
    action.add_argument("--check", action="store_true")
    action.add_argument("--import-take", nargs=2, type=Path, metavar=("WAV", "CUES"))
    args = parser.parse_args()
    catalog = {name: (folder, text, fp) for folder, name, text, fp in pages()}
    if args.import_take:
        wav, cues = args.import_take
        import_take(wav, json.loads(cues.read_text(encoding="utf-8")), catalog)
        return
    entries = {folder: manifest(folder) for folder in VARIABLE}
    pending = []
    for name, (folder, text, fp) in catalog.items():
        clip = folder / (name + ".mp3")
        entry = entries[folder].get(name, {})
        if not clip.exists() or entry.get("text") != fp or (
                entry.get("revision") and entry["revision"] != digest(clip)):
            pending.append(dict(name=name, text=text))
    if args.plan:
        print(json.dumps(pending, indent=2, ensure_ascii=False))
    elif pending:
        raise SystemExit("Missing or stale narration: " + ", ".join(p["name"] for p in pending))
    else:
        print(f"Checked {len(catalog)} story recordings.")


if __name__ == "__main__":
    main()
