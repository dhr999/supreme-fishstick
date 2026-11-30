# Realistic 3D Wedding Envelope — Approach Evaluation

Branch: `feature/3d-realistic-envelope`
Status: investigation complete, recommendation below, implementation follows on this branch.

---

## 1. Why the current envelope reads as flat

The existing `src/sections/intro.js` is technically Three.js, but it is built like a
layered 2D illustration:

| Current choice | Why it looks flat |
| --- | --- |
| Back panel, front "pocket" and seams are all `PlaneGeometry` at almost the same `z` (0.09, 0.11, 0.111). | There is no real folded structure, no paper thickness and no layered occlusion. |
| Envelope folds are thin dark planes laid on top of the front. | Painted-on lines, not edges that catch light and cast contact shadows. |
| Paper is one `MeshStandardMaterial` with a canvas noise `map`. | No normal/roughness variation, no sheen, no environment reflections. |
| Lighting is hemisphere + one directional + one point light, no environment map. | Paper has no soft specular response, so it reads as matte plastic. |
| Camera is dead-on at `(0, 0, 5.2)`, envelope is almost square to camera. | No visible side thickness, no perspective foreshortening, no 3/4 depth cue. |
| Wax seal is two thin half-cylinders with a flat bump texture. | Reads as a sticker; the split is a clean geometric cut. |
| Exit scales the whole group to `0.6`. | Scaling a "physical" object immediately breaks the illusion. |

The fix is not more CSS shadows. It is real geometry, real material response and a
camera/light setup that shows depth.

---

## 2. Options considered

### Option A — Blender-authored, pre-rendered video / image sequence

Model and animate the envelope in Blender, render with Cycles/EEVEE (baked GI,
depth of field, motion blur, cloth-like paper), then play a video or frame sequence
in the intro.

**Strengths**

- Highest possible visual ceiling: real GI, subsurface paper, fibre fuzz, DOF, motion blur.
- Complex physical motion (cloth, ribbon, wax fracture) can be simulated and baked.
- The browser only decodes video; no per-frame 3D cost.

**Weaknesses**

- **Payload.** A 6 s 1280×720 VP9-with-alpha clip at a quality that survives paper
  grain is roughly 3–6 MB. A PNG/WebP sequence with alpha is 15–30 MB. That is
  10–30× the entire current JS bundle.
- **Alpha is not portable.** VP9 alpha is inconsistent on iOS/Safari; HEVC-with-alpha
  is Safari-only. The usual workaround is a baked background, which then cannot sit
  on the live CSS gradient.
- **Autoplay restrictions.** iOS low-power mode blocks autoplay; a tap-to-play gate
  defeats the "seamless intro" effect.
- **No interaction.** Fixed camera, fixed lighting, no pointer parallax, no responsive
  re-framing. On a 375 px phone the composition is a crop of a desktop render.
- **Iteration cost.** Every copy, date, colour or timing change requires a Blender
  re-render and re-encode.
- **Accessibility/fallback.** Reduced motion needs a poster frame; no-WebGL still needs
  a DOM fallback. The fallback becomes a second design to maintain.

**When it wins:** a cinematic, non-interactive hero where photorealism is the product
and a 5–10 MB download is acceptable.

### Option B — Blender-authored glTF, rendered by Three.js at runtime

Model in Blender, export a `.glb` (Draco/Meshopt compressed, KTX2 textures), play
authored animation clips in Three.js.

**Strengths**

- Keeps real-time interaction, responsive framing and the existing stack.
- Can use Blender for genuinely hard geometry (simulated ribbon bow, cloth folds).
- Still gets PBR materials, environment lighting and soft shadows.

**Weaknesses**

- For a folded-paper envelope the mesh is simple; a glTF pipeline adds asset files,
  compression tooling and a Blender dependency for very little gain.
