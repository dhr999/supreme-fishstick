/**
 * Enhanced 3D Envelope Intro Section
 * Realistic physical envelope with Three.js + GSAP
 * Modular architecture for maintainability
 */

import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  prefersReducedMotion,
  easings,
  durations,
} from '../../lib/motion.js';

// Modules
import { createEnvelopeGeometry, ENVELOPE_W, ENVELOPE_H, ENVELOPE_D, FLAP_H, PAPER_THICKNESS } from './geometry/index.js';
import { createCardGeometry, CARD_W, CARD_H, CARD_D } from './geometry/CardGeometry.js';
import { createWaxSealGeometry, SEAL_RADIUS, SEAL_THICKNESS } from './geometry/WaxSealGeometry.js';
import { createGroundGeometry } from './geometry/GroundGeometry.js';

import { createPaperMaterial, createFlapMaterial, createSeamMaterial } from './materials/PaperMaterial.js';
import { createWaxSealMaterial, createSealBumpTexture } from './materials/WaxSealMaterial.js';
import { createCardMaterial } from './materials/CardMaterial.js';
import { createFiberNormalMap, createPaperAlbedoTexture } from './materials/FiberNormalMap.js';

import { createOpenTimeline, createIdleTimeline } from './animation/OpenTimeline.js';
import { setupEnvironmentLighting, ShadowCache } from './lighting/EnvironmentLighting.js';
import { createBloomComposer, resizeBloomComposer } from './postprocessing/BloomPass.js';
import { MobileLOD, detectPerformanceTier, QUALITY_TIERS } from './performance/MobileLOD.js';
import { renderStaticFallback } from './fallback/StaticFallback.js';

gsap.registerPlugin(ScrollTrigger);

// Brand colors
const BRAND_COLOR = 0xd63a5e;
const SEAL_COLOR = 0xa3203e;
const PAPER_COLOR = 0xf5efe7;
const INK_COLOR = 0x1c1917;

const INTRO_DURATION = {
  sealSplit: 0.5,
  flapOpen: 1.4,
  cardRise: 1.0,
  sceneFade: 0.6,
};

/**
 * IntroSection - Main orchestrator class
 */
export class IntroSection {
  constructor(container) {
    this.container = container;

    // DOM refs
    this.canvasMount = null;
    this.openButton = null;
    this.hint = null;

    // Three.js
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.composer = null;
    this.animationFrameId = null;

    // Scene objects
    this.envelopeGroup = null;
    this.flapGroup = null;
    this.flapMesh = null;
    this.seal = null;
    this.cardMesh = null;
    this.groundMesh = null;

    // Animation
    this.openTimeline = null;
    this.idleTimeline = null;

    // Performance
    this.lod = null;
    this.shadowCache = null;

    // Input
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.hasHoverCapability = false;

    // State
    this.isReducedMotion = false;
    this.webglAvailable = true;
    this.opened = false;
    this.options = {};
  }

  /**
   * Initialize the intro section
   */
  async init() {
    console.log('[Intro] init() called');
    this.cacheElements();
    this.isReducedMotion = prefersReducedMotion();
    console.log('[Intro] prefersReducedMotion:', this.isReducedMotion);

    if (this.isReducedMotion || !this.webglAvailable) {
      console.log('[Intro] Showing static fallback');
      this.showStaticFallback();
      return;
    }

    // Reveal overlay
    document.documentElement.classList.add('js');
    this.container.classList.add('intro--active');
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');

    try {
      await this.setupThree();
      await this.buildScene();
      this.setupInput();
      this.setupEventListeners();
      this.render();
    } catch (error) {
      console.warn('[Intro] WebGL setup failed:', error);
      this.webglAvailable = false;
      this.showStaticFallback();
    }
  }

  cacheElements() {
    this.canvasMount = this.container.querySelector('.intro__canvas');
    this.openButton = this.container.querySelector('.intro__open');
    this.hint = this.container.querySelector('.intro__hint');
  }

  /**
   * Show static fallback for reduced motion / no WebGL
   */
  showStaticFallback() {
    this.webglAvailable = false;
    
    if (this.canvasMount) {
      renderStaticFallback(this.canvasMount, {
        width: this.container.clientWidth,
        height: this.container.clientHeight,
      });
    }

    // Hide overlay immediately (matching original behavior for reduced motion)
    this.container.style.display = 'none';
    
    // Unlock scroll (nothing locked, but be safe)
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');

    // Notify parent
    this.notifyOpened();
  }

