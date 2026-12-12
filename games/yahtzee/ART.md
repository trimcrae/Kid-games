# The Aurora Room artwork

`observatory.webp` is the optimized in-game background, generated with OpenAI ImageGen on December 12, 2026. The dice, tray, score sheet and decorations are not baked into the image.

Art direction: illustrated family dice game in a mountain observatory, viewed through a sweeping Art Deco wood-and-brass window. Teal aurora above alpine peaks and lake, lantern edges, negative space and shaded floor for the game. No people, text, dice or UI in the illustration.
The runtime tray and dice are procedural Three.js geometry. Rolls use the vendored MIT-licensed cannon.js v0.6.2 engine (upstream Git blob `01a53bc6d0e69aa76d5609aef38d58f6741849df`, official [release source](https://github.com/schteppe/cannon.js/blob/v0.6.2/build/cannon.min.js)). `roll-physics.mjs` runs collisions, gravity, angular momentum, bounce, friction and rest detection in fixed steps; the top face of each resting body supplies the actual scoring result. The geometry has no face-dependent masses; independently uniform starting orientations make the face labels interchangeable. If dice remain cocked or leave the valid landing area, the simulation retries before playback and never reports an unsettled outcome. Held dice do not participate in rerolls.

Phone and no-WebGL presentation replays the same simulated transforms with the Web Animations API, using pre-rendered, shaded faces projected from the simulated orientations. CSS keyframes and six-sided CSS dice provide fallbacks. Desktop WebGL plays back those transforms on dice meshes. Options can explicitly reduce motion for this game. The game keeps the original save schema; no external requests or telemetry are needed.

The phone uses a single hand-built, lit mesh for the entire game (idle, in flight, held, and landed), rather than swapping WebGL models at rest. The same final sprite remains in place after the motion finishes. The desktop uses its own continuously rendered 3D meshes.
