# Enhanced Three.js 3D Envelope - Technical Specification

## Project Context
- **Stack**: Vite + Vanilla JS (ESM) + GSAP 3.15 + Three.js 0.187
- **Target**: Realistic, physical-looking 3D wedding invitation envelope
- **Reference**: https://aakarshan-and-roohi.netlify.app (visual quality benchmark)
- **Current**: Working Three.js implementation with procedural textures, basic geometry, GSAP timeline

---

## Visual Target Requirements

### Material Realism
| Feature | Current | Target |
|---------|---------|--------|
| Paper fibers | Procedural noise (2D) | Oriented fiber normal map + sheen |
| Paper thickness | 0.18 units (flat planes) | Extruded geometry with 0.1-0.2mm scale thickness |
| Subsurface glow | None | Transmission + thickness on edges |
| Wax seal | Bump map on cylinder | Organic fracture morph targets + clearcoat + drips |
| Fold lines | Painted seams | Actual curved geometry with thickness |
| Flap | Flat plane, simple rotation | Curved flap with secondary bend animation |

### Lighting & Shadows
- HDRI environment map for realistic reflections
- Contact shadows (ground plane + envelope self-shadowing)
- Subtle bloom on wax seal highlights
- ACES Filmic tone mapping (already in place)

### Animation Quality
- Seal break: organic fracture, not mechanical separation
- Flap open: inertia, overshoot, slight bend (secondary motion)
- Card rise: friction curve, slight wobble, paper-on-paper feel
- Idle: floating bob + subtle breathing + mouse parallax

---

## Architecture Overview

```
src/
├── sections/
│   ├── intro.js              # Main entry (refactored)
│   ├── intro/
│   │   ├── index.js          # IntroSection class (orchestrator)
│   │   ├── geometry/
│   │   │   ├── EnvelopeGeometry.js      # Enhanced envelope mesh
│   │   │   ├── CardGeometry.js          # Card with rounded corners
│   │   │   ├── WaxSealGeometry.js       # Seal with morph targets
│   │   │   └── index.js
│   │   ├── materials/
│   │   │   ├── PaperMaterial.js         # MeshPhysicalMaterial config
│   │   │   ├── WaxSealMaterial.js       # Seal material with clearcoat
│   │   │   ├── FiberNormalMap.js        # Procedural fiber normal map
│   │   │   └── index.js
│   │   ├── animation/
│   │   │   ├── OpenTimeline.js          # GSAP master timeline
│   │   │   ├── SealBreakAnimation.js    # Morph target animation
│   │   │   ├── FlapOpenAnimation.js     # Flap with secondary motion
│   │   │   ├── CardRiseAnimation.js     # Physics-based card rise
│   │   │   └── index.js
│   │   ├── lighting/
│   │   │   ├── EnvironmentLighting.js   # HDRI + lights
│   │   │   ├── ContactShadows.js        # Contact shadow system
│   │   │   └── index.js
│   │   ├── postprocessing/
│   │   │   ├── BloomPass.js             # UnrealBloom for seal
│   │   │   └── index.js
│   │   ├── performance/
│   │   │   ├── MobileLOD.js             # Level of detail system
│   │   │   ├── ShadowCache.js           # Shadow map caching
│   │   │   └── index.js
│   │   └── fallback/
│   │       └── StaticFallback.js        # Reduced-motion canvas render
│   └── hero.js             # (unchanged)
├── lib/
│   ├── motion.js           # (unchanged)
│   └── scroll.js           # (unchanged)
├── charts/                 # (unchanged)
└── main.js                 # (unchanged)
```

---

## Detailed Component Specifications

### 1. EnvelopeGeometry (`geometry/EnvelopeGeometry.js`)

**Approach**: Model base envelope in Blender → export glTF with:
- Proper UV layout for texture mapping
- Vertex colors for fold-line masking
- Separate mesh groups: `back`, `pocket`, `flap`, `seams`
- Morph targets for flap curve (optional)

