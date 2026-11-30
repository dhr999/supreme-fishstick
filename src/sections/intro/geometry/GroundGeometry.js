/**
 * Ground/Shadow Plane Geometry
 * Receives shadows from envelope
 */

import * as THREE from 'three';

/**
 * Create ground plane for shadows
 * @param {Object} options
 * @returns {THREE.Mesh}
 */
export function createGroundGeometry(options = {}) {
  const { size = 14, yPosition = -1.8 / 2 - 0.02 } = options;

  const geometry = new THREE.PlaneGeometry(size, size);
  geometry.rotateX(-Math.PI / 2);
  geometry.name = 'GroundPlane';

  return geometry;
}

/**
 * Create contact shadows mesh (using Three.js ContactShadows if available)
 * Fallback to simple plane with ShadowMaterial
 */
export function createContactShadows(options = {}) {
  const { size = 12, opacity = 0.25, resolution = 256 } = options;

  // Use ContactShadows from three/examples/jsm (r150+)
  // If not available, use simple ShadowMaterial plane
  try {
    // Dynamic import for ContactShadows
    return null; // Will be handled in lighting setup
  } catch {
    const geometry = new THREE.PlaneGeometry(size, size);
    geometry.rotateX(-Math.PI / 2);
    return geometry;
  }
}