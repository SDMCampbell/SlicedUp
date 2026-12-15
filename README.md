# KIRU / Alien Harvest

Open **Kiru.html** in a modern browser to play offline. Select **Demo** or press **P** for an example on the current hunt. The demo returns you to the same alien and leaves your scores alone. **Kiru-Preview.mp4** shows all six aliens at 60 fps with the HUD hidden. The game uses rapid flashes and camera motion.

## Harvest the organs

Hold to freeze the alien, drag to aim and release to slash. The katana stays sheathed until the first strike. Every swipe extends in a straight line across the alien. A red aiming line warns that you would damage an organ. Use **Z** or the undo button to take back a cut.

A gold spark marks a close cut. To play entirely with a keyboard, press **F** to aim. Use **← / →** to rotate the line and **↑ / ↓** to slide it. Hold **Shift** for finer adjustments. Press **Enter** to slash or **F** again to cancel the line.

Cross three or more slashes to enclose each organ in its own piece. A triangle works for Riftmaw’s heart. Every edge of the piece must stay inside the alien’s silhouette. Trim any corners that stick out, and split pieces that contain multiple organs. The outline turns cyan when an organ is free.

When every organ is free, you have a moment to refine your cuts. Sheathing then starts automatically. Press **Space**, right-click or tap **Sheathe** to finish early. The click triggers the breakup along your slash lines. Your cutouts appear on the results screen.

**A / D** move and **W** jumps before aiming. **R** restarts. **M** toggles sound. **Escape** pauses. Replay preserves your original payout and shortens the wait between swipes.

## Payouts

Recover every organ intact to earn the bounty. Each organ is worth between 1,800 and 4,600 credits. The precision bonus is half its price multiplied by the fraction of the cutout it fills. Tighter shapes earn more.

| Hunt | Organs | Base credits | Par |
| --- | --- | ---: | ---: |
| Riftmaw | Pulse heart | 1,800 | 3 |
| Bellwraith | Dream cortex | 3,100 | 3 |
| Thornjaw | Venom gland, mist lung | 4,650 | 4 |
| Veilwing | Silk gland, pulse heart | 4,600 | 5 |
| Abyssal | Mist lung, dream cortex | 5,550 | 5 |
| Eclipse | Pulse heart, gravity cyst, dream cortex | 9,500 | 6 |

Each cut under par earns 260 credits and each extra cut costs 260. Chain a slash within 0.91 seconds for 95, skim an organ for 150 or cross earlier slashes for 85 per crossing, up to three per slash. The game saves your best payout for each hunt in the browser.

## Play the experiments

Open **History** from the pause menu or open [Kiru-History.html](Kiru-History.html). Choose a milestone or select any version from the list. **Try this version** runs it in the preview area. **Play best** returns to the current game.

The [run report](run-report.md) covers the six cycles. The offline game works on its own. To include History, keep Kiru-History.html and the versions folder next to Kiru.html.

## Cloudflare Workers

Leave the build command empty. Use `npx wrangler deploy` as the deploy command from the repository root. The checked-in `wrangler.jsonc` and `.assetsignore` publish the game and playable history. The 60 fps preview stays on GitHub because it exceeds the Workers static asset size limit.

## Development

Open index.html to run the source directly. Static hosting needs no build command. Run `node build.cjs` from this directory to regenerate Kiru.html and the history page. The original prototype is archived as Kiru-Classic.html.

- game.js controls scoring, timing, demo gestures, replay and input.
- geometry.js defines the encounters, organ outlines and prices. It partitions the body, checks each piece against the silhouette and displays the recovered pieces.
- aliens.js animates the six aliens and their organs. The renderer and cut tests share the same organ contours and pose.
- art.js draws the skyline and player.
- focus.js draws the opening bounty and animated eye close-up.
- action.js renders the camera, slash effects, reflections and fragment physics.
- sheath.js draws the sheathing close-up and defines contact timing.
- sound.js synthesizes audio.

Optional tools require Chrome and Playwright. Run them from this directory with Node. The game itself has no package dependencies.

- `node tools/check.cjs` plays through all six hunts and tests payouts and replay. Add `quick` to check geometry, precision and demo solutions.
- `node tools/touch.cjs` checks touch input, damage and retry.
- `node tools/history.cjs` checks milestone playback, timeline navigation and returning to the best version on desktop and phone layouts.
- `node tools/perf.cjs` measures animation frame intervals through a demo.
- `node tools/record.cjs` renders the MP4 using WebCodecs and offline Web Audio.