**Three.js Construction** (if not using Blender export):
```javascript
// Dimensions (matching current)
const W = 2.6, H = 1.8, D = 0.18, FLAP_H = 1.05;
const THICKNESS = 0.012; // ~0.12mm at scale

// Back panel (extruded)
const backShape = new THREE.Shape()
  .moveTo(-W/2, -H/2)
  .lineTo(W/2, -H/2)
  .lineTo(W/2, H/2)
  .lineTo(-W/2, H/2)
  .closePath();
const backGeo = new THREE.ExtrudeGeometry(backShape, {
  depth: THICKNESS,
  bevelEnabled: false
});

// Pocket (slightly inset)
const pocketShape = new THREE.Shape()
  .moveTo(-W*0.47, -H*0.47)
  .lineTo(W*0.47, -H*0.47)
  .lineTo(W*0.47, H*0.47)
  .lineTo(-W*0.47, H*0.47)
  .closePath();
// ... extrude

// Flap: curved triangle with thickness
// Use BufferGeometry with curved top edge (quadratic bezier)
// Origin at hinge (top edge center)
const flapGeo = createCurvedFlapGeometry(W * 0.96, FLAP_H, THICKNESS);

// Seams: actual folded geometry (thin extruded triangles)
// Not painted planes - real thickness catches light
```

**Output**: `EnvelopeGroup` with:
- `backMesh`, `pocketMesh`, `flapMesh` (hinge at top), `seamMeshes[]`
- All meshes receive/cast shadows
- UVs mapped for paper texture

---

### 2. PaperMaterial (`materials/PaperMaterial.js`)

```javascript
export function createPaperMaterial(paperTexture, fiberNormalMap, aoMap) {
  return new THREE.MeshPhysicalMaterial({
    map: paperTexture,
    normalMap: fiberNormalMap,
    aoMap: aoMap,
    aoMapIntensity: 0.6,
    
    color: new THREE.Color(0xf5efe7),
    roughness: 0.85,
    metalness: 0.02,
    
    // Paper-specific PBR
    sheen: 0.35,              // Fabric-like fresnel (fibers catch light)
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xfdfbf7),
    
    clearcoat: 0.12,          // Subtle coating
    clearcoatRoughness: 0.35,
    clearcoatNormalMap: fiberNormalMap,
    
    // Subsurface approximation
    transmission: 0.015,      // Tiny light transmission
    thickness: 0.08,          // For transmission effect
    ior: 1.52,                // Paper IOR
    
    specularIntensity: 0.25,
    specularColor: new THREE.Color(0xffffff),
    
    side: THREE.DoubleSide,   // Flap swings past 90°
  });
}
```

**Fiber Normal Map Generation** (`materials/FiberNormalMap.js`):
```javascript
// DataTexture with oriented noise (not random)
// Simulates paper fiber direction using simplex/perlin with anisotropic stretch
function createFiberNormalMap(size = 1024) {
  const data = new Uint8Array(size * size * 4);
  // Generate oriented noise with dominant horizontal fiber direction
  // Convert height → normal (Sobel or central difference)
  // Encode to RGB (normal map format)
  return new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
}
```

---

### 3. WaxSealGeometry (`geometry/WaxSealGeometry.js`)

**Blender Workflow** (recommended):
1. Model seal as cylinder (radius 0.17, height 0.06)
2. Add "E&J" emboss via boolean or displacement
3. Fracture using **Cell Fracture** addon or manual cut → 2-3 pieces
4. Create **morph targets**: 
   - Basis (intact)
   - Frame 1: slight separation
   - Frame 2: further separation + rotation
   - Frame 3: fallen pieces
5. Export glTF with morph targets

**Three.js Usage**:
```javascript
const sealMesh = new THREE.Mesh(sealGeometry, waxSealMaterial);
sealMesh.morphTargetInfluences[0] = 1.0; // Start intact

// Animate via GSAP
gsap.to(sealMesh.morphTargetInfluences, {
  0: 0,  // basis
  1: 1,  // fractured
  duration: 0.5,
  ease: 'power2.in'
});
```

