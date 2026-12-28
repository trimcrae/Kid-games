#!/usr/bin/env python3
"""Align the printed words with reviewed local MP3s for tap-to-read.

This optional authoring step uses a local Wav2Vec2 English CTC model.
It never changes a recording or substitutes recognized text for the book.
See tools/README.md for the model format.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys

import numpy as np
import onnxruntime as ort

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "games/spooky-stories/audio"))
import build_audio as audio


def emissions(session, path):
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", path,
                                   "-ac", "1", "-ar", "16000", "-f", "f32le", "-"])
    signal = np.frombuffer(raw, dtype=np.float32)
    signal = (signal - signal.mean()) / np.sqrt(signal.var() + 1e-7)
    logits = session.run(None, {"input_values": signal[None, :]})[0][0]
    if not np.isfinite(logits).all():
        raise ValueError(f"Invalid scores for {path.name}")
    return logits


def align(logits, text, vocab, runs):
    words = [w for w in text.upper().split() if re.search("[0-9A-ZÀ-ɏ]", w)]
    if not words or any(re.search("[0-9À-ɏ]", w) for w in words):
        raise ValueError(f"Provide a spoken spelling for {text!r}")
    # A hyphenated word has one tap target even when it sounds like two words.
    chars = [re.sub("[^A-Z']+", "|", w.replace("’", "'")).strip("|'") for w in words]
    letters = [vocab[ch] for ch in "|".join(chars) + "|"]
    # Viterbi path through the printed letters and optional blank frames.
    # An intervening blank is required only for repeated letters.
    labels = np.zeros(2 * len(letters) + 1, dtype=int)
    labels[1::2] = letters
    skip = np.zeros_like(labels, dtype=bool)
    skip[2:] = (labels[2:] != 0) & (labels[2:] != labels[:-2])
    best = np.full(len(labels), -np.inf, dtype=np.float32)
    best[0] = 0
    back = np.empty((len(logits), len(labels)), dtype=np.uint8)
    for i, frame in enumerate(logits):
        options = np.stack([best, np.roll(best, 1), np.roll(best, 2)])
        options[1, 0] = -np.inf
        options[2, ~skip] = -np.inf
        best = options.max(axis=0) + frame[labels]
        back[i] = options.argmax(axis=0)
    state = len(labels) - 2 + int(best[-1] > best[-2])
    if not np.isfinite(best[state]):
        raise ValueError("No alignment")
    path = np.empty(len(logits), dtype=int)
    for i in reversed(range(len(logits))):
        path[i] = state
        state -= int(back[i, state])
    starts = []
    pos = 0
    for word in chars:
        # Wav2Vec2 emits one frame per 20 ms. Consonants often start
        # just before the first strong prediction for a letter.
        t = int(np.searchsorted(path, pos * 2 + 1)) * 20 - 40
        for a, _ in runs:
            if abs(t - a * 1000) < 70:
                t = min(t, round(a * 1000))
                break
        starts.append(max(starts[-1] + 20, t) if starts else 0)
        pos += len(word) + 1
    if starts[-1] >= runs[-1][1] * 1000:
        raise ValueError(f"Last word falls outside speech for {text!r}")
    return starts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("vocab", type=Path)
    parser.add_argument("--force", action="store_true", help="Recompute existing word starts")
    args = parser.parse_args()
    vocab = json.loads(args.vocab.read_text(encoding="utf-8"))
    if vocab["<pad>"] != 0:
        parser.error("Expected blank token 0")
    options = ort.SessionOptions()
    options.intra_op_num_threads = 3
    session = ort.InferenceSession(str(args.model), sess_options=options,
                                   providers=["CPUExecutionProvider"])
    entries = audio.manifest(audio.HERE)
    count = 0
    for folder, name, text, fp in audio.pages():
        if folder != audio.HERE or re.search(r"-q\d+$", name):
            continue
        entry = entries.get(name, {})
        if not entry.get("source") or ("wordMs" in entry and not args.force):
            continue
        path = folder / (name + ".mp3")
        if entry["text"] != fp or entry["revision"] != audio.digest(path):
            raise ValueError(f"Check the recording and text of {name}")
        entry["wordMs"] = align(emissions(session, path), text, vocab, entry["voice"][0])
        count += 1
    if count:
        audio.write_manifest(audio.HERE, entries)
    print(f"Aligned {count} story pages.")


if __name__ == "__main__":
    main()