  /**
   * Setup Three.js renderer, scene, camera
   */
  async setupThree() {
    // Detect performance tier
    this.lod = new MobileLOD(null, null, null); // Will set renderer later
    const tierConfig = this.lod.config;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvasMount,
      antialias: tierConfig.antialias,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, tierConfig.pixelRatio));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // Update LOD with actual renderer
    this.lod.renderer = this.renderer;
    this.lod.scene = this.scene;
    this.lod.camera = this.camera;
    this.lod.apply();

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = null;

    // Camera
    const aspect = this.container.clientWidth / this.container.clientHeight || 1;
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    this.camera.position.set(0, 0, 5.2);
    this.camera.lookAt(0, 0, 0);

    // Bloom composer (if enabled)
    if (tierConfig.enableBloom) {
      this.composer = createBloomComposer(this.renderer, this.scene, this.camera);
    }
  }

  /**
   * Build the complete 3D scene
   */
  async buildScene() {
    const tierConfig = this.lod.config;

    // ============================================================
    // Textures & Materials
    // ============================================================
    const fiberNormalMap = tierConfig.geometryDetail !== 'simple' 
      ? createFiberNormalMap(1024) 
      : createFiberNormalMap(512);
    
    const paperAlbedo = createPaperAlbedoTexture(tierConfig.geometryDetail === 'simple' ? 512 : 1024);
    
    const paperMaterial = createPaperMaterial({
      albedoMap: paperAlbedo,
      normalMap: fiberNormalMap,
    });

    const flapMaterial = createFlapMaterial({
      albedoMap: paperAlbedo,
      normalMap: fiberNormalMap,
    });
    flapMaterial.side = THREE.DoubleSide;

    const seamMaterial = createSeamMaterial();

    const sealBumpMap = createSealBumpTexture(tierConfig.geometryDetail === 'simple' ? 128 : 256);
    const sealMaterial = createWaxSealMaterial({ bumpMap: sealBumpMap });

    const cardMaterial = createCardMaterial();

    // ============================================================
    // Lighting
    // ============================================================
    const lighting = await setupEnvironmentLighting(this.scene, this.renderer, {
      enableHDRI: tierConfig.enableHDRI,
      enableContactShadows: tierConfig.enableContactShadows,
      shadowMapSize: tierConfig.shadowMapSize,
    });
    this.lighting = lighting;

    // Shadow cache for performance
    if (lighting.keyLight) {
      this.shadowCache = new ShadowCache(lighting.keyLight);
    }

    // ============================================================
    // Ground / Shadow plane
    // ============================================================
    const groundGeo = createGroundGeometry({
      yPosition: -ENVELOPE_H / 2 - 0.02,
    });
    
    if (tierConfig.enableContactShadows && lighting.contactShadows) {
      // ContactShadows handles its own ground
      this.groundMesh = lighting.contactShadows;
    } else {
      this.groundMesh = new THREE.Mesh(
        groundGeo,
        new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.18, transparent: true })
      );
      this.groundMesh.rotation.x = -Math.PI / 2;
      this.groundMesh.position.y = -ENVELOPE_H / 2 - 0.02;
      this.groundMesh.receiveShadow = true;
      this.scene.add(this.groundMesh);
    }

    // ============================================================
    // Envelope
    // ============================================================
    this.envelopeGroup = createEnvelopeGeometry();
    
    // Apply materials to envelope parts
    this.envelopeGroup.traverse((child) => {
      if (child.isMesh) {
        const name = child.name;
        if (name === 'BackPanel' || name === 'PocketPanel') {
          child.material = paperMaterial;
          child.castShadow = true;
          child.receiveShadow = true;
        } else if (name === 'Flap') {
          child.material = flapMaterial;
          child.castShadow = true;
          child.receiveShadow = true;
        } else if (name.includes('Seam')) {
          child.material = seamMaterial;
          child.castShadow = true;
        }
      }
    });

    // Get flap references
    this.flapGroup = this.envelopeGroup.userData.flapGroup;
    this.flapMesh = this.envelopeGroup.userData.flapMesh;

    // Position envelope group
    this.envelopeGroup.position.y = 0;
    this.scene.add(this.envelopeGroup);

    // ============================================================
    // Wax Seal
    // ============================================================
    const sealGeo = createWaxSealGeometry({ morphTargets: tierConfig.sealMorphFrames > 0 });
    this.seal = new THREE.Mesh(sealGeo, sealMaterial);
    this.seal.castShadow = true;
    this.seal.receiveShadow = true;
    
    // Position at flap tip
    this.seal.position.set(0, ENVELOPE_H / 2 - FLAP_H / 2, ENVELOPE_D / 2 + PAPER_THICKNESS + 0.024);
    
    // Add to flap group so it moves with flap initially
    this.flapGroup.add(this.seal);

    // ============================================================
    // Card
    // ============================================================
    const cardGeo = createCardGeometry();
    this.cardMesh = new THREE.Mesh(cardGeo, cardMaterial);
    this.cardMesh.position.set(0, -ENVELOPE_H / 2 + 0.1, ENVELOPE_D / 2 + 0.03);
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = true;
    this.envelopeGroup.add(this.cardMesh);

    // ============================================================
    // Idle animation
    // ============================================================
    this.idleTimeline = createIdleTimeline({ envelopeGroup: this.envelopeGroup });

    // Store resources for disposal
    this._resources = [
      fiberNormalMap,
      paperAlbedo,
      paperMaterial,
      flapMaterial,
      seamMaterial,
      sealBumpMap,
      sealMaterial,
      cardMaterial,
      sealGeo,
      cardGeo,
      groundGeo,
      ...Object.values(this.envelopeGroup.userData).filter(v => v?.isBufferGeometry),
    ].filter(Boolean);
  }

  /**
   * Setup input handlers
   */
  setupInput() {
    this.hasHoverCapability = window.matchMedia('(hover: hover)').matches;

    const onMove = (event) => {
      const rect = this.container.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.targetMouse.set(x, y);
    };

    this.container.addEventListener('mousemove', onMove);
    this._removeMoveListener = () => this.container.removeEventListener('mousemove', onMove);
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Open button
    this.openButton.addEventListener('click', () => this.open());
    this.openButton.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.open();
      }
    });

    // Resize
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    // Focus
    if (this.openButton) this.openButton.focus();
  }

  /**
   * Open the envelope (triggered by user)
   */
  open() {
    if (this.opened || !this.renderer) return;
    this.opened = true;

    // Reparent seal to envelope group so it falls straight down
    if (this.seal) {
      this.envelopeGroup.attach(this.seal);
    }

    // Lock scroll
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');

    // Kill idle animation
    this.idleTimeline?.kill();

    // Create and play open timeline
    this.openTimeline = createOpenTimeline(
      {
        envelopeGroup: this.envelopeGroup,
        flapGroup: this.flapGroup,
        flapMesh: this.flapMesh,
        seal: this.seal,
        cardMesh: this.cardMesh,
        camera: this.camera,
      },
      {
        durations: INTRO_DURATION,
        onComplete: () => this.finish(),
        sealType: this.seal?.morphTargetInfluences ? 'morph' : 
                  this.seal?.userData?.pieces ? 'pieces' : 'simple',
      }
    );
  }

  /**
   * Finish intro - hide overlay, cleanup, handoff
   */
  finish() {
    // Hide overlay
    if (this.container) {
      this.container.style.display = 'none';
    }

    // Unlock scroll
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');

    // Stop render loop
    this.stopRender();

    // Dispose Three.js resources
    this.dispose();

    // Focus hero title
    const heroTitle = document.getElementById('hero-title');
    if (heroTitle) {
      heroTitle.setAttribute('tabindex', '-1');
      heroTitle.focus();
    }

    // Notify parent
    this.notifyOpened();
  }

  notifyOpened() {
    if (typeof this.options?.onOpened === 'function') {
      this.options.onOpened();
    }
  }

  /**
   * Main render loop
   */
  render() {
    if (!this.renderer || !this.camera || !this.scene) return;

    const time = performance.now() * 0.001;

    // Idle animation (if not opened)
    if (!this.opened && this.envelopeGroup) {
      // Gentle floating bob
      const bobY = Math.sin(time * 1.2) * 0.035;
      this.envelopeGroup.position.y = bobY;
      this.envelopeGroup.rotation.z = Math.sin(time * 0.8) * 0.015;
    }

    // Camera parallax
    if (this.hasHoverCapability && !this.opened) {
      this.mouse.lerp(this.targetMouse, 0.08);
      this.camera.position.x = this.mouse.x * 0.35;
      this.camera.position.y = this.mouse.y * 0.35;
      this.camera.lookAt(this.mouse.x * 0.15, this.mouse.y * 0.15, 0);
    }

    // Update shadow cache
    this.shadowCache?.update();

    // Render
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.animationFrameId = requestAnimationFrame(() => this.render());
  }

  stopRender() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const aspect = width / height || 1;

    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    
    this.renderer.setSize(width, height);
    
    if (this.composer) {
      resizeBloomComposer(this.composer, width, height, this.renderer.getPixelRatio());
    }

    // Update shadow camera
    if (this.lighting?.keyLight) {
      const { updateShadowCamera } = require('./lighting/EnvironmentLighting.js');
      updateShadowCamera(this.lighting.keyLight, {
        width: ENVELOPE_W,
        height: ENVELOPE_H,
        depth: ENVELOPE_D,
      });
    }
  }

  /**
   * Dispose all resources
   */
  dispose() {
    this.stopRender();

    if (this.openTimeline) {
      this.openTimeline.kill();
      this.openTimeline = null;
    }
    if (this.idleTimeline) {
      this.idleTimeline.kill();
      this.idleTimeline = null;
    }

    if (this.renderer) {
      // Dispose geometries, materials, textures
      this._resources?.forEach((resource) => {
        if (resource && typeof resource.dispose === 'function') {
          resource.dispose();
        }
      });
      this._resources = [];

      this.renderer.dispose();
      this.renderer = null;
    }

    if (this.composer) {
      this.composer.passes.forEach(p => p.dispose?.());
      this.composer = null;
    }

    this.scene = null;
    this.camera = null;

    // Remove listeners
    if (this._removeMoveListener) {
      this._removeMoveListener();
      this._removeMoveListener = null;
    }
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
      this._onResize = null;
    }

    this.openButton = null;
    this.canvasMount = null;
    this.hint = null;
  }

  /**
   * Public cleanup
   */
  kill() {
    this.dispose();
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');
    if (this.container) {
      this.container.remove();
    }
    this.opened = false;
  }
}

/**
 * Factory function
 */
export function initIntroSection(container, options = {}) {
  const section = new IntroSection(container);
  section.options = options;
  section.init();
  return section;
}