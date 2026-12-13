# Cozy Currents

Open the [standalone game](../index.html) in a browser with WebGL 2. On GitHub, use **Download raw file** and open the downloaded HTML. This edition includes the game, images, fonts and licenses. It runs offline. The development edition runs at [127.0.0.1:5182](http://127.0.0.1:5182/) while the server is on.

## Playing

- The title aquarium runs separately from your saves. Turn off Camera motion in Settings or enable reduced motion on your device to pause it.
- Choose Play, select a home, then choose Move in. Each home keeps its own rooms and aquariums.
- Select a + or a piece of furniture. Drag to turn the room, or choose Spots to browse every available surface, including ones behind you. Floor tanks come with a cabinet.
- Click a door or its Enter button to reach the adjoining room. E or Enter uses the door closest to the center of your view. Press M or select Floor plan to visit any room.
- Choose freshwater or saltwater and a tank. Quick start fills it with a compatible design. To design your own, browse or search each collection, choose an item and add it. Fits hides incompatible choices.
- Press / to search. Each tab remembers its own filters and search while you edit. Star items in any collection, then select the star beside Fits to see just your favorites. Favorites are saved across homes on this device.
- In Base → Sculpt terrain, draw on the sand to build hills and valleys. Hold the brush still for more height. Level spreads the starting height of a stroke. Mirror strokes repeats edits across the center. Paint opens a path through the ground cover and Erase restores it. Choose one of six landscapes as a starting point. Flatten and Clear paint work independently.
- To place several copies, open a plant, coral or decoration and choose **Add multiple**. Pick a preset, type a quantity, or use the minus and plus buttons. **Max** fills the available spots in that category. Confirm to spread the pieces across the tank. You can move each one in Arrange or undo the whole batch at once.
- In Decor → Sculpt a rock, choose a stone, then brush the surface to raise or carve it. Drag outside the stone to turn it, or choose Turn. Add multiple also works for new custom rocks. Use Arrange → Sculpt to reshape an existing rock.
- Filters → Bubble trails lets you draw up to 72 springs or choose one of four patterns. Use Top or Angle for drawing, the eye to hide foliage, and Preview for the full scene. In Lights → Mood lighting, mix a lamp color, water tint and glow or pick a preset. These effects are cosmetic. Your equipment still determines care.
- Open Plants → Ground cover, or choose a plant and select Cover ground. Preview the whole floor, front, back or sides in three densities. Switch to From above to check the edges. Apply cover saves your choice, Cancel discards the preview, and the trash button removes the existing carpet. Each habitat supports one low carpet layer, including trimmed versions of taller plants. It uses no individual plant slots.
- Drag the tank to rotate it. Use the mouse wheel, pinch or the zoom buttons. Open View or choose the eye button and select Watch fish to follow one resident. Pick a species in the dropdown and use the arrows to switch between its members.
- Arrange looks straight down into your 3D aquarium. With Hand (H), drag any plant or decoration. With Move (M), drag a red arrow horizontally or a blue arrow vertically. Select overlapping pieces by name in the dropdown. Arrow keys nudge, Shift makes a larger adjustment, and Delete removes the selected piece.
- Select Place by hand on a plant or decoration, or use Stamp (S) on a selected piece. Click to place a copy or drag over the bed to make a row. Undo reverses the stroke. R rotates a piece or stamp by 30 degrees. Shift+R turns it the other way. Adjust Stamp size to change the scale. Turn on Vary to give each copy a slightly different size and orientation.
- In Arrange, choose Group and tap pieces to link together. Confirm the count, then drag, turn or resize the group with the same tools as a single piece. Ungroup separates it again. The trash button and Delete remove the selected group. Undo restores it.
- Choose Save set to reuse a group or an individual piece, including a custom rock. Open My sets in Arrange to add a saved set or one of five starter designs. Each copy is independent. Sets are shared by all homes on the device.
- When adding fish, School selects enough companions to complete a group. Max safe selects the most additions allowed by the game’s stocking rules. Both are quantity shortcuts. Check the number and select Add to confirm.
- Open the fish and heart display to see care advice and change quantities. Choose a suggested fix to adjust lighting, filtration, temperature, substrate or group size. Each is optional and undoable. Feeding and water changes happen automatically. Safety barriers are on by default. Turn them off under Settings to allow unsafe stocking. Re-enabling the barriers protects future changes. Fix any existing unsuitable conditions to stop health loss. The game uses simplified fictional care rules.
- Done places the design. Select a placed tank to position it on its surface, relocate it between rooms, view it or edit it. Edits save automatically. Undo and redo work during the current editing session.
- My tanks (H in room view) shows all of this home’s habitats, including care alerts. Search for a tank, room or fish to jump straight to View or Edit. Select an existing aquarium in a room and use Copy design to repeat its equipment and aquascape at an empty spot that fits. Residents stay in the original. Press Escape to cancel placement.
- During Tour use WASD to walk, Shift to move faster, C to crouch and the arrow keys or mouse to look. Click the scene to capture the mouse and press Escape to release it. Click a door or press E or Enter near it. M opens the floor plan. T ends the tour. On touchscreens, use the stick and drag to look.
- The simulation runs in the active home while exploring rooms and touring. Building, menus and background tabs pause care. Fish do not need attention while the game is closed.

## Saves and limits

The game saves locally under `cozy-currents.save.v1`. Use the same browser profile and launch address or offline file location to continue a save. The standalone file and development server use separate browser storage. Clearing site data or using temporary private browsing can remove progress.

Each home has 71 build sites across 11 spaces. All five homes use the same underlying floor plan with different furnishings, finishes and views. Each site holds one tank or pond. To keep rendering manageable, each habitat can show up to 240 residents, 64 plants and 64 decorations. Graphics has Auto, Eco and High modes. Tiny fish are enlarged slightly for visibility.

## Development

From this directory with Node.js 22.12 or later, run `npm ci` for a fresh install.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local server on port 5182 |
| `npm test` | Check care, layout, collision and room navigation |
| `npm run build` | Build the site in dist and refresh the repository's standalone index.html |
| `npm run smoke` | Exercise the standalone game with Playwright and installed Chrome |
| `npm run menu:check` | Check the menu, fullscreen, touch layout, reduced motion and saved homes in Chrome |
| `npm run menu:stills` | Render the title fallback images while the development server runs |
| `npm run art` | Render home thumbnails with installed Chrome while the dev server runs |

The smoke and art scripts accept a GAME_URL environment variable for another local server. [Art notes](ART.md) describe how the visuals were made.
