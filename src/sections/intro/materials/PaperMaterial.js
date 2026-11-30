/**
 * Physical Paper Material
 * Uses MeshPhysicalMaterial with sheen, transmission, clearcoat for realistic paper
 */

import * as THREE from 'three';
import { createFiberNormalMap, createPaperAlbedoTexture } from './FiberNormalMap.js';

const PAPER_COLOR = 0xf5efe7;
const PAPER_ROUGHNESS = 0.85;
const PAPER_METALNESS = 0.02;

/**
 * Create the main paper material with physical properties
 * @param {Object} maps - Texture maps
 * @param {THREE.Texture} maps.albedoMap - Paper color texture
 * @param {THREE.Texture} maps.normalMap - Fiber normal map
 * @param {THREE.Texture} maps.aoMap - Ambient occlusion map (optional)
 * @param {Object} options - Material options
 * @returns {THREE.MeshPhysicalMaterial}
 */
export function createPaperMaterial(maps = {}, options = {}) {
  const {
    albedoMap = maps.albedoMap || createPaperAlbedoTexture(),
    normalMap = maps.normalMap || createFiberNormalMap(),
    aoMap = maps.aoMap,
    color = new THREE.Color(PAPER_COLOR),
    roughness = PAPER_ROUGHNESS,
    metalness = PAPER_METALNESS,
    sheen = 0.35,
    sheenRoughness = 0.45,
    sheenColor = new THREE.Color(0xfdfbf7),
    clearcoat = 0.12,
    clearcoatRoughness = 0.35,
    transmission = 0.015,
    thickness = 0.08,
    ior = 1.52,
    specularIntensity = 0.25,
    side = THREE.DoubleSide,
  } = options;

  // Build material params, only include aoMap if provided
  const materialParams = {
    map: albedoMap,
    normalMap: normalMap,
    color,
    roughness,
    metalness,
    sheen,
    sheenRoughness,
    sheenColor,
    clearcoat,
    clearcoatRoughness,
    clearcoatNormalMap: normalMap,
    transmission,
    thickness,
    ior,
    specularIntensity,
    specularColor: new THREE.Color(0xffffff),
    side,
  };

  if (aoMap) {
    materialParams.aoMap = aoMap;
    materialParams.aoMapIntensity = 0.6;
  }

  const material = new THREE.MeshPhysicalMaterial(materialParams);

  // Store reference to textures for disposal
  material.userData.textures = {
    albedoMap,
    normalMap,
    aoMap,
  };

  return material;
}

/**
 * Create a simplified paper material for low-end devices
 */
export function createPaperMaterialSimple(maps = {}, options = {}) {
  const {
    albedoMap = maps.albedoMap || createPaperAlbedoTexture(512),
    normalMap = maps.normalMap,
    color = new THREE.Color(PAPER_COLOR),
    roughness = 0.9,
    metalness = 0,
    side = THREE.DoubleSide,
  } = options;

  return new THREE.MeshStandardMaterial({
    map: albedoMap,
    normalMap: normalMap,
    color,
    roughness,
    metalness,
    side,
  });
}

/**
 * Create flap material (same as paper but can have different params)
 */
export function createFlapMaterial(maps = {}, options = {}) {
  return createPaperMaterial(maps, {
    ...options,
    // Flap can be slightly thinner/translucent
    thickness: options.thickness ?? 0.06,
    transmission: options.transmission ?? 0.02,
  });
}

/**
 * Create seam material (darker, no sheen)
 */
export function createSeamMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0x3e2e26,
    roughness: 1,
    metalness: 0,
  });
}