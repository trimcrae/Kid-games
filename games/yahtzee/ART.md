# The Aurora Room artwork

`observatory.webp` is the optimized in-game background, generated with OpenAI ImageGen on December 12, 2026. The dice, tray, score sheet and decorations are not baked into the image.

Art direction: illustrated family dice game in a mountain observatory, viewed through a sweeping Art Deco wood-and-brass window. Teal aurora above alpine peaks and lake, lantern edges, negative space and shaded floor for the game. No people, text, dice or UI in the illustration.

The runtime tray is procedural Three.js geometry using the Arcade's existing vendored Three.js. The render, animation, and hold hit testing are cosmetic; `rules.mjs` supplies unbiased values and the same saved game. Roll arcs are animated and outcome-aligned, not a rigid-body collision simulator. When WebGL is unavailable, the page keeps the same rules and uses six-face CSS dice. The Options menu lets players follow or override the browser's reduced-motion preference.
