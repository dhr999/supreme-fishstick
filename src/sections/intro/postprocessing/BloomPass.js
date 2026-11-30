/**
 * Bloom Post-Processing Pass
 * Selective bloom on wax seal highlights
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

/**
 * Create bloom composer
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {THREE.Camera} camera
 * @param {Object} options
 * @returns {EffectComposer}
 */
export function createBloomComposer(renderer, scene, camera, options = {}) {
  const {
    strength = 0.6,
    radius = 0.4,
    threshold = 0.85,
    resolutionScale = 1,
  } = options;

  const composer = new EffectComposer(renderer);
  
  // Main render pass
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  // Bloom pass (applied to full scene - selective bloom via material emissive)
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(
      window.innerWidth * resolutionScale,
      window.innerHeight * resolutionScale
    ),
    strength,
    radius,
    threshold
  );
  
  bloomPass.renderToScreen = true;
  
  composer.addPass(bloomPass);

  // Store reference for settings updates
  composer.bloomPass = bloomPass;

  return composer;
}

/**
 * Update bloom settings
 * @param {EffectComposer} composer
 * @param {Object} settings
 */
export function updateBloomSettings(composer, settings) {
  if (!composer || !composer.bloomPass) return;
  
  const { strength, radius, threshold } = settings;
  if (strength !== undefined) composer.bloomPass.strength = strength;
  if (radius !== undefined) composer.bloomPass.radius = radius;
  if (threshold !== undefined) composer.bloomPass.threshold = threshold;
}

/**
 * Resize bloom composer
 * @param {EffectComposer} composer
 * @param {number} width
 * @param {number} height
 * @param {number} pixelRatio
 */
export function resizeBloomComposer(composer, width, height, pixelRatio = 1) {
  if (!composer) return;
  
  const scale = composer.bloomPass ? 1 : pixelRatio;
  composer.setSize(width * scale, height * scale);
}