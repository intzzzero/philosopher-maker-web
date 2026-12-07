---
name: diorama-time-compositor
description: >-
  Guides implementing the continuous day/night and seasonal time clock, 2-tier
  time tempo (ambient fast-day loop + 2-3s compressed leap timelapse),
  simultaneous exterior and interior lighting/seasonal cues, 8-layer 2D
  compositor, prop-slot inspection hitboxes, and shared Canvas 2D personalized
  30yo result card PNG renderer in src/diorama/. Use whenever building or
  modifying diorama visuals, lighting, particles, or result-card export.
---

# Diorama Time Engine & 8-Layer 2D Compositor (`src/diorama/`)

## Authoritative References
- Exterior × Interior time & season spec: `docs/plan/PLAN_v2.md` (§3, §4, §8, §9)
- Global invariants: `AGENTS.md` (§2.4, §2.5, §2.6, §2.9)

---

## 1. Continuous Time Model (`timeOfDay` & `seasonProgress`)

Time must feel **continuously alive and rapidly passing** both outside and inside the diorama—never a static slide deck.

- **`timeOfDay ∈ [0, 1)`**: Normalized 24-hour clock (`0.0` midnight, `0.25` dawn, `0.50` noon, `0.75` dusk).
- **`seasonProgress ∈ [0, 8]`**: Continuous seasonal timeline across two full cycles (`0..4` ages 8–14, `4..8` ages 16–24, returning to `8+` at age 30).
- **2-Tier Time Tempo**:
  1. **Ambient Flow (while choosing)**: Runs at ~`18–24s` per full day (`timeOfDay` advancing smoothly). Sun/moon/stars cross the window, distant streetlights ignite at dusk, window light shafts glide across the room floor, desk lamp/candle switches on smoothly past dusk threshold, and the character cycles subtle day vs night idle postures.
  2. **Leap Acceleration (2–3s on choice confirmation)**: Drives `1.5–2` accelerated day/night waves while interpolating `seasonProgress` to the next stage, spinning wall-clock hands, flipping the desk calendar, morphing tree foliage/weather/room seasonal details, stepping character growth silhouette, and ticking the age/season header (`10세 · 여름` → `11세` → `12세 · 가을`).
  - Allow a gentle second tap/click during leap transition to fast-settle without skipping state updates.

---

## 2. Simultaneous Exterior & Interior Visual Cues

Every state must visibly express **both day/night AND season** inside and outside:

| Axis | Exterior (Window / Outdoor Cut) | Interior (Windowed Room) |
| --- | --- | --- |
| **Day** | Sun arc, bright sky gradient, shifting outdoor shadows | Moving angled window light beam + sill shadow across floor/wall; desk lamp off; reading/window-gazing idle |
| **Night** | Deep indigo sky, stars/moon arc, distant village windows & streetlamps lighting up | Cool ambient interior multiply tint + warm glowing desk lamp/candle additive cone + soft wall shadow; writing/contemplating idle |
| **Spring** | Sprouts/blossoms on growing tree, drifting petals | Cracked window with swaying curtain, 1–2 petals on sill, light shirt/cardigan |
| **Summer** | Lush foliage, bright clouds or rain streaks | Turning fan (or hand fan), raindrops gliding down windowpane, cool glass, short sleeves |
| **Autumn** | Crimson/amber leaves, falling foliage, long copper sunset | Low warm sunbeams with floating dust motes, warm mug/dried leaf on desk, knitwear |
| **Winter** | Bare branches, falling snow, snow resting on sill | Faint frost along window glass edge, steaming teacup, blanket/radiator glow, thick sweater |

- **Exterior Expansion Cuts (Ages 14 & 20)**: Must share the same `timeOfDay` clock so outdoor sky, shadows, and streetlamp/window lights continue cycling seamlessly before returning to the room.

---

## 3. Isometric Floating Cutaway Composition & 8-Layer 2D Compositor Order

- **Camera & Framing (Locked)**: Render an **isometric (quarter-view / 2:1) floating cutaway room diorama** resting on a clean plinth—two exposed back walls meeting at the top corner (left back wall with a large angled window, sill, and warm lamps; right back wall with corner door, framed wall note/poster, bookshelf/cabinet/desk), open front sides showing warm wood floor, rug, seating, and the growing virtual child (see composition reference `docs/design/references/isometric_room_composition_ref.jpg`; do not copy reference textures—author original 16-bit painterly pixel art).
- Composite strictly in this painter's order on a crisp low-res logical pixel canvas scaled with `imageSmoothingEnabled = false` (`image-rendering: pixelated`):

1. **Sky & Celestial Layer**: Interpolated sky palette from `timeOfDay` + sun/moon/star trajectory.
2. **Exterior Layer**: Growing tree (age 8→30 scale) × season foliage + distant roofs/hills + night-only emissive streetlamp/window mask.
3. **Room Base & Seasonal Interior Layer**: Windowed room + season-specific interior details (curtain sway, fan, frost, rain on glass).
4. **Persistent Prop Slots (`slot1`..`slot6`)**: Choices from ages 8–18 rendered at fixed anchor coordinates with gentle aging wear. Expose matching normalized hitboxes for optional hover/tap diary inspection.
5. **Character Layer**: 4 growth silhouettes × seasonal outfit × day/night subtle idle animation.
6. **Dynamic Lighting Layer**:
   - Angled window light shaft + floor shadow driven by `timeOfDay`
   - Interior ambient color-temperature tint (`multiply` / palette shift)
   - Warm interior lamp/candle emissive cone (`lighter` / additive) fading in smoothly at dusk
7. **Weather & Atmosphere Particles**: Petals, rain, leaves, snow outside + dust motes catching interior sunbeams.
8. **Compressed Time Cues**: Rotating wall-clock hands, desk calendar flip during leap transitions.

---

## 4. Shared Personalized Result Card Renderer

- Reuse the **exact same 8-layer compositor** to render the final 30-year-old room snapshot (frozen at the ending's signature season and time of day, with all 6 player-accumulated props visible) onto an offscreen high-DPI Canvas 2D (`1080×1350` 4:5 or `1080×1920` 9:16).
- Frame the crisp integer-scaled pixel room inside the `PHILOSOZZY` editorial card layout (Paper/Ink, square borders, RIDIBatang title & attitude sentence, 2-line personalized bio, `PHILOSOZZY / Jazz thinks. Philosophy listens.`).
- Wait for `document.fonts.ready` before drawing text onto the Canvas so RIDIBatang and Pretendard never fall back to system fonts.

---

## 5. Comfort, Performance & Accessibility Gate

- **Photo-safety**: Never strobe or flash sharply during accelerated day/night leaps. Keep luminance modulation smooth and strictly `<3Hz`.
- **`prefers-reduced-motion`**: Freeze fast clock rotation, particle motion, and rapid day/night waves; show calm static color-temperature crossfades on stage transitions.
- **Frame budget**: Pause `requestAnimationFrame` when `document.hidden` is true, and target steady 60fps on mid-tier Android Chrome and iPhone Safari without thermal spikes.
