/* ===========================================================
   Extract every pre-written line that a game speaks, and the
   exact MP3 filename the runtime will ask for, into one JSON
   manifest on stdout:  [{ game, file, text }, ...]

   Adventure uses the OpenAI story pipeline (--stories). Other lines use tools/build_audio.py.
   Run from the repo root:  node tools/extract_texts.js > manifest.json

   The runtime builds clip filenames from known tokens (never by
   hashing free text), so the names below must match the JS:
     princess :  find-<letter|number>-<x>, praise-<i>, try-again, beautiful
     word-wiz :  word-<word>, you-did-it
     spelling :  pangram
     adventure:  <storyId>-<nodeId>
     craepets :  every token in games/craepets/lines.js, as-is
   =========================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const out = [];

// Words a game SHOUTS for emphasis: espeak (Piper's phonemizer) reads an
// all-caps word letter by letter, so "RED" comes out "R-E-D". Lowercase them
// for the narrator, but keep a capital where the word starts a sentence.
// Only 2+ letter words, so "Can you find the letter A?" keeps its A.
function softenCaps(t) {
  return t.replace(/\b[A-Z][A-Z']*[A-Z]\b/g, function (w, i) {
    const before = t.slice(0, i).replace(/[\s"'([]+$/, ""); // quotes don't count
    const low = w.toLowerCase();
    if (!before || ".!?".indexOf(before.slice(-1)) >= 0) return low[0].toUpperCase() + low.slice(1);
    return low;
  });
}

// Strip emoji & tidy punctuation so the TTS reads cleanly
// (mirrors games/spooky-stories/audio/build_audio.py).
function clean(t) {
  const tidy = String(t)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}✨⭐❤️‍]/gu, "")
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'")
    .replace(/—/g, ", ").replace(/…/g, "...");
  return softenCaps(tidy).replace(/\s+/g, " ").replace(/ ,/g, ",").trim();
}
function add(game, file, text, tail) {
  const t = clean(text);
  if (!t) return;
  const entry = { game, file, text: t };
  if (tail !== undefined) entry.tail = tail;
  out.push(entry);
}

/* ---- Princess Dress-Up ------------------------------------ */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const NUMBERS = ["1","2","3","4","5","6","7","8","9","10"];
const PRAISE  = ["Yay!", "Hooray!", "Wonderful!", "You did it!", "So pretty!", "Great job!"];
LETTERS.forEach(x => add("princess-dressup", "find-letter-" + x.toLowerCase(), "Can you find the letter " + x + "?"));
NUMBERS.forEach(x => add("princess-dressup", "find-number-" + x,               "Can you find the number " + x + "?"));
PRAISE.forEach((p, i) => add("princess-dressup", "praise-" + i, p));
add("princess-dressup", "try-again", "Try again!");
add("princess-dressup", "beautiful", "Beautiful! Your princess is all dressed up!");

/* ---- Word Wizard ------------------------------------------ */
const wwSrc = fs.readFileSync(path.join(ROOT, "games/word-wizard/word-wizard.js"), "utf8");
const wwWords = [...new Set([...wwSrc.matchAll(/word:\s*"([a-zA-Z]+)"/g)].map(m => m[1].toLowerCase()))];
wwWords.forEach(w => add("word-wizard", "word-" + w, w));
add("word-wizard", "you-did-it", "You did it!");

/* ---- Spelling Bee ----------------------------------------- */
add("spelling-bee", "pangram", "Pangram!");

/* ---- Adventure: narrate only the pre-reader stories ---------
   Ellie can't read yet, so her stories (age 5 and under, or "all
   ages") read aloud. The big 6+/7+ epics for the older readers
   (~50 MB of audio) stay silent — they read those. */
global.window = {};
require(path.join(ROOT, "games/adventure/story-data.js"));
require(path.join(ROOT, "games/adventure/stories-long.js"));
function preReader(st) {
  const m = String(st.ages || "").match(/(\d+)/);
  return !m || parseInt(m[1], 10) <= 5;
}
(global.window.STORIES || []).filter(preReader).forEach(st => {
  const nodes = st.nodes || {};
  Object.keys(nodes).forEach(nodeId => {
    const node = nodes[nodeId];
    if (node && typeof node.text === "string") add("adventure", st.id + "-" + nodeId, node.text);
  });
});

/* ---- Craepets: the narrator's whole script -------------------
   lines.js is the single source: every token it defines becomes a
   clip of the same name, and the game plays them back to back
   ("You have" + "9" + "berries, and you eat" + "3" + …). Numbers,
   letters and the fragments that get stitched into a sentence get a
   short tail so the join sounds like speech, not a list. */
global.window = global.window || {};
require(path.join(ROOT, "games/craepets/lines.js"));
const CP = global.window.CPLines;
Object.keys(CP.T).forEach((tok) => {
  const fragment = /^(n-|letter-|w-|frag-)/.test(tok);
  add("craepets", tok, CP.T[tok], fragment ? 0.12 : undefined);
});

const selected = process.argv.includes("--stories") ? out.filter(x => x.game === "adventure") : out.filter(x => x.game !== "adventure");
process.stdout.write(JSON.stringify(selected));
process.stderr.write("manifest: " + selected.length + " clips across " +
  [...new Set(selected.map(o => o.game))].length + " games\n");