- Textures and animation data add 0.5–3 MB, plus a loader and decoder.
- Iteration still crosses two tools.
- Animation clips are less controllable than direct GSAP tweens for a bespoke sequence.

**When it wins:** the brief requires a simulated ribbon/cloth bow or a hero prop with
hundreds of thousands of triangles.

### Option C — Procedural Three.js geometry + PBR materials (recommended)

Build the envelope as real folded panels (extruded shapes with thickness and bevels),
use `MeshPhysicalMaterial` paper with procedural normal/roughness maps, a PMREM
environment map for soft reflections, one shadow-casting key light, a 3/4 perspective
camera, and GSAP for the opening sequence.

**Strengths**

- Directly fixes every flatness cause: real folds, thickness, bevel highlights,
  layered occlusion, paper sheen, environment specular, perspective.
- **Zero network assets.** Textures are generated on a canvas at runtime; `three` is
  already a dependency. No model/video download, no alpha-codec issues.
- Fully interactive: pointer parallax, responsive camera framing, tap/keyboard open.
- Same stack (Vite + Vanilla JS + GSAP + Three.js); no new build tooling.
- Easy to keep reduced-motion / no-WebGL / no-JS fallbacks.
- Fast iteration: geometry, copy, colours and timing are code.

**Weaknesses**

- Visual ceiling is below an offline Cycles render: no true GI, no motion blur, no
  physically simulated cloth. With good PBR, environment lighting and contact shadows
  the gap is small for a paper envelope.
- Requires care with mobile GPU budgets (pixel ratio, shadow map size, texture size).
- Procedural textures need art direction to avoid looking "generated".

**When it wins:** this brief — a physically plausible paper object, short opening
sequence, mobile-first, interactive, existing web stack.

---

## 3. Comparison

| Criterion | A. Pre-rendered video | B. Blender glTF | C. Procedural Three.js |
| --- | --- | --- | --- |
| Visual ceiling | ★★★★★ | ★★★★☆ | ★★★★☆ |
| Paper/fold realism achievable | ★★★★★ | ★★★★☆ | ★★★★☆ |
| Interaction / parallax | none | yes | yes |
| Responsive framing | crop only | yes | yes |
| Download weight | 3–30 MB | 0.5–3 MB + decoder | ~0 KB extra (three already bundled) |
| Time to first frame | video metadata + first frames | model + texture decode | geometry + ~20 ms texture gen |
| Mobile GPU cost | decode only (but bandwidth/battery) | moderate | low–moderate, tunable |
| Animation control | baked only | clip + runtime | frame-perfect GSAP |
| Iteration speed | slow (Blender + encode) | medium | fast (code) |
| Build/tooling complexity | high (render pipeline) | medium–high | low (existing stack) |
| Accessibility fallback | poster frame | DOM fallback | DOM fallback (already exists) |

---

## 4. Recommendation

**Option C: procedural Three.js geometry with PBR materials.**

Reasons:

1. The target is a **paper envelope**, not a photoreal human or a simulated fabric bow.
   Real folded geometry + PBR + environment lighting closes most of the realism gap.
2. It keeps the intro **interactive, responsive and accessible** with the existing
   Vite + Vanilla JS + GSAP stack.
3. It adds **no network payload** for models, textures or video, which matters most on
   the mobile devices this invitation will be opened on.
4. It is **fast to iterate** on copy, palette, timing and camera without a render farm.

Blender remains the right tool only if a future brief demands a photoreal simulated
ribbon/cloth bow or cinematic depth of field. In that case, prefer **Option B (glTF in
Three.js)** over Option A, because it preserves interaction, responsive framing and
resolution independence. Option A is the last resort for a fixed cinematic hero.

---

## 5. Implementation plan (this branch)

### 5.1 Geometry — real folded envelope

- **Back panel**: extruded rounded rectangle, ~0.02 world units thick, small bevel.
- **Inner liner**: separate inset panel with a blush lining texture, visible when open.
- **Left / right side flaps**: real triangular panels folded in from the side edges,
  each extruded with a bevel and placed at a distinct `z` layer.