**Fallback (no Blender)**: Procedural fracture using vertex displacement shader

---

### 4. WaxSealMaterial (`materials/WaxSealMaterial.js`)

```javascript
export function createWaxSealMaterial(bumpMap) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xa3203e), // SEAL_COLOR
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    bumpMap: bumpMap,
    bumpScale: 0.012,
    
    // Subsurface for wax translucency
    transmission: 0.15,
    thickness: 0.06,
    ior: 1.5,
    
    // Emissive for bloom highlight
    emissive: new THREE.Color(0x3d0d18),
    emissiveIntensity: 0.05,
  });
}
```

---

### 5. Animation System (`animation/`)

#### OpenTimeline (`animation/OpenTimeline.js`)
```javascript
export function createOpenTimeline(envelope, seal, flap, card, camera, options = {}) {
  const {
    durations = {
      sealSplit: 0.5,
      flapOpen: 1.4,
      cardRise: 1.0,
      sceneFade: 0.6,
    },
    easings = {
      power2In: 'power2.in',
      power2Out: 'power2.out',
      power2InOut: 'power2.inOut',
      backOut: 'back.out(1.2)',
      customFlap: 'customFlapEase', // CustomEase for overshoot
    }
  } = options;

  const tl = gsap.timeline({
    defaults: { ease: easings.power2InOut },
    onComplete: options.onComplete,
  });

  // 1. Seal fractures (morph targets)
  tl.to(seal.morphTargetInfluences, {
    0: 0, 1: 1,
    duration: durations.sealSplit,
    ease: easings.power2In,
  }, 0);

  // 2. Seal pieces fall (if using geometry fracture)
  tl.to(seal.pieces[0].position, { x: -0.5, y: -0.6, z: 0.5, rotationZ: -1.1 }, 0);
  tl.to(seal.pieces[1].position, { x: 0.5, y: -0.6, z: 0.5, rotationZ: 1.1 }, 0);

  // 3. Flap opens with SECONDARY MOTION (bend)
  tl.to(flap.rotation, { 
    x: -Math.PI, 
    duration: durations.flapOpen, 
    ease: 'customFlapEase' // CustomEase: slow start, accelerate, overshoot, settle
  }, durations.sealSplit * 0.4);
  
  // Flap bend (scaleY slightly as it swings)
  tl.to(flap.scale, { 
    y: 0.98, 
    duration: durations.flapOpen * 0.5, 
    yoyo: true, 
    repeat: 1,
    ease: 'power1.inOut'
  }, durations.sealSplit * 0.4);

  // 4. Card rises with PHYSICS CURVE
  tl.to(card.position, {
    y: 0.55,
    z: 0.25,
    duration: durations.cardRise,
    ease: 'customCardEase', // Slow start (friction), accelerate, decelerate at top
  }, durations.sealSplit * 0.7);

  // Card wobble (tiny rotation)
  tl.to(card.rotation, {
    x: 0.02, z: -0.015,
    duration: durations.cardRise * 0.3,
    yoyo: true,
    repeat: 3,
    ease: 'power1.inOut'
  }, durations.sealSplit * 0.8);

  // 5. Scene fade/scale
  tl.to(envelope.scale, { x: 0.6, y: 0.6, z: 0.6, duration: durations.sceneFade }, 'fade');
  tl.to(envelope.position, { y: -0.6, duration: durations.sceneFade }, 'fade');
  tl.to(camera.position, { z: 6.4, duration: durations.sceneFade }, 'fade');

  return tl;
}
```

**Custom Eases** (register once):
```javascript
// Flap: anticipatory, overshoot, settle
CustomEase.create('customFlapEase', 'M0,0 C0.1,0 0.3,0.1 0.5,0.3 0.7,0.6 0.85,1 0.95,0.95 1,1');

// Card: friction start, accelerate, ease out
CustomEase.create('customCardEase', 'M0,0 C0.15,0 0.3,0.15 0.5,0.4 0.7,0.75 0.85,0.92 1,1');
```

---

