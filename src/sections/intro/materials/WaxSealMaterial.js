/**
 * Wax Seal Material
 * Physical wax with clearcoat, subsurface scattering, and embossed detail
 */

import * as THREE from 'three';

const SEAL_COLOR = 0xa3203e; // Primary 700

/**
 * Create wax seal bump map (embossed "E&J")
 * @returns {THREE.CanvasTexture}
 */
export function createSealBumpTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Black base (recessed)
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  // White raised areas (embossed)
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${size * 0.55}px "Great Vibes", "Dancing Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E&J', size / 2, size * 0.52);

  // Add subtle ring detail
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = size * 0.02;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.4, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Create wax seal material with physical properties
 * @param {Object} options - Material options
 * @returns {THREE.MeshPhysicalMaterial}
 */
export function createWaxSealMaterial(options = {}) {
  const {
    bumpMap = createSealBumpTexture(),
    bumpScale = 0.012,
    color = new THREE.Color(SEAL_COLOR),
    roughness = 0.2,
    metalness = 0.08,
    clearcoat = 1.0,
    clearcoatRoughness = 0.1,
    transmission = 0.15,
    thickness = 0.06,
    ior = 1.5,
    emissive = new THREE.Color(0x3d0d18),
    emissiveIntensity = 0.05,
  } = options;

  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    bumpMap,
    bumpScale,
    clearcoat,
    clearcoatRoughness,
    transmission,
    thickness,
    ior,
    emissive,
    emissiveIntensity,
    // Wax has subtle sheen too
    sheen: 0.1,
    sheenRoughness: 0.3,
    sheenColor: new THREE.Color(0xffddcc),
  });

  material.userData.textures = { bumpMap };
  return material;
}

/**
 * Create simplified wax seal material for low-end
 */
export function createWaxSealMaterialSimple(options = {}) {
  const {
    bumpMap = createSealBumpTexture(128),
    bumpScale = 0.01,
    color = new THREE.Color(SEAL_COLOR),
    roughness = 0.3,
    metalness = 0.1,
  } = options;

  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    bumpMap,
    bumpScale,
  });
}