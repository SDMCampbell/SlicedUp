# KIRU physics and anatomy study

**B selected · Riftmaw trial at v116 · All six hunts at v122 · 16 December 2026**

The design study below uses v80 as its baseline. The [third run](run-report.md) introduced layered anatomy on Riftmaw. After the landing and collision trials, v122 extended it to all six hunts with separate suspension for each organ and different softness by species. Active enemies arrived in v160 and the [cinematic replay director](README.md#cinematic-replay) in v196. Interactive arenas are the remaining follow-up.

## What a player would see

Imagine Riftmaw in Omnislash. Two diagonals form the sides of a triangle around the pulse heart. You have a horizontal cut lined up just beneath it. In Through, the equivalent choice is which landing will give you that last angle.

| Direction | What happens after the diagonals | Your last cut | Relative scope |
| --- | --- | --- | --- |
| **A · Articulated bodies** | A plate splits, rotates and pulls the shoulder down. The heart stays in the original scoring position. | Close the triangle you planned. A loose arm crossing the line can split again. | Smallest change to play and art |
| **B · Layered, deformable anatomy** | A rigid rib separates. The taut membrane recoils, and the heart settles a little inside the remaining tissue. | Follow the displaced outline and close the seam a little lower. A held aim freezes the exact pose that will be scored. | Larger change to geometry and rendering, same controls |
| **C · Volumetric anatomy** | You can see the exposed interior and the back of the heart in a depth preview. | The line clears the near side, but its exit could clip the far side. Adjust the plane until both clear. | Largest change to controls, assets, scoring and rendering |

**My pick is B.** The interesting decision is whether to take a very tight line now or leave clearance for the next cut. The same skill still matters on a phone. A gives the cleanest fixed puzzle. C makes sense if reading depth should become a core skill.

### A · Give the alien weight

Keep the existing organ puzzle. Drive an articulated skeleton toward each alien's authored pose. Give it support contacts, joint limits and a recovery response. Divide the visible material exactly where the stroke crosses it. Each detached chunk inherits momentum and remains cuttable, including between joints. If a leg loses support, the remaining leg loads up and the free hand tries to catch the fall. The click releases the full weight of the collapse.

This can reuse the most vector art. The main risk is a cardboard appearance around the torso. A fixed scoring region also limits how far the chest can visibly drift before the click. The [Rapier joint guide](https://www.rapier.rs/docs/user_guides/javascript/joints/) covers the mechanical connections. [SIMBICON](https://www.cs.ubc.ca/~van/papers/Simbicon.htm) demonstrates pose control with balance feedback in simulated characters. Riftmaw would need its own recovery poses and rules for lost support.

### B · Give the player a body that changes under each cut

Use the same support skeleton. Put hard plates over a deformable sheet of muscle and membrane. Embed the organ in that sheet with a small, damped range of movement. Each line passes through all layers in its path. Hard surfaces separate cleanly, soft edges pull back and filaments stretch across a partial cut. The exposed cross-section follows the actual stroke. A detached piece can take another cut.

**Keep scoring legible.** Store each incision on the material it crossed. When a patch bends, the seam and the visible organ contour travel with it. Map a new line through the current pose into that material, splitting it wherever the deformation changes. Join cuts there. A gap visible at an earlier seam stays open. Evaluate enclosure, intact organs and cutout area there too, so squeezing the tissue cannot improve payout. Expose any remaining connection in the aiming preview. A decorative strand cannot secretly veto an enclosed cut or free an organ by itself.

Capture the visible pose as soon as aim begins. Preview and resolve against the same capture, including fast queued Through inputs. Front layers add depth and material response without a new depth control. Keep an intact enclosure secured once freed until another direct hit or Thousand Cuts. Limit drift between inputs, especially beside a tight line. If tests find players chasing the outline, pin the organ during the combo and keep local deformation and recutting.

There is a practical starting point. Rapier's [JavaScript 2D API](https://rapier.rs/javascript2d/classes/World.html#cutSoftBody) documents segment cuts that create independent soft bodies. Its [soft-body guide](https://www.rapier.rs/docs/user_guides/javascript/soft_bodies/) describes bindings to rigid parts, mesh skinning and tear events. Test those against tight skims and intersecting slits before choosing the engine. Exact scoring, visual seams and remapping game references after a split remain KIRU's responsibility.

An alternative is a small local solver with stretch and area constraints based on [XPBD](https://matthias-research.github.io/pages/publications/XPBD.pdf). [Detailed cutting of thin sheets](https://jamesobrien.com/papers/Manteaux-IDC-2015-11/index.html) provides a precedent for separating fine cut geometry from a coarser simulation. [This browser example](https://matthias-research.github.io/pages/tenMinutePhysics/12-softBodySkinning.html) demonstrates how a detailed surface can follow a simpler body. These are building blocks. None establishes a mobile frame rate for this game.

### C · Make the back of the alien count

Build a volume for each creature, including internal organs. Turn each screen line into a cutting plane with a visible entry and exit. In this design, the player can adjust tilt while holding aim. A slice angled away from the heart could clear it and still pass behind another organ. Show danger on both faces and highlight any surviving connection before release. At the click, a solid wedge could tumble out with its cross-section intact.

With all cuts perpendicular to the screen, many encounters would still play like B. The case for C is the additional spatial decision. It would require new 3D art, a renderer, a way to judge depth on touchscreens, and a new test for enclosure and volume. [Sifakis, Der and Fedkiw](https://graphics.cs.wisc.edu/Papers/2007/SDF07/) describe repeated arbitrary cuts in deformable volumes and the problem of thin, unstable elements. Rapier also [documents triangular cuts in 3D](https://www.rapier.rs/docs/user_guides/javascript/soft_bodies/). A plane spanning the alien, the newly exposed surface and the player's depth preview would still need to be built and tested.

## What v80 tells us

- [Strike handling](game.js) samples the currently posed body for contact. [Injury handling](injury.js) already checks whether a cut disconnects a limb from its root. Each limb can detach once. A detached chunk cannot yet split again.
- [Through](hunt.js) follows crossings of finite strokes. [Omnislash](geometry.js) clips with full lines. Both evaluate the harvest against the original body and targets. A new system must preserve the difference between a short slit and a full crossing. It must also handle a grazing hit, a repeated path and a cut through a piece that has moved onto an old path.
- A [122 ms dash](motion.js) spans **at most 1.83 ms of alien motion** at the current [1.5% reaction rate](injury.js). A four-second opening for a follow-up gives just 60 ms of alien time, less when aiming. A naive 60 Hz physics clock scaled by 0.015 would wait about 1.11 real seconds for its first full step from rest.

**Keep three distinct beats.** Open the exact seam, emit a few droplets and play the appropriate material sound as the dash crosses each occupied span. Ease the body and displaced tissue forward in tiny increments during the pause, with a hard freeze on aim. Release stored motion, gravity and collisions on the sheathing click. The player keeps the original speed. Test small substeps and interpolation across different refresh rates. [Small Steps in Physics Simulation](https://matthias-research.github.io/pages/publications/smallsteps.pdf) examines the stability benefits of smaller steps in XPBD.

### Local timing check

Headless Chrome 159 on this computer, current offline game, both modes on all six aliens. One warm-up and four measured passes per route per viewport. Each route reached a complete harvest. The figures are synchronous function times in milliseconds, median / 95th percentile. The narrow viewport emulates touch on the same desktop CPU. These are **neither measured frame rates nor forecasts for a new solver**.

| Viewport | Enter focus (48 calls) | First slash (48) | Follow-up (220) | Follow-ups over 16.7 ms |
| --- | ---: | ---: | ---: | ---: |
| 1280 × 800, DPR 1 | 21.2 / 41.9 | 4.2 / 16.3 | 7.8 / 17.6 | 14 |
| 390 × 844, DPR 2 | 23.7 / 37.4 | 4.0 / 10.2 | 9.3 / 18.5 | 17 |

The check stepped the game at 60 Hz for 99 ticks before focus, then 26 ticks per demo stroke. Ordinary frame rendering and the wait between inputs were outside the timers. The numbers include synchronous drawing done inside the measured calls. Real devices, end-to-end input latency and other browser engines still need testing.

There is already pressure on a 16.7 ms frame. One candidate to profile is the follow-up path in [currentContact](injury.js), which can redraw a posed alien and read 900 × 735 pixels back for a single swipe. Try caching local shapes and querying only pieces near the stroke. Keep exact seam creation synchronous and defer secondary debris. Use lightweight fragments for Thousand Cuts. Test offline startup and bundle size if adopting [Rapier's embedded WebAssembly build](https://www.rapier.rs/docs/user_guides/javascript/getting_started_js/).

## First evaluation after a direction is chosen

1. Start with Riftmaw. Compare a seam that leaves a sliver connected with one that completes separation. Recut the moving piece. Check that the remaining body tries to recover before falling.
2. Carve the pulse heart at three cuts in Omnislash and five in Through. Check a tight skim, an actual hit, an incomplete enclosure, rapid queued inputs and a long held aim. The preview, contact, damage and payout must agree.
3. Check undo and replay with shortened pauses. Record cut order, contact positions, material, connectivity, impulses and pose at release. Restore the physics state when necessary. [Rapier supports world snapshots](https://www.rapier.rs/docs/user_guides/javascript/serialization/), but KIRU also owns the cut history, score and input timing.
4. Compare recordings of frame times and input latency at 30, 60 and 120 Hz, including a physical phone when available. Preserve the 122 ms dash, ultra-slow reaction, four-second chain, 1.34-second finish window and the click. Keep the automatic zero-bounty destruction of **all** organs at 10 Omnislash or 16 Through cuts.
5. Expand to the other five creatures after the first encounter feels right. Use Veilwing to test membrane tension, Abyssal for many moving parts and Eclipse for overlapping arms and multiple organs. Recheck all 12 routes. Keep future iteration notes in the timeline without snapshots or preview videos.

## Immediately after the physics and anatomy overhaul

The player chose the cinematic director before interactive arenas. The list keeps the original numbering.

1. **Active enemies · v160.** Telegraph an incoming attack and its projected path. Let danger advance in slowed time. Cutting a supporting part or interrupting the motion changes the threat and makes the next landing matter.
2. **Interactive arenas.** Use redirect crystals, portals and sliceable structures to change routes and landing positions. Let a carefully chosen line connect multiple enemies.
3. **Cinematic replay director · v196.** Reconstruct the player's actual inputs at full speed, choose camera angles around contact and the click, and recognize styles such as Ghost, Surgeon, Eclipse and Untouchable. Make highlights shareable while keeping generated media out of Git and deployment.