### 6. Lighting (`lighting/EnvironmentLighting.js`)

```javascript
export async function setupEnvironmentLighting(scene, renderer) {
  // Load HDRI (tiny, ~200 KB .hdr or .exr)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  
  const hdrLoader = new RGBELoader();
  const hdrTexture = await hdrLoader.loadAsync('/hdri/studio_small.hdr');
  const envMap = pmremGenerator.fromEquirectangular(hdrTexture).texture;
  
  scene.environment = envMap;
  scene.background = null; // Transparent, CSS backdrop shows
  
  // Key light (directional, matches HDRI bright spot)
  const keyLight = new THREE.DirectionalLight(0xffeedd, 1.2);
  keyLight.position.set(2.5, 4, 3);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  keyLight.shadow.camera.left = -3.5;
  keyLight.shadow.camera.right = 3.5;
  keyLight.shadow.camera.top = 3.5;
  keyLight.shadow.camera.bottom = -3.5;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);
  
  // Fill light
  const fillLight = new THREE.PointLight(0xffd6cc, 0.4, 10);
  fillLight.position.set(-2.5, 1, 2);
  scene.add(fillLight);
  
  // Hemisphere for ambient
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 0.35);
  scene.add(hemiLight);
  
  // Contact shadows plane
  const contactShadows = new THREE.ContactShadows({
    opacity: 0.25,
    size: 12,
    near: 0.1,
    far: 4,
    resolution: 256,
  });
  contactShadows.position.y = -0.92; // Just below envelope
  scene.add(contactShadows);
  
  return { pmremGenerator, envMap, keyLight, contactShadows };
}
```

---

### 7. Post-Processing (`postprocessing/BloomPass.js`)

```javascript
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export function createBloomComposer(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.6,   // strength
    0.4,   // radius
    0.85   // threshold
  );
  composer.addPass(bloomPass);
  
  // Only bloom the seal (via layers)
  // Seal mesh: mesh.layers.enable(1)
  // BloomPass: bloomPass.layers.enable(1)
  
  return composer;
}
```

---

### 8. Performance System (`performance/`)

#### MobileLOD (`performance/MobileLOD.js`)
```javascript
export class MobileLOD {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.tier = this.detectTier();
    this.applySettings();
  }
  
  detectTier() {
    // Heuristic: deviceMemory, GPU benchmark, user agent
    const mem = navigator.deviceMemory || 4;
    const isMobile = /Mobi|Android/i.test(navigator.userAgent);
    const isLowEnd = mem < 4 || /iPhone.*OS 1[0-4]/.test(navigator.userAgent);
    
    if (isMobile && isLowEnd) return 'low';
    if (isMobile) return 'medium';
    return 'high';
  }
  
  applySettings() {
    const settings = {
      low: {
        shadowMapSize: 512,
        pixelRatio: 1,
        enableBloom: false,
        enableContactShadows: false,
        geometryDetail: 'simple',
        sealMorphFrames: 2,
      },
      medium: {
        shadowMapSize: 768,
        pixelRatio: Math.min(window.devicePixelRatio, 1.5),
        enableBloom: true,
        enableContactShadows: true,
        geometryDetail: 'standard',
        sealMorphFrames: 3,
      },
      high: {
        shadowMapSize: 1024,
        pixelRatio: Math.min(window.devicePixelRatio, 2),
        enableBloom: true,
        enableContactShadows: true,
        geometryDetail: 'full',
        sealMorphFrames: 4,
      },
    };
    
    this.config = settings[this.tier];
    return this.config;
  }
}
```

#### ShadowCache (`performance/ShadowCache.js`)
```javascript
export class ShadowCache {
  constructor(renderer, light) {
    this.renderer = renderer;
    this.light = light;
    this.needsUpdate = true;
    this.frameCount = 0;
  }
  
  // Only re-render shadow map when light or objects move
  update() {
    if (this.needsUpdate) {
      this.light.shadow.needsUpdate = true;
      this.needsUpdate = false;
      this.frameCount = 0;
    } else {
      this.frameCount++;
      // Force update every 60 frames to catch drift
      if (this.frameCount > 60) this.needsUpdate = true;
    }
  }
  
  markDirty() { this.needsUpdate = true; }
}
```

