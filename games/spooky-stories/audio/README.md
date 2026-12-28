# Storybook read-aloud

Each page, ending and question plays from a local MP3. New recordings use
OpenAI Sound through the connected account. The Cozy Castle Sleepover and
Ellie and the Three Bears retain the original Piper readings. The reader can
use browser speech when a clip is unavailable.

The reader loads `manifest.js` before `storybook.js`. Keys follow the forms
`<storyId>-<pageIndex>` and `<storyId>-q<questionIndex>`, counting from zero.
Each entry identifies the spoken text and includes measured speech intervals
for word highlighting. Aligned pages store the start of each tappable word
in milliseconds in `wordMs`. New recordings also include a source and an
MP3 digest so a cached reading changes when the performance changes.

Use the [story audio tools](../../../tools/README.md#storybook-and-adventure)
to prepare scripts, import reviewed readings and run the checks. The GitHub
workflow verifies the recordings on every story change.
