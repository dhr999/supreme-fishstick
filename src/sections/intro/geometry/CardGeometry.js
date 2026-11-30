/**
 * Invitation Card Geometry
 * Card with rounded corners and slight thickness
 */

import * as THREE from 'three';

export const CARD_W = 2.6 * 0.82;
export const CARD_H = 1.8 * 0.82;
export const CARD_D = 0.05;

/**
 * Create card geometry with rounded corners
 * @param {Object} options
 * @returns {THREE.BoxGeometry | THREE.ExtrudeGeometry}
 */
export function createCardGeometry(options = {}) {
  const {
    width = CARD_W,
    height = CARD_H,
    depth = CARD_D,
    radius = 0.04,  // Rounded corner radius
  } = options;

  // Use ExtrudeGeometry for rounded corners
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  // Rounded rectangle
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth,
    bevelEnabled: false,
  });
  
  geometry.translate(0, 0, -depth / 2);  // Center on Z
  geometry.name = 'Card';

  return geometry;
}

/**
 * Create simple card (BoxGeometry) for low-end
 */
export function createCardGeometrySimple(options = {}) {
  const { width = CARD_W, height = CARD_H, depth = CARD_D } = options;
  const geometry = new THREE.BoxGeometry(width, height, depth);
  geometry.name = 'CardSimple';
  return geometry;
}