---

### 9. Static Fallback (`fallback/StaticFallback.js`)

For `prefers-reduced-motion` or WebGL failure:
```javascript
export function renderStaticFallback(canvas, options = {}) {
  const ctx = canvas.getContext('2d');
  const { width, height, envelopeColor, sealColor } = options;
  
  // Render single high-quality frame using 2D canvas
  // Draw envelope with gradients, shadows, seal
  // Match Three.js camera perspective
  
  // 1. Background gradient
  const bgGrad = ctx.createRadialGradient(
    width/2, height*0.4, 0,
    width/2, height*0.4, Math.max(width, height)
  );
  bgGrad.addColorStop(0, '#fdf8f3');
  bgGrad.addColorStop(1, '#f5efe7');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);
  
  // 2. Ground shadow (ellipse)
  ctx.save();
  ctx.translate(width/2, height*0.65);
  ctx.scale(1, 0.15);
  ctx.beginPath();
  ctx.arc(0, 0, width*0.35, 0, Math.PI*2);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fill();
  ctx.restore();
  
  // 3. Envelope body (rounded rect with gradient)
  // ... draw envelope with paper texture simulation
  
  // 4. Flap (closed)
  // ... draw flap with fold shadow
  
  // 5. Wax seal (with embossed "E&J")
  // ... draw seal with gradient + text
  
  return canvas;
}
```

---

## Blender Asset Pipeline (Recommended)

### 1. Envelope Model (`envelope.blend`)
- **Collections**: `Back`, `Pocket`, `Flap`, `Seams`, `Card`
- **UVs**: Unwrapped for paper texture (minimize seams on visible areas)
- **Vertex Colors**: Red channel = fold mask (for shader fold highlighting)
- **Modifiers**: Subdivision Surface (level 1) for curved folds
- **Export**: glTF 2.0 (`.glb`) with:
  - Mesh groups preserved
  - UVs, normals, tangents
  - Vertex colors
  - No animations (handled in Three.js)

### 2. Wax Seal (`wax_seal.blend`)
- **Base**: Cylinder with "E&J" emboss (displacement or boolean)
- **Fracture**: Cell Fracture addon → 3-4 pieces
- **Morph Targets** (Shape Keys):
  - `Basis` (intact)
  - `Crack_1` (hairline fracture)
  - `Crack_2` (visible separation)
  - `Broken` (pieces separated)
- **Export**: glTF with morph targets enabled

### 3. HDRI
- Use Poly Haven or HDRI Haven "studio" HDRIs
- Resize to 1024x512 or 2048x1024
- Convert to `.hdr` (RGBE) or `.exr`
- Target: < 300 KB

---

## Integration Points

### Modified Files
| File | Changes |
|------|---------|
| `src/sections/intro.js` | Refactor to use new modular structure |
| `src/main.js` | No changes (same interface) |
| `package.json` | Add `three/examples/jsm` imports (already available) |
| `vite.config.js` | Ensure glTF/HDRI loading (asset handling) |

### New Assets
```
public/
├── models/
│   ├── envelope.glb        # ~50-100 KB
│   └── wax-seal.glb        # ~20-40 KB (with morphs)
├── hdri/
│   └── studio_small.hdr    # ~200 KB
└── textures/
    └── paper-ao.jpg        # ~30 KB (baked AO)
```

### Loading Strategy
```javascript
// In intro.js init()
const [envelopeModel, sealModel, hdriTexture, aoTexture] = await Promise.all([
  loadGLTF('/models/envelope.glb'),
  loadGLTF('/models/wax-seal.glb'),
  loadHDRI('/hdri/studio_small.hdr'),
  loadTexture('/textures/paper-ao.jpg'),
]);
```

---

## Testing Checklist

