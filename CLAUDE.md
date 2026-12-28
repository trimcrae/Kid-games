# Guidance for Claude Code agents working in this repo

This file is read automatically by Claude Code. Follow it on every task.

## ⭐ Branching & merging — ALWAYS MERGE TO MAIN

**Every change must end up on `main`.** Do your work on a feature branch if
one is assigned, but you are **not finished until the work is merged into
`main` and `main` is pushed to origin.** Do not leave changes parked on a
feature branch waiting for a human to merge.

Standard flow:

```bash
# 1. develop on your branch and commit
git checkout -b <feature-branch>   # if not already on it
git add -A && git commit -m "…"

# 2. merge into main
git checkout main
git pull origin main               # get latest first
git merge --no-ff <feature-branch>

# 3. push main
git push -u origin main
```

GitHub Pages deploys from `main`, so merging to `main` is what actually
publishes a game to the live site (https://trimcrae.github.io/kid-games/).

You do **not** need to open a pull request unless the user explicitly asks
for one — merging straight to `main` is the expected workflow here.

## About this project

The McRae Family Arcade — a collection of free, browser-based **educational**
games for the kids, served as static files on GitHub Pages. No build step, no
dependencies, no logins.

- **Every game must teach something** (counting, letters, spelling, shapes,
  music, geography, logic, storytelling, …). Put what it teaches in the blurb.
- Plain HTML/CSS/vanilla JS only. No frameworks, no bundlers.
- Big tap targets, bright colours; must work with finger, mouse, or trackpad.

## How to add a game

1. Create a folder under `games/` (copy `games/_template/` to start).
2. Build `index.html` (+ a `.js` file if needed) inside it. Link the shared
   stylesheet at `../../assets/css/style.css` and reuse its classes/variables.
3. Register it by adding a block to the top of `assets/js/games.js`
   (the `GAMES` list) — that's the only file that controls the menu.
4. Save browser state with `localStorage` so kids keep their progress.

## The kids (tailor games to them)

- **Jeannie** (7) — strong reader (~4th grade) → words, vocabulary, stories.
- **Cory** (6) — loves math, grids & Minecraft (~4th-grade math) → number,
  logic & grid games.
- **Ellie** (3) — loves dresses & princesses → bright letter/colour/counting.
- **Kieran** — the baby 👶.
- **Shannon** — mum 👩. She plays too: give grown-ups a real difficulty
  tier where a game has levels (see Craepets), and tag her in `kids:`
  on anything an adult would actually open.
- **Tristan** — dad 👨, born 12 June 1993 (turns 34 on 12 June 2027). Same
  grown-up tier as Shannon; tag him in `kids:` alongside her.

## Generating assets that need the internet (audio & art)

The sandboxed dev environment's outbound proxy blocks most hosts (HuggingFace,
GitHub asset CDNs, image APIs, etc.), so assets that must be fetched or
model-generated **can't be produced in the sandbox**. **GitHub Actions runners
have open internet, so let the pipelines do it.** Commit the source change
(story text, art manifest, …) and push; a workflow renders the asset and
commits it back:

- **Story narration** uses OpenAI Sound through the connected account.
  Read `tools/README.md` for generating and importing reviewed readings.
  `.github/workflows/build-audio.yml` checks Storybook and Adventure clips.
  The separate Piper workflow is only for non-story game prompts.
- **Story art** → `.github/workflows/generate-art.yml` fetches painterly PNGs.
- **Photo Expedition's real photographs** → `.github/workflows/fetch-expedition-photos.yml`
  runs `tools/fetch-expedition-photos.mjs`, which searches Wikimedia Commons
  for **Featured pictures** (then Quality images) matching each entry in
  `games/photo-expedition/photos-manifest.json` — by Commons category
  (`deepcat:`) and search terms, accepted only when a `must` pattern matches
  the picture's title/categories — and commits the JPEGs plus
  `photos/manifest.js` (photographer, licence, source page: the game shows the
  credit under every picture). To add or fix a subject, edit the manifest
  entry (delete the old `.jpg` to re-fetch it) and push. Never use
  image-generation models for this game's field guide: it exists to show
  the kids real photographs by real photographers.
- **Photo Expedition's satellite views** → `.github/workflows/fetch-expedition-satellite.yml`
  runs `tools/fetch-expedition-satellite.mjs`: five NASA Blue Marble views per
  site (public domain, GIBS WMS, no key) into `games/photo-expedition/satellite/`
  for the fly-in from space. Google Earth / Street View need API keys and
  billing, so they are deliberately not used.
- **Photo Expedition's 360° viewpoints** → `.github/workflows/fetch-expedition-panoramas.yml`
  runs `tools/fetch-expedition-panoramas.mjs`: one free equirectangular
  photograph per site from Commons (`games/photo-expedition/panoramas-manifest.json`),
  2:1 and filed as a panorama, tripod shots only. Few remote places have one;
  a site without a panorama simply has no tripod in its world.

**Never use image-generation models for Craepets**. Craepets art is code-drawn only: the creatures, egg,
petpets and wardrobe are **built from spheres, cones and tubes in Blender**
(`tools/craepets-art/render.py`, run headless via the `bpy` pip package on the
CPU), grown a coat of real Cycles hair so they look like small animals rather
than toys, lit like a wildlife photo, and rendered as white-fur WebP sprite
sheets + lossless colour-ID masks into `games/craepets/art/`; `pets.js` tints
them with the player's palette in linear light in the browser. Scenery is pixel-rasterised SVG in `scenery.js`, the sky is WebGL in
`sky.js`, and crayon pages are in `crayon.js`. A free image API once returned
an inappropriate image for a "blob creature" prompt; that route is closed for
this game. To change a creature or add a hat, edit `render.py` and push —
`.github/workflows/render-craepets-art.yml` re-renders and commits the
sheets. Each sheet records the hash of the script that made it in
`manifest.js`, so any edit to `render.py` makes every sheet stale and the
workflow re-renders them all (about 70 minutes on four cores; `--force`
re-renders sheets the current script already made, `--repack` re-packs from
already rendered tiles). In this sandbox `pip install bpy pillow` does
work, so the sheets can also be rendered and committed here: check the
result in a browser (the tint in `pets.js` reads each sheet's own `ref`
brightness from the manifest) before merging.

The **McRae house** under Craepets (`house-test/`) is generated by
`models/house/build.py` and rendered with Cycles; `models/house/photoreal.py`
holds the photographic materials, practical lights, sky and render settings,
and `models/house/exterior.py` the roofs and cladding, all procedural. Reference photographs of the house are private: use them to
adjust colours and finishes in that file, never commit them. Everything
*outside* the lot in the browser walkthrough is code-drawn in JS, not
exported: the imaginary Craepet Street (`house-test/neighborhood.mjs`), the
jungle, hills and ground beyond the fences (`house-test/jungle.mjs`) and the
procedural sky with its clouds, sun, moon and stars (`house-test/sky.mjs`,
colours in `lighting.mjs`). Change those files directly; no re-export needed.

Both trigger automatically when their source changes and can be run by hand from
the Actions tab. So: don't fight the sandbox proxy for these — push and let the
pipeline (which can reach the internet) generate and commit the asset.

## Verify before you finish

Serve locally and click through the change (a headless browser check is great):

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

Confirm there are no console/JS errors and the new game both renders and
appears on the landing page before merging to `main`.
