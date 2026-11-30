/**
 * Invitation Card Material
 * Slightly different from envelope - smoother, with printed content
 */

import * as THREE from 'three';

/**
 * Create card texture with invitation text
 */
export function createCardTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base card color (slightly whiter than envelope)
  ctx.fillStyle = '#fafaf9';
  ctx.fillRect(0, 0, size, size);

  // Card border
  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  // Title - script font
  ctx.fillStyle = '#d63a5e';
  ctx.font = `bold ${size * 0.18}px "Great Vibes", "Dancing Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("You're invited", size / 2, size * 0.38);

  // Names
  ctx.fillStyle = '#1c1917';
  ctx.font = `${size * 0.042}px "DM Sans", sans-serif`;
  ctx.fillText('Emma & James', size / 2, size * 0.62);

  // Date
  ctx.font = `${size * 0.03}px "DM Sans", sans-serif`;
  ctx.fillText('October 12, 2024', size / 2, size * 0.70);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Create card material
 */
export function createCardMaterial(options = {}) {
  const {
    map = createCardTexture(),
    color = new THREE.Color(0xffffff),
    roughness = 0.7,
    metalness = 0.02,
  } = options;

  const material = new THREE.MeshStandardMaterial({
    map,
    color,
    roughness,
    metalness,
  });

  material.userData.textures = { map };
  return material;
}

/**
 * Simple card material for low-end
 */
export function createCardMaterialSimple(options = {}) {
  return new THREE.MeshStandardMaterial({
    color: 0xfafaf9,
    roughness: 0.8,
    metalness: 0,
  });
}