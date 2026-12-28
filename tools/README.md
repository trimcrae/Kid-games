# Audio tools

## Storybook and Adventure

Generate the story readings in OpenAI Sound through the connected account.
No application key or runtime service is needed. Keep the WAV and matching
continuation privately. Only publish the page MP3s and manifests.

With Python 3, Node and ffmpeg installed, list missing or changed lines from
the repository root.

```sh
python3 games/spooky-stories/audio/build_audio.py --plan
```

Group the returned `name` and `text` entries by story, keeping each game
separate. Add `start` and `end` seconds to each row in a JSON array. Allow
roughly 130 words per minute, a short lead-in, 1.25 seconds of quiet between
pages and a final second for the voice to trail off. Send the timed text
(without filenames) to Sound. Ask for an expressive, unhurried read to one
child with distinct page pauses and a consistent close studio voice. Listen
against the printed words. Adjust cue boundaries to fall in quiet gaps.
Import each finished reading using the same timed array with filenames.

```sh
python3 games/spooky-stories/audio/build_audio.py --import-take reading.wav cues.json
python3 games/spooky-stories/audio/build_audio.py --check
node tests/storybook-library.cjs
```

The importer checks the script before writing, trims each page, normalizes
loudness, measures speech intervals for word highlighting and gives each
recording a content revision for offline caches. Verify page changes and
replay in the browser. CI checks the committed readings. It never generates
story audio. The original clips remain for stories without a full new reading.

For closer tap-to-read timing, align the printed words with each new storybook
page after importing it. This optional local step uses NumPy and ONNX Runtime
with `onnx/model_quantized.onnx` and `vocab.json` from
[Xenova/wav2vec2-base-960h](https://huggingface.co/Xenova/wav2vec2-base-960h).
Keep both files outside the repository.

```sh
python3 tools/align_story_words.py /path/to/model_quantized.onnx /path/to/vocab.json
node tests/storybook-library.cjs
node tests/storybook-narration.cjs
```

The aligner records the start of each tappable word in milliseconds. It
skips pages with existing timings unless passed `--force`. A new import clears
any previous word starts for the replaced clip. The reader can still estimate
word timing from speech intervals until that page is aligned.

## Other game prompts

| Game | Clips | What's spoken |
|------|------:|---------------|
| `princess-dressup` | 44 | "Can you find the letter/number X?", praise, etc. (Ellie, 3, is a pre-reader — this one matters most.) |
| `word-wizard` | 49 | each spelling word + "You did it!" |
| `spelling-bee` | 1 | "Pangram!" |
| `mad-libs` | 0 | dynamic (kids' own words) — no voice by design |
| `craepets` | ~800 | the whole script in `games/craepets/lines.js`: every question and lesson at the Tiny and Little levels, praise, the pet's chatter, the prize wheel, book facts, and every rival's lines (The Shade most of all). Numbers, letters and short fragments are stitched together at play time ("You have" + "9" + "berries, and you eat" + "3" + …), and `audio/manifest.js` (also generated) tells the page which clips exist so it never asks for a missing one. |

## Regenerating non-story clips

Run from the repo root:

```bash
pip install piper-tts imageio-ffmpeg
node tools/extract_texts.js > manifest.json   # exact lines + filenames
python3 tools/build_audio.py manifest.json     # add --force to rebuild all
```

`extract_texts.js` derives every clip's filename from the same tokens the
runtime uses (e.g. `find-letter-a`, `word-fox`, `pangram`, `q-how-many`), so
the audio always matches what a game asks for. The ~60 MB voice model is
downloaded once into `tools/voices/` (gitignored); only the small `.mp3` clips
are committed. `build_audio.py` feeds Piper one sentence at a time and stitches
real silence between them (a multi-sentence render can come out as static),
checks every clip for that static before encoding it, and writes
`games/craepets/audio/manifest.js`.

You don't have to run this by hand: **`.github/workflows/build-game-audio.yml`**
runs it on every push that changes a spoken line (or from the Actions tab)
and commits the new clips back, because the GitHub runners can reach the voice
model when a sandbox can't.

> Note: huggingface (Piper's default voice host) may be blocked; the script
> fetches the identical lessac model from a GitHub release mirror instead.

## `build-word-lists.mjs` — Word Bridge's answer lists

Tops up `games/word-bridge/data.js` from reference data (WordNet's "is a
kind of" tree, `world-countries`, `minecraft-data`, and a frequency-graded
English list) so the game never turns down a real answer. Hand-written
answers are always kept — the script only ever adds.

```bash
mkdir -p /tmp/wb && cd /tmp/wb && npm init -y
npm i wordnet-db world-countries minecraft-data wordlist-english
cd /path/to/repo && NODE_PATH=/tmp/wb/node_modules node tools/build-word-lists.mjs
```

Those four packages are author-time only; the game itself still ships as
plain files with no dependencies. If you ever see a kid's real answer
rejected, add the word to `EXTRA` in the script (or straight into
`data.js`) and re-run — the play-test has a coverage check that guards it.


## `craepets-art/render.py` — the Craepets clay art

Every Craepet, its egg, the petpets and all 27 wardrobe items are modelled
from primitives in Blender and rendered with Cycles on the CPU (no GPU, no
image model: the shapes are code and the light is physics). Each species gets
one sprite sheet in `games/craepets/art/`: six expression frames in white
clay plus a colour-ID mask each (red = body, green = accent), and every hat,
pair of glasses and scarf rendered ON that species with its body hidden but
occluding, so a hat sits right on a flat Zibbit head or between a Snorbit's
ears. `pets.js` paints the white clay through the player's palette at play
time, which is how one render becomes Berry Red, Rainbow or Starry Night.

```bash
pip install bpy pillow                       # Blender as a Python module
python3 tools/craepets-art/render.py         # everything (~20 min, 4 cores)
python3 tools/craepets-art/render.py --species blorb --frames idle --samples 12
python3 tools/craepets-art/render.py --only egg,petpets --force
```

Sheets that already exist are skipped unless `--force`. Pushing a change to
`render.py` triggers `.github/workflows/render-craepets-art.yml`, which
renders on a GitHub runner and commits the sheets back.
