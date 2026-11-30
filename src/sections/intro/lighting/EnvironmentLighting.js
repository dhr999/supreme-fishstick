/**
 * Environment Lighting Setup
 * HDRI environment map + key/fill lights + contact shadows
 */

import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';

/**
 * Setup complete lighting environment
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer} renderer
 * @param {Object} options
 * @returns {Promise<Object>} Lighting components
 */
export async function setupEnvironmentLighting(scene, renderer, options = {}) {
  const {
    hdriPath = '/hdri/studio_small.hdr',
    enableHDRI: enableHDRIOption = true,
    enableContactShadows = true,
    shadowMapSize = 1024,
    keyLightIntensity = 1.2,
    fillLightIntensity = 0.4,
    hemiIntensity = 0.35,
  } = options;

  let enableHDRI = enableHDRIOption;
  const components = {};

  // ============================================================
  // HDRI Environment Map
  // ============================================================
  if (enableHDRI) {
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();

      const hdrLoader = new HDRLoader();
      const hdrTexture = await hdrLoader.loadAsync(hdriPath);
      const envMap = pmremGenerator.fromEquirectangular(hdrTexture).texture;
      
      // Dispose HDR texture after PMREM
      hdrTexture.dispose();
      pmremGenerator.dispose();

      scene.environment = envMap;
      scene.background = null; // Transparent - CSS backdrop shows through
      components.envMap = envMap;
    } catch (error) {
      console.warn('[Lighting] HDRI load failed, using procedural lights:', error.message);
      enableHDRI = false;
    }
  }

  // ============================================================
  // Hemisphere Light (ambient fill)
  // ============================================================
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8a7a6a, hemiIntensity);
  hemiLight.position.set(0, 10, 0);
  scene.add(hemiLight);
  components.hemiLight = hemiLight;

  // ============================================================
  // Key Light (directional - main shadow caster)
  // ============================================================
  const keyLight = new THREE.DirectionalLight(0xffeedd, keyLightIntensity);
  keyLight.position.set(2.5, 4, 3);
  keyLight.castShadow = true;
  
  // Shadow camera setup
  keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  const shadowFrustum = 3.5;
  keyLight.shadow.camera.left = -shadowFrustum;
  keyLight.shadow.camera.right = shadowFrustum;
  keyLight.shadow.camera.top = shadowFrustum;
  keyLight.shadow.camera.bottom = -shadowFrustum;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 2; // PCF softness
  
  scene.add(keyLight);
  components.keyLight = keyLight;

  // ============================================================
  // Fill Light (point - warm rim)
  // ============================================================
  const fillLight = new THREE.PointLight(0xffd6cc, fillLightIntensity, 10);
  fillLight.position.set(-2.5, 1, 2);
  fillLight.castShadow = false;
  scene.add(fillLight);
  components.fillLight = fillLight;

  // ============================================================
  // Rim Light (subtle edge highlight)
  // ============================================================
  const rimLight = new THREE.DirectionalLight(0xfff0e0, 0.15);
  rimLight.position.set(0, -2, -3);
  rimLight.castShadow = false;
  scene.add(rimLight);
  components.rimLight = rimLight;

  // ============================================================
  // Contact Shadows / Shadow Plane
  // ============================================================
  if (enableContactShadows) {
    // ContactShadows not available in three.js r187, use fallback shadow plane
    const shadowGeo = new THREE.PlaneGeometry(12, 12);
    const shadowMat = new THREE.ShadowMaterial({ 
      color: 0x000000, 
      opacity: 0.18, 
      transparent: true 
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -0.92;
    shadowMesh.receiveShadow = true;
    scene.add(shadowMesh);
    components.shadowMesh = shadowMesh;
  }

  return components;
}

/**
 * Update shadow camera to fit envelope (call on resize or camera change)
 */
export function updateShadowCamera(keyLight, envelopeBounds) {
  if (!keyLight || !keyLight.shadow) return;
  
  const { width, height, depth } = envelopeBounds;
  const padding = 1.2;
  
  keyLight.shadow.camera.left = -width * padding;
  keyLight.shadow.camera.right = width * padding;
  keyLight.shadow.camera.top = height * padding;
  keyLight.shadow.camera.bottom = -height * padding;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  keyLight.shadow.camera.updateProjectionMatrix();
}

/**
 * Shadow cache helper - only update shadow map when needed
 */
export class ShadowCache {
  constructor(keyLight) {
    this.keyLight = keyLight;
    this.needsUpdate = true;
    this.frameCount = 0;
    this.maxFrames = 60;
  }

  markDirty() {
    this.needsUpdate = true;
    this.frameCount = 0;
  }

  update() {
    if (this.needsUpdate) {
      this.keyLight.shadow.needsUpdate = true;
      this.needsUpdate = false;
      this.frameCount = 0;
    } else {
      this.frameCount++;
      if (this.frameCount > this.maxFrames) {
        this.needsUpdate = true;
      }
    }
  }
}