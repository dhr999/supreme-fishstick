/**
 * Wax Seal Geometry
 * Cylindrical seal with morph targets for organic fracture animation
 * Can also be loaded from GLTF (Blender workflow)
 */

import * as THREE from 'three';

export const SEAL_RADIUS = 0.17;
export const SEAL_THICKNESS = 0.06;

/**
 * Create procedural wax seal geometry (fallback if no GLTF)
 * Single cylinder with morph targets for fracture
 * @param {Object} options
 * @returns {THREE.Mesh}
 */
export function createWaxSealGeometry(options = {}) {
  const {
    radius = SEAL_RADIUS,
    thickness = SEAL_THICKNESS,
    radialSegments = 32,
    morphTargets = true,
  } = options;

  // Base cylinder geometry
  const baseGeo = new THREE.CylinderGeometry(radius, radius, thickness, radialSegments, 1, false);
  baseGeo.rotateX(Math.PI / 2);  // Lay flat
  baseGeo.name = 'WaxSeal';

  if (!morphTargets) {
    return baseGeo;
  }

  // Create morph targets for organic fracture
  // Target 0: Basis (intact) - already in baseGeo
  // Target 1: Hairline crack
  // Target 2: Visible separation
  // Target 3: Fully broken (pieces separated)

  const positionAttr = baseGeo.getAttribute('position');
  const vertexCount = positionAttr.count;
  
  // Morph target 1: Hairline crack (subtle vertical displacement at center)
  const morph1 = new Float32Array(vertexCount * 3);
  // Morph target 2: Visible crack (wider displacement)
  const morph2 = new Float32Array(vertexCount * 3);
  // Morph target 3: Broken pieces (large separation)
  const morph3 = new Float32Array(vertexCount * 3);

  const positions = positionAttr.array;

  for (let i = 0; i < vertexCount; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const z = positions[i * 3 + 2];
    
    // Distance from center (crack line)
    const distFromCenter = Math.abs(x);
    const normalizedDist = Math.min(distFromCenter / radius, 1);
    
    // Crack factor: strongest at center, falls off
    const crackFactor = 1 - normalizedDist * normalizedDist;
    
    // Only affect top surface (positive Z)
    const zFactor = Math.max(0, z / (thickness / 2));
    
    // Morph 1: Hairline - subtle upward bulge at crack
    const bulge1 = crackFactor * zFactor * 0.002;
    morph1[i * 3] = x;
    morph1[i * 3 + 1] = y;
    morph1[i * 3 + 2] = z + bulge1;
    
    // Morph 2: Visible crack - separation starts
    const sep2 = crackFactor * zFactor * 0.008;
    const tilt2 = crackFactor * 0.05;  // Slight rotation
    morph2[i * 3] = x + (x > 0 ? sep2 : -sep2);
    morph2[i * 3 + 1] = y;
    morph2[i * 3 + 2] = z + bulge1 * 2;
    
    // Morph 3: Broken - pieces fall apart
    const sep3 = crackFactor * 0.04;
    const fall3 = crackFactor * 0.03;
    const rotate3 = crackFactor * 0.3;
    morph3[i * 3] = x + (x > 0 ? sep3 : -sep3);
    morph3[i * 3 + 1] = y - fall3;
    morph3[i * 3 + 2] = z + fall3;
  }

  baseGeo.morphAttributes.position = [
    new THREE.BufferAttribute(morph1, 3),
    new THREE.BufferAttribute(morph2, 3),
    new THREE.BufferAttribute(morph3, 3),
  ];

  return baseGeo;
}

/**
 * Create wax seal from GLTF (Blender workflow with proper fracture)
 * @param {THREE.Group} gltfScene - Loaded glTF scene
 * @returns {THREE.Mesh | THREE.Group} Seal mesh or group with pieces
 */
export function createWaxSealFromGLTF(gltfScene) {
  // Expected: single mesh "Seal" with morph targets, or multiple pieces "Seal_Piece_1", etc.
  const seal = gltfScene.getObjectByName('Seal');
  const pieces = [];

  if (seal && seal.isMesh) {
    // Single mesh with morph targets
    seal.castShadow = true;
    seal.receiveShadow = true;
    seal.name = 'WaxSeal';
    return seal;
  }

  // Multiple pieces (pre-fractured)
  for (let i = 1; i <= 4; i++) {
    const piece = gltfScene.getObjectByName(`Seal_Piece_${i}`);
    if (piece && piece.isMesh) {
      piece.castShadow = true;
      piece.receiveShadow = true;
      pieces.push(piece);
    }
  }

  if (pieces.length > 0) {
    const group = new THREE.Group();
    group.name = 'WaxSealGroup';
    pieces.forEach(p => group.add(p));
    group.userData.pieces = pieces;
    return group;
  }

  // Fallback to procedural
  console.warn('[WaxSeal] No seal found in GLTF, using procedural');
  const geo = createWaxSealGeometry();
  const mesh = new THREE.Mesh(geo);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Create simple seal geometry for low-end
 */
export function createWaxSealGeometrySimple() {
  return new THREE.CylinderGeometry(SEAL_RADIUS, SEAL_RADIUS, SEAL_THICKNESS, 16, 1, false);
}