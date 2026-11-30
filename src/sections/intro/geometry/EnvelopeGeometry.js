/**
 * Envelope Geometry
 * Constructs a realistic 3D envelope with thickness, curved folds, and proper flap hinge
 */

import * as THREE from 'three';

// Envelope dimensions (matching original)
export const ENVELOPE_W = 2.6;
export const ENVELOPE_H = 1.8;
export const ENVELOPE_D = 0.18;  // Total depth (front to back)
export const FLAP_H = 1.05;
export const PAPER_THICKNESS = 0.012;  // ~0.12mm at scene scale

/**
 * Create the main envelope geometry group
 * @param {Object} options - Geometry options
 * @returns {THREE.Group} Envelope group with back, pocket, flap, seams
 */
export function createEnvelopeGeometry(options = {}) {
  const {
    width = ENVELOPE_W,
    height = ENVELOPE_H,
    depth = ENVELOPE_D,
    flapHeight = FLAP_H,
    thickness = PAPER_THICKNESS,
    flapCurveRadius = 0.15,  // Rounded flap tip
  } = options;

  const group = new THREE.Group();
  group.name = 'Envelope';

  // ============================================================
  // BACK PANEL (extruded rectangle with thickness)
  // ============================================================
  const backShape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  
  backShape.moveTo(-hw, -hh);
  backShape.lineTo(hw, -hh);
  backShape.lineTo(hw, hh);
  backShape.lineTo(-hw, hh);
  backShape.closePath();

  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: thickness,
    bevelEnabled: false,
  });
  backGeo.translate(0, 0, depth / 2 + thickness / 2);
  backGeo.name = 'BackPanel';

  // ============================================================
  // FRONT POCKET (slightly inset, same thickness)
  // ============================================================
  const pocketInset = 0.03;
  const pocketShape = new THREE.Shape();
  const pw = hw - pocketInset;
  const ph = hh - pocketInset;
  
  pocketShape.moveTo(-pw, -ph);
  pocketShape.lineTo(pw, -ph);
  pocketShape.lineTo(pw, ph);
  pocketShape.lineTo(-pw, ph);
  pocketShape.closePath();

  const pocketGeo = new THREE.ExtrudeGeometry(pocketShape, {
    depth: thickness,
    bevelEnabled: false,
  });
  pocketGeo.translate(0, 0, depth / 2 + thickness + 0.005);  // Slightly in front
  pocketGeo.name = 'PocketPanel';

  // ============================================================
  // FLAP (curved triangle with thickness, hinged at top)
  // ============================================================
  const flapGeo = createFlapGeometry(width * 0.96, flapHeight, thickness, flapCurveRadius);
  flapGeo.name = 'Flap';
  
  // Flap group - origin at hinge (top edge center)
  const flapGroup = new THREE.Group();
  flapGroup.name = 'FlapGroup';
  flapGroup.position.set(0, hh, depth / 2 + thickness + 0.01);
  
  // The flap mesh sits below the hinge point
  const flapMesh = new THREE.Mesh(flapGeo); // Material assigned later
  flapMesh.position.y = -flapHeight / 2;
  flapMesh.castShadow = true;
  flapMesh.receiveShadow = true;
  flapGroup.add(flapMesh);

  // ============================================================
  // SEAMS (actual folded geometry with thickness)
  // ============================================================
  const seamGroup = new THREE.Group();
  seamGroup.name = 'Seams';
  seamGroup.position.z = depth / 2 + thickness + 0.015;

  // Left diagonal seam
  const seamLGeo = createSeamGeometry(hw, hh, thickness);
  const seamL = new THREE.Mesh(seamLGeo);
  seamL.position.set(-hw / 2, hh / 2, 0);
  seamL.rotation.z = -Math.atan(hh / hw);
  seamL.castShadow = true;
  seamGroup.add(seamL);

  // Right diagonal seam
  const seamRGeo = seamLGeo.clone();
  const seamR = new THREE.Mesh(seamRGeo);
  seamR.position.set(hw / 2, hh / 2, 0);
  seamR.rotation.z = Math.atan(hh / hw);
  seamR.castShadow = true;
  seamGroup.add(seamR);

  // Bottom seam
  const seamBGeo = new THREE.BoxGeometry(width * 0.9, thickness, thickness);
  const seamB = new THREE.Mesh(seamBGeo);
  seamB.position.set(0, -hh / 2, 0);
  seamB.castShadow = true;
  seamGroup.add(seamB);

  // ============================================================
  // ASSEMBLE
  // ============================================================
  group.add(seamGroup);
  group.add(flapGroup);

  // Store references for animation
  group.userData = {
    backGeo,
    pocketGeo,
    flapGeo,
    flapGroup,
    flapMesh,
    seamGroup,
    seamLGeo,
    seamRGeo,
    seamBGeo,
    dimensions: { width, height, depth, flapHeight, thickness },
  };

  return group;
}

