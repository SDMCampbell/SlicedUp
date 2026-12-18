# KIRU / Alien Harvest · Agile Loops run 5

**[Play v206, Katana armory](Kiru.html)** · [Replay guide](README.md#cinematic-replay) · [Timeline](Kiru-History.html)

**Follow-up v206** puts the four katanas side by side in the armory. Pick a card, swipe the weapon or use the arrow keys. The blade and scabbard appear against a matching sky. Test slash plays two sample cuts without spending a slash or advancing the hunt. Open the armory from the main menu, Pause or results.

**Follow-up v205** pairs each slash effect with a distinct blade, guard, grip and scabbard. The Katana & effect selector previews the equipped set. Both sheath finishes and the Spotlight inserts use the same artwork as the samurai on the roof. Existing effect preferences carry over.

**Follow-up v204** adds Classic red, Silver flash, Ink strike and Pressure split. Switch effects before a hunt, during a pause before sheathing, or on the results screen to compare the same cuts in Replay. Classic red remains the default. Chrome checks covered both modes and all six aliens, with matching results, timings and fragment counts across looks.

**Follow-up v203** gives the kneeling finish and the diagonal close-up equal odds when a hunt ends. Each hunt gets one independent draw, including Thousand Cuts. Full-speed and half-speed playback preserve the choice. Spotlight keeps its signature cutaway. The bounty scan in Through stays clear of both finishes.

**Follow-up v202** brings the samurai down onto one knee. He raises the sword beside the brim of his hat, braces the scabbard with his lower hand and slides the blade straight down. Light breaks from the guard on the click, expands through the two impact frames and reflects off the rooftop. The camera stays wide enough to see the planted knee. Spotlight keeps its diagonal cutaway.

**Follow-up v201** widens the sheath shot to keep the hat, boots and scabbard in frame. At the click the samurai holds his pose against black for 50 ms, then against a red sun for another 50 ms. The blade flare carries back into the rooftop scene. The impact plays during the existing release time. Spotlight keeps its diagonal close-up.

**Follow-up v200** shortens the two Spotlight crossings from 1.04 and 0.72 seconds to 0.40 and 0.28 seconds. Every Spotlight finish keeps the diagonal close-up, including Thousand Cuts. During live play and ordinary playback the camera follows the landing and moves in as the samurai raises both hands. The guard meets the scabbard with a flash, and the camera pulls back before the cuts ignite. The live dash and the click keep their original timing.

**Follow-up v199** gives the samurai four ways to approach the alien in the 840 ms before the first cut. Choose Replay from results to cycle through a flip, a teleport, a rooftop sprint and a diving landing. Restarting the film or making a clip keeps the same entrance. Each approach ends at the original first slash, even when the player was mid-jump. Through plays the entrance once, before the fight.

**Follow-up v198** makes Spotlight the default when you choose Replay, including after Thousand Cuts. During the featured slash, the skin covers about four-fifths of the steel. The camera leaves room for the blade to come free as the samurai pulls up at the end. Across 42 close shots on the two layouts, 1,090 frames in the middle of contact showed 17–25 of the blade’s 110 units. Tap Spotlight or press H to switch to full speed. Clip export has a separate speed selector.

**Follow-up v197** adds moving close-ups to Spotlight. The camera follows the blade down a section of your actual cut. Two-handed swings pull the skin apart, stretch and break fibres, and shed fluid as the wrist turns. The director can pick a second shot at a different angle or in the other phase of the hunt. The full-speed edit and live dash keep their original timing.

On the packaged build, 42 close shots across the two layouts covered all six species, both modes and all three follow-through variations. The test sampled 1,813 close-up frames at 20–120 Hz, checked blade alignment and playback pause, and confirmed the original bounty and score. The game also passed the motion, impact and Thousand Cuts checks. Chrome played the emulated phone Spotlight export with a non-silent WebM soundtrack. Physical phone performance, other encoders and the perceived mix still need a playtest.

The original run ended at **v196, Director’s cut**. It covered **v161–196** across six cycles of six rounds. We kept 35 experiments and dropped one. Each round has a note, decision and verification in the timeline. Only the current build is playable for this run.

Finish a harvest or trigger Thousand Cuts and choose **Replay**. The film starts in Spotlight. Gold diamonds mark the slow-motion shots. Press **H** or tap **Spotlight** to toggle them. On the results screen, select the edit you want and use **Make clip**. The recording stays on the device until you save or share it.

## What worked

The biggest improvement was **Spotlight in v189–190**. The director scores each stroke from its actual severed parts, close cuts, crossings and armor impacts. In the Riftmaw test, it chose the desktop route’s double arm sever and the phone route’s triple crossing. The featured contact dropped to 19% speed before returning to normal. Live play kept its original dash timing.

We dropped **v169, Macro pursuit**. At a fixed 3.15× zoom, the hunter crossed the framing limit in 20 of 41 sampled desktop frames and 5 of 41 phone frames. The retained camera accounts for the destination and available room. All three sampled exits stayed in frame in the replacement test.

## Cycle highlights

- **25 · v161–166** rebuilt release spacing, starting pose, damage timing and bonuses from the original take. The player’s delays are shortened while the blade crosses at full speed.
- **26 · v167–172** cut from a close opening to the slash axis, tracked the selected bounty and pulled back after the click.
- **27 · v173–178** removed aiming guides, added the hunt and bounty titles, accented contact and gave the final result a full shot.
- **28 · v179–184** recognized Ghost, Surgeon, Eclipse and Untouchable from the unedited run. The results explain each distinction. Reaper covers other successful harvests.
- **29 · v185–190** added the marked timeline, pause, restart, half speed, and a selective slow-motion shot.
- **30 · v191–196** added two export edits, game audio, local saving, optional native file sharing and cancellation when the view changes.

## Verification

Chrome exercised the source at 1280 × 800 and 390 × 844 each round, including keyboard aim, slash and undo. The offline director checks compared 80 desktop and 83 phone strokes against their original endpoints, pose variants, damage and bonuses. They also compared the reconstructed payout, bounty choice and final results across both modes and all six aliens. The combat tests covered all 19 bounty routes.

Two additional cases came from reviewing the finished build. A new attack could replace a previous guard hit before the next input. Logging responses on the active stroke kept the hit and subsequent interruption in the replay. A tenth cut across nine seams could skip Spotlight when Thousand Cuts began. The final player stroke now finishes its close-up before the automatic passes take over.

The desktop Full speed and emulated phone Spotlight exports played back at the original canvas dimensions. Both WebM soundtracks decoded with a non-silent signal. Tests also covered mute, resize cancellation, retry, track cleanup, unavailable recording support and a simulated native share action. No video was downloaded or shared.

The campaign, combat, injury, anatomy, soft-body contact, motion, impact, camera, touch and Thousand Cuts checks passed. History navigated all 100 milestones on each layout, including archived builds, notes and the return to the current game.

### Still unverified

- The mobile viewport and touch input were emulated in Chrome. Physical phones, other browser engines and the MP4 fallback were not tested.
- WebM video playback and non-silent decoded audio were verified in memory. Native share sheets, saving to disk, and perceived mix balance were not tested.
- Device-specific recording performance and the cold-start stalls noted in run 3 remain unmeasured.

## Starting brief for the next run

Start from v196. Protect the two modes, six encounters, 19 bounty routes, real cut geometry, original payout, 122 ms crossing, sheath click and both replay edits. Check the spotlight framing and audio on a physical phone. Can an arena redirect create a better second landing, and can the player predict its path without losing the alien silhouette? Prototype one redirect crystal on Riftmaw and include both legs of the redirected slash in the film. Keep notes only and leave generated media out of the repository.

---

# KIRU / Alien Harvest · Agile Loops run 4

**v160** · Every Through hunt now begins with a fight. Ten additional attacks are tied to the five other aliens’ own anatomy. See the [fight guide](README.md#fight-then-harvest) for targets and safe landings.

**Follow-up v159** introduced the fight, scan and bounty selection on Riftmaw. Omnislash returned to immediate harvest across the campaign.

The report below describes the original v123–158 experiment before the mode split.

**v123–v158 · Six cycles of six rounds · Riftmaw only**

[Open the timeline](Kiru-History.html). The winning version of run 4 was **v158, Out of reach**. At that point both modes used the same encounter on the first hunt.

In the v158 test, we drew a low horizontal slash through the ankles in Omnislash. As the glowing wrist lifted, cutting both arms just below the heart interrupted the attack. A cut above the heart then triggered a beam. Holding aim let us compare landing positions. The first hit spends the guard and the second ends the hunt.

## What worked

The most useful change was letting a cut disable the attack at its source in v135–136. Cutting the loaded arm interrupted the claw. Skimming below it left the threat live. Undo restored the original warning and the pose of the wrist. The main eye could still fire after both arms were lost, until a cut reached that eye.

We dropped the pursuit experiment in v127. Reversing the second slash moved the warning 530–656 stage units to the new landing. That took away the reward for an escape. In the final version the old landing stays marked and a slash released one frame before impact can still escape.

## Cycle highlights

- **19 · v123–128** chose a surviving arm or the eye, held the target still and let the dash clear before showing the threat.
- **20 · v129–134** gave the claw a circular strike, the eye a long lane, and the player one guard.
- **21 · v135–140** linked interruptions to severed tissue, protected a secured extraction and gave a final hit a brief impact beat.
- **22 · v141–146** animated the shoulder and head, moved the collision mask with them and distinguished the three claw streaks from the beam.
- **23 · v147–152** fixed a lingering flash and added a held-aim landing preview for Through and all five Omnislash finishes.
- **24 · v153–158** separated the sounds, preserved the attack outcome during replay, verified retry and showed when the player was clear.

## Verification

Each round was exercised in headless Chrome at 1280 × 800 and 390 × 844 with keyboard aim, slash and undo. The packaged game passed 61 combat assertions per layout plus input and retry checks. A last-moment dodge succeeded at 30, 60 and 120 Hz. A held pointer stopped both clocks. Rapid par routes still secured the heart. All ten combinations of the other five species and two modes stayed free of counterattacks.

The Through and Omnislash playthroughs passed all six hunts, including payout and replay checks. Motion, camera, touch, impact, injury, anatomy, soft-body and Thousand Cuts tests passed. The offline history test checked 85 featured entries per layout, milestone navigation and return to the current game. New entries are notes only. No playable copies or preview files were made for this run.

Physical phone performance, other browser engines, the perceived mix of the new cues and the feel of the difficulty still need a playtest. The cue checks cover event timing. Cold-start performance during the focus and sheath shots remains an open question from run 3.

## Starting brief for the next run

Start from v158, Out of reach. Keep the trial on Riftmaw until the player has tried both modes and approved expanding it. Protect the committed landing, 122 ms crossing, 1.5% anatomy response, held aim, sheath click and all 12 par routes. Does the 2.35 second warning give enough time to plan a precision cut? Is one guard enough? Do players find it worthwhile to disable the attacker instead of leaving the target? After feedback, try an anatomy-driven attack that changes the next landing options on one approved species. Keep interactive arenas and the cinematic replay director next in line. Use notes only and keep preview media local.

---

# KIRU / Alien Harvest — Agile Loops run 3

**v81 through v116 · Six cycles of six rounds · Riftmaw only**

[Play the current local build](Kiru.html). Choose Omnislash and press P to watch the triangular extraction. Try a cut just above the pulse heart and wait a moment before aiming again. Or cut both forearms and then slice lower through the loose pieces. The other five hunts retain their previous anatomy.

The v117 follow-up extends Through landings past each alien’s posed outline. Riftmaw’s cut edges now stretch and shed fluid as the pieces separate after sheathing. The six cycles below cover the original v81–116 trial.

In two headless Chrome runs at 1600 × 900, the longest frame during the return fell from 260 ms to 50 ms after adding the narrow wipe to the startup render. This moves some work to page load. The first focus shot still had a 130 ms frame. The falling pieces stayed near 10 ms per frame in this test. Physical phone performance is unverified.

## What changed

The strongest improvement came from making damage and extraction use the same moving tissue. In the regression test, a line below the original heart becomes a direct hit after its upper attachments give way. The warning and scored damage agree. An earlier skim with only 0.3 units of clearance stays safe.

The v84 pendulum experiment moved the heart 12.49 stage units after two seconds in the test pose. The smaller spring moved it 4.16 units at that point in the run. We dropped the larger swing to leave room for close follow-ups. These values compare that experiment with its predecessor. Later rounds also added motion to the surrounding tissue.

The implementation uses local two-dimensional physics in JavaScript. A damped heart, curved fibers, rigid rib fragments, an elastic strip along each cut and the existing articulated character share the alien clock. An invertible mapping between the displayed chest and the resting material carries earlier cuts forward. Game geometry still decides enclosure. The membrane panels and fluid are stylized, and large-scale balance and collapse still use driven poses. The original silhouette remains the outer limit for a legal extraction.

## Cycle highlights

- **13, v81–86.** Gave the heart a suspension and protected earlier clean cuts as the heart shifts.
- **14, v87–92.** Bound strokes to tissue, coupled neighboring points along the wound and added folding muscle and hanging liquid.
- **15, v93–98.** Allowed repeat cuts on detached parts and stumps. The moving pieces inherit momentum, and undo restores the earlier masks.
- **16, v99–104.** Split the twelve ribs in their own moving frames. The amount of remaining material affects displacement and rotation. Hard contact adds a crack and small chips.
- **17, v105–110.** Carried the incision into the recovered tile, corrected precision scoring for neighboring cells and matched the replay pose at the start of the return.
- **18, v111–116.** Cropped the contact readback, corrected buffered landing predictions and made the visible curves control tendon damage. The new Omnislash demo completes the extraction at par in three cuts.

## Verification

Each comparison used Chrome at 1280 × 800 and 390 × 844 with rendered input, keyboard slash and undo. The timeline records the individual decisions. Per-round snapshots and screenshots were skipped. No preview media was generated.

- The Riftmaw checks cover a formerly safe line, damaged supports, a skim, remapping, the aim freeze, canceling the first hold, undo, loose-part recutting, floor contact, rapid inputs, scoring and replay at simulated 30, 60 and 120 Hz.
- All six encounters passed the two modes' route checks. The shared suites exercised real mouse and emulated touch, camera anchoring, movement, impact timing, replay, timer and both Thousand Cuts limits. The other five species never received the new tissue or armor state.
- The offline gallery passed 70 featured entries in both layouts, including navigation and the return to the latest game. Older notes remain notes. The latest entry opens the live build.
- In the narrow-stroke test at v111, a four-cut route went from 1,984,500 pixels read to 536,805. Every occupied sample matched the full readback. This measures pixel traffic, not frame rate.
- In a local Chrome timing sample of 64 Riftmaw strokes per layout, median synchronous strike processing took 7.8 ms on desktop and 9.4 ms in the emulated mobile layout. Four of the mobile-layout strokes exceeded 16.7 ms. This timing excludes subsequent rendering.
- Chrome also showed occasional long frame intervals on the first focus shot and the first sheathing close-up. The largest first-play interval observed was 260 ms. In a second consecutive demo in the same page the long spikes did not recur. Physical phones, other browsers and subjective sound balance remain unverified. The shell crack was checked by its scheduling and contact time.
- A final cancellation check found a stale heart after abandoning the first aim. Releasing the capture fixed it. Both existing local preview gesture sequences also ran without encoding video.

## Roster rollout at v122

All six hunts now use the layered anatomy and soft collisions. Bellwraith and Abyssal are the softest, followed by Riftmaw and Veilwing. Eclipse and Thornjaw hold their shape more firmly. Each organ has an independent suspension and damage history. Small pieces keep cropped masks and textures for recuts and undo.

## Next run

Continue from v122. Check landing feel on physical phones when available, especially when Abyssal loses many tentacles. The next gameplay priorities are active enemies, interactive arenas and the cinematic replay director. Protect the 122 ms crossing, 1.5% response, aim freeze and click. Keep notes only and leave preview media local.

---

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
