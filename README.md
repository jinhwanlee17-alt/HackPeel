# HackPeel

## Cozy Currents

Build a freshwater aquarium, a saltwater reef or a backyard pond. Choose one of five homes, sculpt the riverbed, plant a garden and pick fish that can live together. Take a first-person tour when you're ready.

![Cozy Currents with a koi angelfish above a planted riverbed](preview.jpg)

### Play

Open [index.html](index.html) on GitHub and choose **Download raw file**. Open the downloaded file in a browser with WebGL 2. The full game works offline.

Select **Play**, choose a home and press **Move in**. Pick a **+** in a room to build your first tank. **Quick start** creates a compatible setup you can edit.

Your homes are saved in the current browser. Use the same browser profile and file location or website address to keep playing. Downloaded and hosted copies have separate saves.

### Develop

The [game folder](game/) contains the Three.js source, artwork, tests and [player guide](game/README.md). With Node.js 22.12 or later, run these commands from the repository root.

```sh
cd game
npm ci
npm run dev
```

Run `npm test` inside `game/` for the unit tests. Run `npm run build` to regenerate the standalone `index.html` at the repository root. With Chrome installed, run `npm run menu:check` and `npm run smoke` to check the built game.

The root `index.html` includes the images, scripts, fonts and third-party licenses. A static host can serve it directly, including at a project subpath such as `/HackPeel/`.