/**
 * Create flap geometry with curved tip and thickness
 */
function createFlapGeometry(width, height, thickness, curveRadius) {
  // Create shape for the flap (triangle with curved tip)
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height;
  const r = Math.min(curveRadius, hw * 0.8);

  // Start from bottom-left
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);  // Bottom edge (hinge)
  shape.lineTo(hw, -hh + r);  // Right side up
  
  // Curved tip (quadratic bezier)
  shape.quadraticCurveTo(hw, -hh, hw - r, -hh);
  
  // Top flat (if wide enough) or continue curve
  if (hw > r * 2) {
    shape.lineTo(-hw + r, -hh);
    shape.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  } else {
    shape.quadraticCurveTo(0, -hh - r * 0.5, -hw + r, -hh);
    shape.quadraticCurveTo(-hw, -hh, -hw, -hh + r);
  }
  
  shape.lineTo(-hw, 0);  // Left side down
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
}

/**
 * Create seam geometry (thin folded triangle)
 */
function createSeamGeometry(hw, hh, thickness) {
  const length = Math.sqrt(hw * hw + hh * hh);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(length, 0);
  shape.lineTo(length, thickness);
  shape.lineTo(0, thickness);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
}

/**
 * Create envelope from loaded GLTF (for Blender workflow)
 * @param {THREE.Group} gltfScene - Loaded glTF scene
 * @returns {THREE.Group} Configured envelope group
 */
export function createEnvelopeFromGLTF(gltfScene) {
  const group = new THREE.Group();
  group.name = 'Envelope';

  // Expected mesh names from Blender: Back, Pocket, Flap, Seam_L, Seam_R, Seam_B
  const back = gltfScene.getObjectByName('Back');
  const pocket = gltfScene.getObjectByName('Pocket');
  const flap = gltfScene.getObjectByName('Flap');
  const seamL = gltfScene.getObjectByName('Seam_L');
  const seamR = gltfScene.getObjectByName('Seam_R');
  const seamB = gltfScene.getObjectByName('Seam_B');

  if (back) {
    back.castShadow = true;
    back.receiveShadow = true;
    group.add(back);
  }
  if (pocket) {
    pocket.castShadow = true;
    pocket.receiveShadow = true;
    group.add(pocket);
  }

  // Flap needs hinge at top edge
  if (flap) {
    const flapGroup = new THREE.Group();
    flapGroup.name = 'FlapGroup';
    
    // Position flap so its hinge is at origin
    const bbox = new THREE.Box3().setFromObject(flap);
    const hingeY = bbox.max.y;  // Top of flap
    flap.position.y = -hingeY;  // Move hinge to origin
    
    flap.castShadow = true;
    flap.receiveShadow = true;
    flap.material.side = THREE.DoubleSide;
    flapGroup.add(flap);
    
    // Position flap group at envelope top
    flapGroup.position.y = ENVELOPE_H / 2;
    flapGroup.position.z = ENVELOPE_D / 2 + PAPER_THICKNESS + 0.01;
    
    group.add(flapGroup);
    group.userData.flapGroup = flapGroup;
    group.userData.flapMesh = flap;
  }

  // Seams
  const seamGroup = new THREE.Group();
  seamGroup.name = 'Seams';
  [seamL, seamR, seamB].forEach((seam, i) => {
    if (seam) {
      seam.castShadow = true;
      seamGroup.add(seam);
    }
  });
  if (seamGroup.children.length) {
    seamGroup.position.z = ENVELOPE_D / 2 + PAPER_THICKNESS + 0.015;
    group.add(seamGroup);
    group.userData.seamGroup = seamGroup;
  }

  group.userData.dimensions = {
    width: ENVELOPE_W,
    height: ENVELOPE_H,
    depth: ENVELOPE_D,
    flapHeight: FLAP_H,
    thickness: PAPER_THICKNESS,
  };

  return group;
}