### Visual Quality
- [ ] Paper fibers visible at grazing angles (sheen)
- [ ] Subsurface glow on envelope edges (transmission)
- [ ] Wax seal reflects HDRI (clearcoat)
- [ ] Contact shadows under envelope + seal
- [ ] Bloom on seal highlights
- [ ] Fold lines catch light (real geometry, not painted)

### Animation
- [ ] Seal fracture looks organic (morph targets)
- [ ] Flap opens with anticipation + overshoot + settle
- [ ] Flap bends slightly during swing
- [ ] Card rises with friction curve + micro-wobble
- [ ] Idle float + breathing + mouse parallax smooth

### Performance
- [ ] Desktop (RTX 3060): 60 fps steady
- [ ] Mobile (iPhone 13): 60 fps steady
- [ ] Mobile (low-end Android): 30+ fps (LOD kicks in)
- [ ] Bundle size: < 500 KB gzipped (incl. Three.js)
- [ ] Load time: < 2s on 4G

### Accessibility
- [ ] `prefers-reduced-motion`: shows static fallback
- [ ] No WebGL: shows static fallback
- [ ] Focus management: button → hero title
- [ ] ARIA labels intact
- [ ] Keyboard: Enter/Space opens

### Cross-Browser
- [ ] Chrome 120+
- [ ] Firefox 115+
- [ ] Safari 16+ (iOS/macOS)
- [ ] Edge 120+

---

## Implementation Order

### Phase 1: Foundation (Week 1)
1. Set up modular folder structure
2. Create `PaperMaterial` with sheen/transmission
3. Create `FiberNormalMap` generator
4. Build `EnvelopeGeometry` (procedural or Blender export)
5. Integrate HDRI lighting + contact shadows
6. Basic open timeline (seal → flap → card)

### Phase 2: Seal & Polish (Week 1-2)
1. Model wax seal in Blender with morph targets
2. Implement `WaxSealGeometry` + `WaxSealMaterial`
3. Add bloom pass for seal
4. Refine animation eases (CustomEase)
5. Add flap secondary motion (bend)
6. Add card wobble

### Phase 3: Performance & Fallback (Week 2)
1. Implement `MobileLOD` detection + settings
2. Add `ShadowCache`
3. Create `StaticFallback` renderer
4. Bundle size optimization
5. Cross-device testing

### Phase 4: Integration & QA (Week 2-3)
1. Replace current `intro.js` with enhanced version
2. Full accessibility audit
3. Performance profiling on target devices
4. Visual regression vs reference
5. Documentation

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Three.js r187 API changes | Pin version; use stable APIs only |
| Mobile GPU memory | LOD system; dispose geometries; texture compression |
| Morph target performance | Limit to 4 frames; GPU morph (vertex shader) |
| HDRI load failure | Fallback to procedural lights |
| Blender export issues | Test glTF in https://gltf-viewer.donmccurdy.com/ |
| Bundle size creep | Code-split intro; dynamic import Three.js |

---

## Success Criteria

1. **Visual**: Indistinguishable from reference site quality at first glance
2. **Performance**: 60 fps on 3-year-old phones; < 2s load
3. **Maintainability**: Modular, typed (JSDoc), documented
4. **Accessibility**: Full reduced-motion + no-JS support
5. **Customization**: Names/date/colors changeable via JS variables only

---

## Appendix: Reference Site Analysis Notes

From https://aakarshan-and-roohi.netlify.app (visual reference):
- Envelope has visible paper thickness on all edges
- Flap has curved tip (not sharp triangle)
- Fold lines are geometric depressions, not dark lines
- Wax seal has organic irregularity + clearcoat highlights
- Opening: seal cracks → flap swings with weight → card rises
- Lighting: soft studio HDRI, contact shadows, subtle rim light
- No visible aliasing (good AA + pixel ratio clamping)
- Smooth 60fps on mobile (likely optimized Three.js or video)

**Key takeaway**: The reference achieves realism through **geometry + PBR materials + HDRI lighting**, not post-processing tricks. Our enhanced Three.js approach targets the same pipeline.