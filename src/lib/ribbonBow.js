/* ==========================================================================
   Ribbon Bow - White Satin Ribbon Bow for Envelope
   Builds a bow from: ribbon band (wrap), two loops, a knot, two tails.
   Uses TubeGeometry along curves for a realistic tied-bow look.
   ========================================================================== */

import * as THREE from 'three';

/* -----------------------------------------------------------------------
   Brand / Design Constants
   ----------------------------------------------------------------------- */
const RIBBON_WIDTH = 0.08;      // width of the ribbon strip
const RIBBON_THICKNESS = 0.012; // thickness (depth) of the ribbon
const RIBBON_COLOR = 0xffffff;  // pure white satin

// Bow proportions relative to envelope flap area
const BOW_SCALE = 1.0; // master scale for the whole bow assembly

// Loop dimensions
const LOOP_RADIUS = 0.38 * BOW_SCALE;
const LOOP_HEIGHT = 0.28 * BOW_SCALE;

// Knot dimensions
const KNOT_RADIUS = 0.14 * BOW_SCALE;

// Tail dimensions
const TAIL_LENGTH = 0.65 * BOW_SCALE;
const TAIL_CURL = 0.12; // slight curl at ends

// Band dimensions (wraps around envelope)
const BAND_HORIZONTAL_WIDTH = 2.6 * 0.94; // matches pocket width
const BAND_VERTICAL_HEIGHT = 1.8 * 0.94;  // matches pocket height
const BAND_OFFSET_Z = 0.035; // sits slightly above pocket surface

/* -----------------------------------------------------------------------
   Satin Material (MeshPhysicalMaterial with clearcoat sheen)
   ----------------------------------------------------------------------- */
function createSatinMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: RIBBON_COLOR,
    roughness: 0.15,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    sheen: 0.6,
    sheenRoughness: 0.25,
    sheenColor: 0xffffff,
    side: THREE.DoubleSide,
    transparent: false,
  });
}

/* -----------------------------------------------------------------------
   Curve Builders for Ribbon Segments
   Each returns a THREE.CurvePath that TubeGeometry can follow.
   ----------------------------------------------------------------------- */

// Horizontal band across the envelope (centered, wraps around)
function createHorizontalBandCurve() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-BAND_HORIZONTAL_WIDTH / 2 - 0.02, 0, BAND_OFFSET_Z),
    new THREE.Vector3(-BAND_HORIZONTAL_WIDTH / 2, 0, BAND_OFFSET_Z),
    new THREE.Vector3(0, 0, BAND_OFFSET_Z),
    new THREE.Vector3(BAND_HORIZONTAL_WIDTH / 2, 0, BAND_OFFSET_Z),
    new THREE.Vector3(BAND_HORIZONTAL_WIDTH / 2 + 0.02, 0, BAND_OFFSET_Z),
  ]);
  curve.closed = false;
  return curve;
}

// Vertical band down the center (passes behind the knot)
function createVerticalBandCurve() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, BAND_VERTICAL_HEIGHT / 2 + 0.02, BAND_OFFSET_Z),
    new THREE.Vector3(0, BAND_VERTICAL_HEIGHT / 2, BAND_OFFSET_Z),
    new THREE.Vector3(0, KNOT_RADIUS * 1.5, BAND_OFFSET_Z),
    new THREE.Vector3(0, -KNOT_RADIUS * 1.5, BAND_OFFSET_Z),
    new THREE.Vector3(0, -BAND_VERTICAL_HEIGHT / 2, BAND_OFFSET_Z),
    new THREE.Vector3(0, -BAND_VERTICAL_HEIGHT / 2 - 0.02, BAND_OFFSET_Z),
  ]);
  curve.closed = false;
  return curve;
}

// Left loop (arches up and left from knot)
function createLeftLoopCurve() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-KNOT_RADIUS * 0.8, 0, BAND_OFFSET_Z), // starts at knot left
    new THREE.Vector3(-LOOP_RADIUS * 0.6, LOOP_HEIGHT * 0.3, BAND_OFFSET_Z + 0.02),
    new THREE.Vector3(-LOOP_RADIUS, LOOP_HEIGHT * 0.7, BAND_OFFSET_Z + 0.05),
    new THREE.Vector3(-LOOP_RADIUS * 0.8, LOOP_HEIGHT, BAND_OFFSET_Z + 0.08),
    new THREE.Vector3(-LOOP_RADIUS * 0.3, LOOP_HEIGHT * 0.9, BAND_OFFSET_Z + 0.06),
    new THREE.Vector3(0, LOOP_HEIGHT * 0.5, BAND_OFFSET_Z + 0.03), // crosses toward knot center
  ]);
  curve.closed = false;
  return curve;
}

