# KIRU / Midnight Protocol

Open **Kiru.html** in a modern browser. It runs offline. Select **Demo** or press **P** to watch a four-cut run. Kiru-Preview.mp4 is a 60 fps capture with the HUD hidden. The game uses rapid flashes and camera motion.

## Carve out the crystals

Drag to aim, then release to slash. Every swipe extends straight across the machine. The katana stays sheathed until the first strike.

Cross three or more slashes to form a closed shape around each amber crystal. The first stage can be solved with a triangle. All sides of the shape must lie on the machine. Extra cuts can trim away corners that extend into the air. Each crystal needs a piece of its own. A red aiming line warns that the slash crosses a crystal. Undo a broken crystal with Z or the undo button.

Cyan shows a piece ready to extract. When every piece is ready, sheathing begins automatically after a short window for extra cuts. Press Space or right-click to finish early. The click cues the delayed breakup. Your actual cutouts appear on the results screen with the percentage of each piece occupied by crystal.

A and D move and W jumps before aiming. R restarts. M toggles sound. Escape pauses. Replay preserves the original score and compresses only the wait between swipes.

## Scoring

Earn 1,200 points per crystal and up to 900 extra per piece proportional to the crystal's share of its area. Each cut under par earns 260 and each extra cut costs 260. Chain a slash within 0.91 seconds for 95, skim a crystal for 150 or cross earlier slashes for 85 per crossing up to three.

## Development

Open index.html to run the source directly. Run `node build.cjs` from this directory to regenerate Kiru.html. The original prototype is archived as Kiru-Classic.html.

- game.js controls target layouts, scoring, timing, replay and input.
- geometry.js partitions the armor, tests outlines against its silhouette, computes fit and displays collected pieces.
- art.js draws the skyline, articulated armor, crystals and player.
- action.js renders the camera, slash effects, reflections and fragment physics.
- sheath.js draws the sheathing close-up and defines contact timing.
- sound.js synthesizes audio.

Optional tools require Chrome and Playwright. Run them from this directory with Node. The game itself has no package dependencies.

- `node tools/check.cjs` plays through all six targets and tests replay. Add `quick` to test geometry alone.
- `node tools/touch.cjs` checks touch input, damage and retry.
- `node tools/perf.cjs` measures animation frame intervals through a demo.
- `node tools/record.cjs` renders the MP4 using WebCodecs and offline Web Audio.
