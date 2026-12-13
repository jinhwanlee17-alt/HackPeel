# Art direction

The five home previews in `public/house-0.webp` through `public/house-4.webp` are Three.js renders of the original models in `tools/houses.js`. With the dev server running, `npm run art` renders the models again. The game loads these stills so the picker does not need five extra renderers. The selection background uses CSS.

The live title aquarium features a koi angelfish, four Boesemani rainbowfish and three sunset platies. It uses the game's fish geometry, fin animation and plant tools. The menu adds long veil fins, marbled markings and a warm light above the shallows. Refracted light moves across the sand, river stones, driftwood and leaves. The foreground garden renders as one mesh. The scene runs independently of the player's homes and respects reduced motion.

The lettering in `src/title-mark.js` is drawn with original SVG paths. Its arched baseline, fish and two small bubbles are part of the title. The heading retains the game name as accessible text.

The static previews in `public/menu-wide.webp` and `public/menu-tall.webp` come from this same scene. Render them with `npm run menu:stills` while Vite is running. They appear while the scene loads and serve as fallbacks if WebGL is unavailable.