// Right loop (arches up and right from knot)
function createRightLoopCurve() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(KNOT_RADIUS * 0.8, 0, BAND_OFFSET_Z), // starts at knot right
    new THREE.Vector3(LOOP_RADIUS * 0.6, LOOP_HEIGHT * 0.3, BAND_OFFSET_Z + 0.02),
    new THREE.Vector3(LOOP_RADIUS, LOOP_HEIGHT * 0.7, BAND_OFFSET_Z + 0.05),
    new THREE.Vector3(LOOP_RADIUS * 0.8, LOOP_HEIGHT, BAND_OFFSET_Z + 0.08),
    new THREE.Vector3(LOOP_RADIUS * 0.3, LOOP_HEIGHT * 0.9, BAND_OFFSET_Z + 0.06),
    new THREE.Vector3(0, LOOP_HEIGHT * 0.5, BAND_OFFSET_Z + 0.03), // crosses toward knot center
  ]);
  curve.closed = false;
  return curve;
}

// Knot - a small bunched center piece (torus-like but flattened)
function createKnotGeometry() {
  // Use a squashed torus for the knot center
  return new THREE.TorusGeometry(KNOT_RADIUS, KNOT_RADIUS * 0.45, 12, 24, Math.PI * 2);
}

// Left tail - hangs down from left side of knot, curls slightly
function createLeftTailCurve() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-KNOT_RADIUS * 1.1, -KNOT_RADIUS * 0.5, BAND_OFFSET_Z),
    new THREE.Vector3(-KNOT_RADIUS * 1.3, -TAIL_LENGTH * 0.3, BAND_OFFSET_Z),
    new THREE.Vector3(-KNOT_RADIUS * 1.5, -TAIL_LENGTH * 0.6, BAND_OFFSET_Z - 0.02),
    new THREE.Vector3(-KNOT_RADIUS * 1.4, -TAIL_LENGTH, BAND_OFFSET_Z - 0.04),
  ]);
  curve.closed = false;
  return curve;
}

// Right tail - hangs down from right side of knot, curls slightly opposite
function createRightTailCurve() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(KNOT_RADIUS * 1.1, -KNOT_RADIUS * 0.5, BAND_OFFSET_Z),
    new THREE.Vector3(KNOT_RADIUS * 1.3, -TAIL_LENGTH * 0.3, BAND_OFFSET_Z),
    new THREE.Vector3(KNOT_RADIUS * 1.5, -TAIL_LENGTH * 0.6, BAND_OFFSET_Z + 0.02),
    new THREE.Vector3(KNOT_RADIUS * 1.4, -TAIL_LENGTH, BAND_OFFSET_Z + 0.04),
  ]);
  curve.closed = false;
  return curve;
}

/* -----------------------------------------------------------------------
   Create a ribbon mesh from a curve using TubeGeometry
   ----------------------------------------------------------------------- */