- **Bottom flap**: trapezoid folded up, distinct `z` layer.
- **Top flap**: pentagon with a rounded point, extruded, hinged at the top edge, with a
  separate inner lining panel on its back face.
- **Layer order**: back → liner → card → bottom flap → side flaps → top flap. Each layer
  is offset in `z` so edges occlude and cast real contact shadows.
- **Card**: thin rounded slab with a printed front, letterpress bump map and a subtle
  gold rule. The printed face sits proud of the extruded body's front bevel.
- **Wax seal**: irregular extruded disc (seeded radius noise) split into two jagged
  halves, with an embossed monogram face and a few wax crumbs on break. At rest an
  intact disc hides the seam; the break swaps in the pre-built halves.
- **Creases**: thin, low-opacity lines along fold edges plus bevel highlights; no
  painted-on seam strips.

### 5.2 Materials — paper, not plastic

- `MeshPhysicalMaterial` with:
  - subtle `sheen` for fibre scatter,
  - high roughness (~0.85) with a procedural roughness map,
  - fine procedural `bumpMap` (grain + long fibres), tiled with mirrored wrapping so
    the non-seamless texture never shows a repeat line,
  - low `clearcoat` (paper has almost none; wax has more),
  - darker cut-edge material on extruded sides.
- Card print rendered to a high-resolution canvas (fonts already loaded by `initMotion`),
  with a matching bump map for letterpress.
- Wax: `MeshPhysicalMaterial` with moderate clearcoat, roughness variation and a
  mottled colour/bump texture.
- All colour textures in `SRGBColorSpace`; data maps left linear; anisotropy set from
  the renderer.

### 5.3 Lighting, environment, camera

- **PMREM environment** generated once from a small procedural studio gradient
  (no addon import, no network asset). Gives soft specular response on paper and wax.
- **Key directional light** with PCF soft shadows (2048 desktop / 1024 mobile),
  tuned shadow camera and normal bias.
- **Cool fill + warm rim** for edge separation.
- **Contact shadow**: soft radial gradient plane under the envelope plus the real
  shadow, so the object feels grounded.
- **Camera**: 3/4 perspective view (slight yaw/pitch), responsive distance so the
  envelope fits both portrait and landscape, subtle pointer parallax.

### 5.4 Opening sequence (GSAP)

1. Seal cracks: jagged halves separate, tilt and fall with a few wax crumbs.
2. Top flap opens around its real hinge with a small settle/overshoot; the lining is
   revealed.
3. Card rises out, moves in front of the pocket, tilts toward the viewer.
4. Envelope settles back/down while the camera eases in; overlay fades to the page.
5. `finish()` keeps the existing contract: hide overlay, unlock scroll, dispose,
   focus `#hero-title`, call `options.onOpened()` exactly once.

Idle: gentle float + parallax. No scaling of the physical object during exit.

### 5.5 Performance & robustness

- Cap pixel ratio at 2 (1.5 on small screens), pause the RAF loop when hidden.
- Generate procedural maps at 512 px (1024 only for card print) to keep startup cheap.
- Dispose geometries, materials, textures, PMREM render target and renderer.
- Keep the existing reduced-motion, WebGL-failure, no-JS and keyboard paths.
- Responsive `resize()` recalculates camera framing and renderer size.

### 5.6 Acceptance criteria

- Envelope has visible thickness, layered folds, bevel highlights and a real cast shadow.
- Camera shows a 3/4 view; side edges and the flap lining are visible during opening.
- Paper and wax respond to light (specular/sheen) rather than reading as flat fills.
- 60 fps on a mid-range phone in the idle state; no long tasks > 50 ms at init.
- `npm run build`, `npm test` and the Playwright smoke suite pass.
- Reduced-motion and no-WebGL users see the page immediately.
