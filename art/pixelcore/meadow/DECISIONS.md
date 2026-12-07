# Decisions — meadow plate (철학자 키우기)

- **Deliverable:** still — one 480×288 PNG scene plate for the game (`public/pixel/scenes/scene_meadow.png`, snapped to HOPPER_40 afterwards). Budget 45 min.
- **Frame:** 480×288 (the game's plate size, shown at integer scale). Smallest thing that must read: the trunk, ~13 px wide. Locked camera, eye level, horizon at ~47 %.
- **Input:** words only (the user's brief: Edward Hopper-like quiet light, pixel art consistent across six scenes). Game layout: talk window covers the bottom ~30 %, command window the top-right ~40 % × 45 %: the subject sits left of centre, top-right is calm sky.
- **Planes:** sky (bands + two cloud heights, unlit, lightest light at the horizon) · far (two flat hazed ranges, L 40–60) · mid (wooded rise right and left, pasture) · play (the near hill facing up, the path, the tree: darkest dark in the crown's shade) · fore (framing grass, two lower corners, 3 unlit ink tones).
- **Shapes:** crown ellipse 0.22–0.48 × 0.07–0.36; trunk 0.35–0.38 × 0.3–0.5; crest falling from 0.5 under the tree to 0.7 at the edges; path from the tree's foot to 0.55–0.8 at the bottom; tree line 0.52–1 × 0.45–0.55.
- **Forms:** land: up-facing strips tilted ±0.35 by noise (the light makes the patchwork); path: formPlane pitch 64 to the horizon; trunk: treeTrunk surface (relief); crown: crownMass clumps; far: flat silhouettes, one normal each.
- **Materials:** grass rows (course 3 px, run 22 px); path grain + streaks + marks, wear .4; bark streaks; leaf marks .25; woods clumps 7 px.
- **Light:** key from the left (azimuth 162, elevation 26, warm #ffe2b8, 1.6); fill near .08 / far .21 (linear); day haze #c9d6d3; cloud shadow on the play plane only; no shafts; rim 1 px at .45. The tree is a form caster (long shadow to the right).
- **Motion:** none: still.
- **Palette:** HOPPER_40-derived ramps (sky, cloud, range, wood, grass, earth, bark, leaf, ink) + lit ramps; ≤ 256; snapped to HOPPER_40 at export.
- **Anchor:** none
- **Regions to check:** canopy (clumped leaves, lit left / shade right), trunk (bark, lit edge), field (grass rows), path (packed earth), far_hills (two flat values).
- **Out of scope:** figures (the child appears only in the dialogue face), animation (the game adds its own day/night and particles).
