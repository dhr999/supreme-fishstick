# 3D Wedding Invitation Envelope - Approach Analysis

## Current State
The project uses **Three.js (r187)** with **GSAP** for a real-time 3D envelope animation. The implementation includes:
- Procedural paper texture generation (CanvasTexture)
- Geometric envelope construction (planes for panels, flap, seams, card)
- Wax seal with bump mapping (embossed "E&J")
- Real-time shadows (PCFSoftShadowMap, ACESFilmic tone mapping)
- Mouse parallax + idle floating animation
- GSAP timeline for opening sequence (seal split → flap open → card rise → fade out)
- Reduced motion / WebGL fallback

---

## Approach Comparison

### Option A: Blender Pre-Rendered Animation (Video / Image Sequence)

| Factor | Assessment |
|--------|------------|
| **Visual Fidelity** | ★★★★★ Photorealistic. Subsurface scattering, true paper fibers, accurate caustics, physically correct wax seal breakage, cloth-like flap dynamics, global illumination. |
| **Mobile Performance** | ★★★★★ Excellent. Hardware-decoded video (H.264/HEVC/AV1) or image sequence with requestVideoFrameCallback. Zero GPU geometry/shader cost. ~2-5 MB for 3-4s at 1080p. |
| **Loading Time** | ★★★☆☆ Moderate. Video must download before playback starts (unless streaming). Image sequences need multiple requests. Preload strategy critical. |
| **Animation Smoothness** | ★★★★★ Locked to display refresh. No frame drops. Consistent 60/120fps. |
| **Interactivity** | ★☆☆☆☆ None. Pre-baked. Cannot respond to mouse parallax, touch tilt, or variable timing. |
| **Implementation Complexity** | ★★☆☆☆ Low (frontend). High (Blender artist time). Requires Blender expertise, render farm or local render time. Iteration cycle: Blender → render → export → test. |
| **File Size** | ★★★☆☆ 2-10 MB (video) or 5-20 MB (image sequence). Larger than Three.js bundle (~150 KB gzipped three.module.js). |
| **Customization** | ★☆☆☆☆ Hard. Text changes (names, date) require re-render. Color/theme changes require re-render. |
| **Accessibility** | ★★★★☆ Can provide static fallback image + transcript. No reduced-motion issues (just don't play). |
| **Stack Fit** | Requires adding video/image assets. No new JS deps. |

**Best for:** Hero marketing sites, fixed cinematic intros, maximum visual fidelity, no interactivity needed.

---

### Option B: Three.js Interactive 3D (Current Approach)

| Factor | Assessment |
|--------|------------|
| **Visual Fidelity** | ★★★★☆ Good with effort. PBR materials, tone mapping, procedural textures, bump maps. Limited by real-time constraints: no true subsurface scattering, simplified geometry, baked shadows only. |
| **Mobile Performance** | ★★★☆☆ Variable. Three.js + shadows + post-processing on mobile GPUs can drop frames. 0.187 is modern but shadow maps (1024²) + multiple lights + render loop = ~15-30ms/frame on mid-tier phones. |
| **Loading Time** | ★★★★★ Fast. ~150 KB Three.js (gzipped) + procedural textures (zero download). First frame in <200ms on 4G. |
| **Animation Smoothness** | ★★★☆☆ Depends on device. `requestAnimationFrame` + GSAP. Heavy scenes can jank on low-end. `prefers-reduced-motion` fallback exists. |
| **Interactivity** | ★★★★★ Full. Mouse parallax, touch tilt, scroll-linked progress, dynamic camera, responsive to viewport. |
| **Implementation Complexity** | ★★★★☆ High. Geometry math, material tuning, animation choreography, cross-browser WebGL quirks, memory management, resize handling, cleanup. |
| **File Size** | ★★★★★ Tiny. ~150 KB JS + 0 KB assets (procedural). |
| **Customization** | ★★★★★ Trivial. Text, colors, dates, dimensions all JS variables. CMS-friendly. |
| **Accessibility** | ★★★☆☆ Requires careful focus management, reduced-motion fallback, ARIA. Current impl has good basics. |
| **Stack Fit** | ✅ Already in stack. Vite + Vanilla JS + GSAP + Three.js. |

**Best for:** Interactive experiences, dynamic content, tight bundle budgets, teams with 3D/JS expertise.

---

### Option C: Hybrid - Pre-Rendered Video + Three.js Fallback/Overlay

| Factor | Assessment |
|--------|------------|
| **Visual Fidelity** | ★★★★★ Video for hero quality. |
| **Mobile Performance** | ★★★★★ Video playback is cheap. |
| **Loading Time** | ★★☆☆☆ Video download + Three.js. |
| **Interactivity** | ★★★☆☆ Limited. Could use Three.js for idle state (floating envelope), then swap to video on open. |
| **Complexity** | ★★★★☆ Highest. Two pipelines to maintain. |

---

### Option D: CSS 3D / WebGL Shaders (Minimal Three.js)

| Factor | Assessment |
|--------|------------|
| **Visual Fidelity** | ★★★☆☆ CSS 3D transforms can't do curved folds, realistic lighting, shadows. Custom WebGL shaders (via Three.js or raw) can achieve more but reinvent Three.js. |
| **Mobile Performance** | ★★★★☆ CSS 3D is GPU-accelerated. Shaders vary. |
| **Complexity** | ★★★★★ Shader math for paper folding, wax seal physics = very high. |

---

## Detailed Technical Assessment for This Project

### Current Three.js Pain Points (from code review)
1. **Geometry is boxy** - Envelope made of flat planes. Real envelopes have curved folds, thickness, paper curl.
2. **Seams are painted lines** - Not actual folded geometry with thickness.
3. **Wax seal break** - Two half-cylinders separating looks mechanical, not organic fracture.
4. **Paper material** - Procedural noise is good but lacks fiber orientation, specular variation, subsurface glow at edges.
5. **Shadows** - PCFSoftShadowMap helps but contact hardening shadows need more samples or variance shadow maps.
6. **Flap dynamics** - Simple rotation around hinge. Real flap has inertia, slight bend, air resistance.
7. **Card rise** - Linear translation. Real card slides with friction, slight rotation, paper-on-paper sound (not visual but implied).

### What "Realistic Physical-Looking" Requires
| Visual Feature | Three.js Difficulty | Blender Difficulty |
|----------------|---------------------|-------------------|
| Paper fiber microstructure | Hard (procedural shader) | Easy (displacement/texture) |
| Curved fold lines with thickness | Hard (custom geometry) | Easy (modifier stack) |
| Wax seal organic fracture | Very Hard (simulation) | Medium (fracture modifier / manual) |
| Subsurface scattering (paper glow) | Medium (custom shader / MeshPhysicalMaterial ssr) | Easy (SSS shader) |
| Contact shadows / ambient occlusion | Medium (baked AO map or SSAO pass) | Easy (baked) |
| Flap inertia / secondary motion | Medium (GSAP physics plugin or custom) | Easy (animation curves) |
| Depth of field / camera lens | Medium (post-processing) | Easy (camera settings) |

---

## Recommendation: **Enhanced Three.js (Option B) with Targeted Improvements**

### Rationale
1. **Stack alignment** - Already Vite + Vanilla JS + GSAP + Three.js. No new tooling.
2. **Bundle size** - Critical for wedding invitation (likely shared via link, mobile-first).
3. **Customization** - Names, date, colors must be editable without re-render pipeline.
4. **Interactivity** - Mouse parallax + idle float is a delightful touch users expect.
5. **Iteration velocity** - Code changes → hot reload in ms. Blender → render → export → test = minutes/hours.
6. **Accessibility** - Reduced-motion fallback already works.

### Specific Enhancements to Achieve "Realistic Physical-Looking"

#### 1. Geometry: Real Envelope Construction
- Use **ExtrudeGeometry** with a **Shape** for the envelope profile (including folded flaps)
- Model **paper thickness** (0.1-0.2mm scale) on all edges
- **Curved fold lines** via `CurveGeometry` or bent planes with `BufferGeometry` vertex displacement
- **Rounded corners** on flap tip (envelopes aren't sharp triangles)

#### 2. Materials: Physical Paper Shader
```javascript
// MeshPhysicalMaterial with:
clearcoat: 0.15,           // Paper coating
clearcoatRoughness: 0.4,   // Micro-scratches
sheen: 0.3,                // Fabric-like fresnel (paper fibers)
sheenRoughness: 0.5,
transmission: 0.02,        // Subsurface scattering approximation
thickness: 0.1,            // For transmission
ior: 1.5,                  // Paper IOR
specularIntensity: 0.3,    // Subtle specular
```
- Add **procedural fiber normal map** (not just bump) using `THREE.DataTexture` with oriented noise
- **Edge glow** via fresnel + transmission for backlit paper effect

#### 3. Wax Seal: Organic Fracture
- Model seal as **single mesh** with **morph targets** or **vertex displacement shader** for break
- Or: pre-fracture in Blender → export as **glTF with morph targets** → drive morph with GSAP
- Add **drips/runners** on seal back (geometry or texture)

#### 4. Animation: Physics-Based Feel
- **GSAP CustomEase** or **CustomWiggle** for flap overshoot/wobble
- **Flap secondary motion**: slight bend (scaleY) as it swings
- **Seal break**: stagger halves with slight rotation variance, add particle puff (CSS/Canvas)
- **Card rise**: friction curve (slow start, accelerate, decelerate at top), slight X/Z wobble

#### 5. Lighting & Shadows: Cinematic
- **HDRI environment** (tiny .hdr or .exr, ~200 KB) for realistic reflections
- **Contact shadows**: `THREE.ContactShadows` (r150+) or custom shader
- **Volumetric light shafts** (optional, post-processing)
- **Bloom** on wax seal highlights (UnrealBloomPass, ~5 KB)

#### 6. Performance Optimizations
- **InstancedMesh** for any repeated elements (particles, fibers)
- **Geometry merging** for static envelope parts
- **Shadow map caching** (only update when light/object moves)
- **Level of Detail**: simplify geometry on mobile (detect via `navigator.deviceMemory` or GPU benchmark)
- **OffscreenCanvas** for render loop (if browser support allows)

---

## Alternative: Minimal Blender Assist (Not Full Pre-Render)

**Use Blender only for:**
1. **Baked AO / Curvature / Normal maps** for the envelope geometry → export as textures
2. **Fracture morph targets** for wax seal → export as glTF morphs
3. **HDRI** for lighting reference

**Keep in Three.js:**
- All animation, interactivity, text rendering, dynamic colors

This gives "Blender quality textures" with "Three.js interactivity" - best of both.

---

## Implementation Plan (If Proceeding with Enhanced Three.js)

### Phase 1: Geometry & Materials (Week 1)
- [ ] Build envelope in Blender → export glTF with UVs, vertex colors for fold lines
- [ ] Create physical paper material (MeshPhysicalMaterial + sheen + transmission)
- [ ] Generate procedural normal map for paper fibers (DataTexture)
- [ ] Bake AO/curvature maps in Blender → apply as `aoMap`

### Phase 2: Wax Seal & Animation (Week 1-2)
- [ ] Model seal with fracture morph targets in Blender
- [ ] Implement GSAP-driven morph animation for organic break
- [ ] Add seal dust/particle puff (CSS or Canvas overlay)

### Phase 3: Polish & Performance (Week 2)
- [ ] HDRI environment lighting
- [ ] Contact shadows + bloom pass
- [ ] Mobile LOD + performance profiling
- [ ] Reduced-motion static fallback (render one frame to canvas → show as image)

### Phase 4: Integration & Testing (Week 2-3)
- [ ] Cross-device testing (iOS Safari, Android Chrome, desktop)
- [ ] Accessibility audit
- [ ] Bundle size check

---

## Decision Request

**Please confirm:** Should I proceed with the **Enhanced Three.js approach** as outlined above?

If yes, I will:
1. Set up the enhanced Three.js implementation in the worktree
2. Create the improved envelope geometry (optionally using Blender for base mesh + baked maps)
3. Implement physical paper material with sheen/transmission
4. Add organic wax seal fracture via morph targets
5. Polish lighting, shadows, and animation curves
6. Ensure mobile performance and accessibility

**Or** would you prefer a different approach (full Blender pre-render, hybrid, etc.)?