function createRibbonFromCurve(curve, material, tubularSegments = 64, radialSegments = 8) {
  const geometry = new THREE.TubeGeometry(
    curve,
    tubularSegments,
    RIBBON_WIDTH / 2, // radius = half width
    radialSegments,
    false // closed
  );

  // Rotate the tube so the flat side faces the camera (ribbon lies flat)
  geometry.rotateX(Math.PI / 2);

  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* -----------------------------------------------------------------------
   RibbonBow Class - manages the bow assembly and its animation states
   ----------------------------------------------------------------------- */
export class RibbonBow {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'RibbonBow';

    this.material = createSatinMaterial();

    // Components
    this.horizontalBand = null;
    this.verticalBand = null;
    this.leftLoop = null;
    this.rightLoop = null;
    this.knot = null;
    this.leftTail = null;
    this.rightTail = null;

    // Animation targets (for GSAP)
    this.loopScale = { left: 1, right: 1 };
    this.tailPosition = {
      left: { x: 0, y: 0, z: 0, rotZ: 0 },
      right: { x: 0, y: 0, z: 0, rotZ: 0 },
    };
    this.tailOpacity = { left: 1, right: 1 };
    this.knotScale = { value: 1 };

    this.build();
  }

  build() {
    // Horizontal band (wraps around envelope horizontally)
    this.horizontalBand = createRibbonFromCurve(
      createHorizontalBandCurve(),
      this.material,
      48
    );
    this.group.add(this.horizontalBand);

    // Vertical band (wraps around envelope vertically, behind knot)
    this.verticalBand = createRibbonFromCurve(
      createVerticalBandCurve(),
      this.material,
      48
    );
    this.group.add(this.verticalBand);

    // Left loop
    this.leftLoop = createRibbonFromCurve(
      createLeftLoopCurve(),
      this.material,
      48
    );
    this.group.add(this.leftLoop);

    // Right loop
    this.rightLoop = createRibbonFromCurve(
      createRightLoopCurve(),
      this.material,
      48
    );
    this.group.add(this.rightLoop);

    // Knot (center)
    const knotGeo = createKnotGeometry();
    this.knot = new THREE.Mesh(knotGeo, this.material);
    this.knot.position.set(0, 0, BAND_OFFSET_Z + 0.02);
    this.knot.rotation.x = Math.PI / 2; // lay flat
    this.knot.castShadow = true;
    this.knot.receiveShadow = true;
    this.group.add(this.knot);

    // Left tail
    this.leftTail = createRibbonFromCurve(
      createLeftTailCurve(),
      this.material,
      32
    );
    this.group.add(this.leftTail);

    // Right tail
    this.rightTail = createRibbonFromCurve(
      createRightTailCurve(),
      this.material,
      32
    );
    this.group.add(this.rightTail);

    // Position the whole bow at the center of the flap
    // The flap's local origin is at its top edge (hinge), flap center is at y = -FLAP_H/2
    // We'll let the parent (intro.js) position this group correctly on the flap
  }

  /* -----------------------------------------------------------------------
     Animation Helpers - called by GSAP timeline in intro.js
     ----------------------------------------------------------------------- */

  // Phase 1: Loops collapse into knot & vanish (~0.5s)
  collapseLoops() {
    // We'll animate the loop meshes' scale and opacity
    // Return an object GSAP can tween
    return {
      leftLoopScale: this.loopScale.left,
      rightLoopScale: this.loopScale.right,
      knotScale: this.knotScale.value,
      // Internal: we'll map these to actual mesh transforms in an onUpdate
      // Or we can directly tween mesh.scale - simpler:
    };
  }

  // Direct mesh access for GSAP
  getMeshes() {
    return {
      leftLoop: this.leftLoop,
      rightLoop: this.rightLoop,
      knot: this.knot,
      leftTail: this.leftTail,
      rightTail: this.rightTail,
      horizontalBand: this.horizontalBand,
      verticalBand: this.verticalBand,
    };
  }

  // Phase 2: Tails part - left UP, right DOWN with flutter (~0.9s)
  // Returns target positions for GSAP
  getTailPartTargets() {
    return {
      left: {
        x: -0.8,
        y: 0.6,
        z: 0.5,
        rotZ: -0.5, // slight rotation flutter
      },
      right: {
        x: 0.8,
        y: -0.8,
        z: 0.5,
        rotZ: 0.5,
      },
    };
  }

  // Phase 3: Tails fade/drift off (~0.4s)
  getTailFadeTargets() {
    return {
      left: { x: -1.2, y: 1.0, z: 0.8, rotZ: -1.0, opacity: 0 },
      right: { x: 1.2, y: -1.2, z: 0.8, rotZ: 1.0, opacity: 0 },
    };
  }

  // Phase 4: Bands fade out (after tails gone)
  getBandFadeTargets() {
    return { opacity: 0 };
  }

  /* -----------------------------------------------------------------------
     Cleanup
     ----------------------------------------------------------------------- */
  dispose() {
    if (this.material) {
      this.material.dispose();
    }
    // Geometries are disposed by the parent IntroSection via _resources
    this.group.clear();
  }
}

/* -----------------------------------------------------------------------
   Factory Function
   ----------------------------------------------------------------------- */
export function createRibbonBow() {
  return new RibbonBow();
}