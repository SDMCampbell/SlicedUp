# KIRU / Alien Harvest — v73 follow-up

[Quick draw](versions/v73/index.html) restores the original input response and 122 ms dash. The sword stays partly sheathed during the attack. The joint animation, enemy reactions and final click remain. Run `node tools/compare.cjs` to compare v72 and v73 locally.

## Agile Loops run 2

**Completed v37 through v72** in six cycles of six rounds. [v72, Weight of the swing](versions/v72/index.html), was the default at the end of the run. Run `node tools/compare.cjs --run2` for the same three cuts at full speed, a quarter-speed replay and a close-up of the samurai. Run `node tools/record.cjs` to preview the current build with sound.

**The biggest gain came from the continuous approach in [v37](Kiru-History.html#37).** On a long left-to-right swipe sampled at 60 Hz, the largest single step fell from 716.7 to 102.6 stage units on desktop, and from 537.3 to 92.2 in portrait. The new version uses more time to reach a distant starting point. On that desktop swipe, the contact cue moved from 77 ms to 377 ms after release. Shorter approaches take less time.

**[v40](Kiru-History.html#40) took the slowdown too far.** The same contact took more than half a second, leaving little recovery time before the next demo cut. The final version keeps the shorter approach and carries movement into the next swing.

## Cycle highlights

7. The samurai follows a curved approach into the cut. The camera, sound and contact effects follow the crossing.
8. Elbows and knees bend toward animated hand and foot positions. The head steadies while the torso turns, and the scarf follows with a delay.
9. The slash trail follows the moving wrist. The samurai makes one return leap, gathers his legs and absorbs the landing.
10. A separate layer animates the enemy's chest, jaw, arms, wings and tendrils in sequence. The original cutting mask and target outlines stay fixed.
11. The land giants plant each foot and shift their weight. The three flying enemies have distinct lift and recovery rhythms.
12. The stride follows distance traveled. A short swipe carries the running pose into the draw. Rapid cuts share momentum, and the shoulders twist through contact.

## Verification

- Compared each experiment with the strongest prior build in Chrome at 1280 × 800 and 390 × 844. Tested mouse, emulated touch, keyboard focus, demo, pause, release and undo or return.
- Completed all six hunts, including payouts, exact cutout checks, replay and touch retry. Verified the body texture, organ coordinates and scoring mask stay fixed through reactions on all six species.
- Entered three gestures before first contact and requested an early finish at simulated 30, 60 and 120 Hz. All three contacts fired before the return. The sheath stayed open until the closing beat.
- Opened all 73 entries in [History](Kiru-History.html) at both sizes, including 51 featured milestones. Tested direct selection, forward and back navigation, stationary press on the new builds, playback and return to v72. The gallery guards against an empty stroke list in v38 through v54. The original archives still contain that bug if opened directly.
- In one headless Chrome demo at 1600 × 900, the 95th percentile frame interval in focus was 10.1 ms. The longest interval was 30 ms during the final impact. Performance varies by hardware. Both MP4s decoded at 1600 × 900 and were rendered at 60 fps. The comparison uses a fixed camera and is silent.

**Verification limits.** Mobile input was emulated. Physical phones and other browser engines remain untested. This run stayed local.

## Starting brief for the next run

Start from v72. Preserve the sheathed hold, wrist-led slash, frozen scoring surface and accented click. Check whether the samurai stays easy to follow on portrait screens during quick reversals and whether the six species can telegraph a hit without covering targets. Try a sequence where the alien tracks the approach with its eyes and braces different limbs according to the incoming angle.

---

# KIRU / Alien Harvest — Agile Loops run 1

**Completed v1 through v36** in six cycles of six rounds. [v36, First sight](versions/v36/index.html), was the default at the end of this run. The [playable timeline](Kiru-History.html) then included the original build, all 36 experiments, and 28 featured milestones.

**The strongest change was the animated gaze in v15.** As the player holds a cut, the hunter drops into a crouch and opens one eye. The panel sits above the alien in portrait and to the right in landscape. The quick-draw variant in v32 keeps that beat visible on short swipes. Both screen sizes passed checks for a closed sheath during the hold and immediate release into a real slash.

**The full-screen version in v16 lost.** Its eye panel crossed the organ during a drag. [Compare the inset](Kiru-History.html#15) with [the full-width test](Kiru-History.html#16). The brighter chest experiment in v4 also cost too much contrast.

## Cycle highlights

1. Breathing gills, branching vessels and mottled skin replaced the uniform chest plates. History made the earlier builds playable.
2. Each alien gained a different motion, from Riftmaw's stretching jaw to Veilwing's folding wings.
3. The crouch and illustrated glance build anticipation while the aim line stays usable.
4. Recoil follows the swipe. Wounds cool to the alien's color, and the final click gets its own dark beat before the split.
5. Skies change between species. Three separate paths and color trails help the player follow the last harvest.
6. Preloading the eye effect reduced the longest frame in a short wind-up test from 120 ms to 10 ms on this machine. A gold glint shows a close cut. Keyboard players can now draw a precise triangle with F, arrows and Enter.

## Verification

- Tested every version at 1280 × 800 and 390 × 844 in Chrome. Captured both layouts in each version folder. Compared the same action with the previous strongest version, using image differences to check visibility and selected frames to judge composition.
- Opened all 28 featured milestones in the timeline at both sizes. Checked swipes, demo playback, keyboard navigation, milestone selection and returning to the best build.
- Solved all six hunts at par. Checked replay, score persistence, organ damage, undo, touch retry and an entirely keyboard-driven three-cut extraction.
- Verified the 29-second, 1600 × 900 preview has 1,740 frames at 60 fps and an audio track. Inspected the six arrivals, wind-up, click, impact and harvest.
- In a separate full demo test, the longest frame was 40 ms during the impact effect. Performance depends on the browser and hardware.

**Verification limits.** Phone input was emulated in Chrome. Physical phones and other browser engines were not tested. The run stayed local.

## Starting brief for the next run

Start from v36. Keep the animated gaze clear of the targets, the sheathed hold, the click and the exact geometry of every cut. Test whether a species can react to a near miss without shifting the aim point, and whether players can follow three extractions at once on a small screen. Try an encounter in which a giant alien climbs into view from beneath the roof and wraps its limbs around the skyline.
