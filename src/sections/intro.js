/* ==========================================================================
   Intro Section - Realistic 3D Envelope (Three.js)
   Real folded paper geometry, PBR materials, PMREM environment lighting,
   soft shadows, a 3/4 perspective camera and a GSAP opening sequence.
   ========================================================================== */

import * as THREE from 'three';
import { gsap } from 'gsap';
import { prefersReducedMotion } from '../lib/motion.js';
import {
  createPaperTextures,
  createLiningTexture,
  createCardTextures,
  createSealTextures,
  createEnvironmentTexture,
  createContactShadowTexture,
} from '../lib/envelope/textures.js';
import { buildEnvelope, ENVELOPE } from '../lib/envelope/buildEnvelope.js';

const CAMERA_FOV = 36;
const CAMERA_MARGIN = 1.55;
const MIN_CAMERA_DISTANCE = 5.2;

// A pronounced 3/4 view: enough yaw/pitch to reveal paper thickness and
// the dimensional fold edges without hiding the seal or the card face.
const BASE_ROTATION = { x: -0.14, y: 0.34, z: -0.02 };

/* -----------------------------------------------------------------------
   IntroSection
   ----------------------------------------------------------------------- */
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
    this.animationFrameId = null;
    this.environment = null;
    this.contactShadowTexture = null;
    this.envelope = null;

    // Scene refs
    this.envelopeGroup = null;
    this.flapGroup = null;
    this.cardGroup = null;

    // Textures
    this.textures = null;

    // Animation
    this.timeline = null;

    // Input
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.hasHoverCapability = false;
    this.baseCamera = { x: 0, y: 0.28, z: MIN_CAMERA_DISTANCE };

    // State
    this.isReducedMotion = false;
    this.webglAvailable = true;
    this.opened = false;
    this.finished = false;
    this.notified = false;
  }

  /* ------------------------------------------------------------------
     Init
     ------------------------------------------------------------------ */
  init() {
    this.cacheElements();
    this.isReducedMotion = prefersReducedMotion();

    if (this.isReducedMotion) {
      this.skipIntro();
      return;
    }

    // Reveal the overlay and lock the page behind it.
    document.documentElement.classList.add('js');
    this.container.classList.add('intro--active');
    this.lockScroll();

    try {
      this.setupRenderer();
      this.buildScene();
      this.setupInput();
      this.render();
    } catch (error) {
      console.warn('[Intro] WebGL setup failed, skipping intro:', error);
      this.webglAvailable = false;
      this.dispose();
      this.skipIntro();
      return;
    }

    if (this.openButton) {
      this.openButton.addEventListener('click', () => this.open());
      this.openButton.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          this.open();
        }
      });
      this.openButton.focus();
    }
  }

  cacheElements() {
    this.canvasMount = this.container.querySelector('.intro__canvas');
    this.openButton = this.container.querySelector('.intro__open');
    this.hint = this.container.querySelector('.intro__hint');
  }

  /* ------------------------------------------------------------------
     Scroll lock helpers
     ------------------------------------------------------------------ */
  lockScroll() {
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');
  }

  unlockScroll() {
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');
  }

  /* ------------------------------------------------------------------
     Reduced motion / no-WebGL fallback
     ------------------------------------------------------------------ */
  skipIntro() {
    this.webglAvailable = false;
    this.hideOverlayImmediately();
    this.unlockScroll();
    this.notifyOpened();
  }

  hideOverlayImmediately() {
    if (this.container) this.container.style.display = 'none';
  }

  /* ------------------------------------------------------------------
     Renderer + camera
     ------------------------------------------------------------------ */
  setupRenderer() {
    const width = this.container.clientWidth || 1;
    const height = this.container.clientHeight || 1;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvasMount,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });

    const dprCap = width < 768 ? 1.75 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;

    this.scene = new THREE.Scene();
    this.scene.background = null;

    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, width / height, 0.1, 100);
    this.computeBaseCamera();
    this.applyBaseCamera();
  }

  computeBaseCamera() {
    const width = this.container.clientWidth || 1;
    const height = this.container.clientHeight || 1;
    const aspect = width / height;
    const halfFov = THREE.MathUtils.degToRad(CAMERA_FOV) / 2;

    const distanceForHeight =
      (ENVELOPE.height * CAMERA_MARGIN) / 2 / Math.tan(halfFov);
    const distanceForWidth =
      (ENVELOPE.width * CAMERA_MARGIN) / 2 / (Math.tan(halfFov) * aspect);

    const distance = Math.max(
      distanceForHeight,
      distanceForWidth,
      MIN_CAMERA_DISTANCE
    );

    this.baseCamera = {
      x: 0,
      y: 0.42,
      z: distance,
    };
  }

  applyBaseCamera() {
    if (!this.camera) return;
    this.camera.position.set(
      this.baseCamera.x,
      this.baseCamera.y,
      this.baseCamera.z
    );
    this.camera.lookAt(0, 0.0, 0);
  }

  resize() {
    if (!this.renderer || !this.camera) return;

    const width = this.container.clientWidth || 1;
    const height = this.container.clientHeight || 1;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);

    this.computeBaseCamera();
    if (!this.opened) {
      this.applyBaseCamera();
    }
  }

  /* ------------------------------------------------------------------
     Scene
     ------------------------------------------------------------------ */
  buildScene() {
    const anisotropy = this.renderer.capabilities?.getMaxAnisotropy?.() ?? 1;

    /* --- Textures (all procedural, no network assets) --------------- */
    this.textures = {
      paper: createPaperTextures(anisotropy),
      liner: createLiningTexture(anisotropy),
      card: createCardTextures(anisotropy),
      seal: createSealTextures(anisotropy),
    };

    /* --- Environment ------------------------------------------------- */
    try {
      this.environment = createEnvironmentTexture(this.renderer);
      this.scene.environment = this.environment.texture;
      this.scene.environmentIntensity = 0.55;
    } catch (error) {
      console.warn('[Intro] Environment map unavailable:', error);
      this.environment = null;
    }

    /* --- Lights ------------------------------------------------------ */
    const hemisphere = new THREE.HemisphereLight(0xfff8ee, 0x5a4a3f, 0.3);
    this.scene.add(hemisphere);

    const key = new THREE.DirectionalLight(0xfff1dd, 2.0);
    key.position.set(3.4, 5.0, 4.4);
    key.castShadow = true;
    const shadowSize = window.innerWidth < 768 ? 1024 : 2048;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 16;
    key.shadow.camera.left = -3.6;
    key.shadow.camera.right = 3.6;
    key.shadow.camera.top = 3.6;
    key.shadow.camera.bottom = -3.6;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 9;
    key.target.position.set(0, 0, 0);
    this.scene.add(key);
    this.scene.add(key.target);

    const fill = new THREE.DirectionalLight(0xcfe0ff, 0.55);
    fill.position.set(-3.6, 1.4, 2.4);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffd8bf, 1.0);
    rim.position.set(-0.5, 2.2, -4.2);
    this.scene.add(rim);

    /* --- Ground + contact shadow ------------------------------------- */
    const groundGeometry = new THREE.PlaneGeometry(20, 20);
    const groundMaterial = new THREE.ShadowMaterial({
      color: 0x2b1d18,
      opacity: 0.14,
      transparent: true,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.08;
    ground.receiveShadow = true;
    this.scene.add(ground);

    this.contactShadowTexture = createContactShadowTexture();
    const contactMaterial = new THREE.MeshBasicMaterial({
      map: this.contactShadowTexture,
      color: 0x2b1d18,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const contact = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.5),
      contactMaterial
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = -1.075;
    this.scene.add(contact);

    /* --- Envelope ---------------------------------------------------- */
    this.envelope = buildEnvelope({ textures: this.textures });
    this.envelopeGroup = this.envelope.group;
    this.flapGroup = this.envelope.flapGroup;
    this.cardGroup = this.envelope.cardGroup;

    this.envelopeGroup.rotation.set(
      BASE_ROTATION.x,
      BASE_ROTATION.y,
      BASE_ROTATION.z
    );
    this.envelopeGroup.position.y = 0;

    this.scene.add(this.envelopeGroup);
  }

  /* ------------------------------------------------------------------
     Input
     ------------------------------------------------------------------ */
  setupInput() {
    this.hasHoverCapability = window.matchMedia('(hover: hover)').matches;

    const onMove = (event) => {
      const rect = this.container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.targetMouse.set(x, y);
    };

    const onLeave = () => this.targetMouse.set(0, 0);

    this.container.addEventListener('pointermove', onMove);
    this.container.addEventListener('pointerleave', onLeave);

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onVisibility = () => {
      if (document.hidden) {
        this.stopRender();
      } else if (!this.finished && this.animationFrameId === null) {
        this.render();
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);

    this._removeListeners = () => {
      this.container.removeEventListener('pointermove', onMove);
      this.container.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', this._onResize);
      document.removeEventListener('visibilitychange', this._onVisibility);
    };
  }

  /* ------------------------------------------------------------------
     Open sequence
     ------------------------------------------------------------------ */
  open() {
    if (!this.renderer || this.finished) return;

    if (this.opened) {
      if (this.timeline) this.timeline.progress(1);
      return;
    }

    this.opened = true;
    this.container.classList.add('intro--opening');
    this.lockScroll();

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      onComplete: () => this.finish(),
    });
    this.timeline = tl;

    const halves = this.envelope?.sealHalves ?? [];

    // Swap the intact seal for the pre-built halves, then detach them from
    // the flap so they fall straight down.
    if (this.envelope?.sealIntact) this.envelope.sealIntact.visible = false;
    halves.forEach((half) => {
      half.visible = true;
      this.envelopeGroup.attach(half);
    });

    // 1. Seal cracks, then falls.
    halves.forEach((half, index) => {
      const sign = index === 0 ? -1 : 1;
      tl.to(
        half.position,
        {
          x: `+=${sign * 0.14}`,
          y: '-=0.12',
          z: '+=0.06',
          duration: 0.22,
          ease: 'power2.out',
        },
        0
      );
      tl.to(
        half.rotation,
        {
          x: '+=0.3',
          z: `+=${sign * 0.5}`,
          duration: 0.22,
          ease: 'power2.out',
        },
        0
      );
      tl.to(
        half.position,
        {
          y: '-=1.45',
          z: '+=0.55',
          duration: 0.82,
          ease: 'power2.in',
        },
        0.16
      );
      tl.to(
        half.rotation,
        {
          x: '+=1.3',
          y: `+=${sign * 0.8}`,
          z: `+=${sign * 0.9}`,
          duration: 0.82,
          ease: 'power1.in',
        },
        0.16
      );
      tl.to(
        half.scale,
        { x: 0.82, y: 0.82, z: 0.82, duration: 0.82, ease: 'power2.in' },
        0.16
      );
    });

    // 2. A few wax crumbs scatter.
    const sealX = 0;
    const sealY = ENVELOPE.height / 2 - ENVELOPE.flapLength * 0.79;
    const sealZ = ENVELOPE.layers.topFlap + ENVELOPE.flapDepth + 0.01;

    (this.envelope?.crumbs ?? []).forEach((crumb, index) => {
      const angle = Math.random() * Math.PI * 2;
      const radius = 0.04 + Math.random() * 0.08;
      crumb.visible = true;
      crumb.scale.set(1, 1, 1);
      crumb.position.set(
        sealX + Math.cos(angle) * radius,
        sealY + (Math.random() - 0.5) * 0.08,
        sealZ + Math.sin(angle) * radius
      );
      crumb.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);

      const delay = 0.05 + index * 0.012;
      tl.to(
        crumb.position,
        {
          x: sealX + Math.cos(angle) * (0.35 + Math.random() * 0.35),
          y: sealY - 1.0 - Math.random() * 0.5,
          z: sealZ + Math.sin(angle) * (0.25 + Math.random() * 0.25),
          duration: 0.85,
          ease: 'power2.in',
        },
        delay
      );
      tl.to(
        crumb.scale,
        { x: 0.01, y: 0.01, z: 0.01, duration: 0.85, ease: 'power1.in' },
        delay
      );
    });

    // 3. Top flap opens around its real hinge.
    tl.to(
      this.flapGroup.rotation,
      { x: -Math.PI * 1.025, duration: 1.12, ease: 'power2.inOut' },
      0.18
    );
    tl.to(
      this.flapGroup.rotation,
      { x: -Math.PI, duration: 0.22, ease: 'sine.out' },
      1.3
    );
    tl.to(
      this.flapGroup.rotation,
      {
        z: 0.012,
        duration: 0.3,
        yoyo: true,
        repeat: 1,
        ease: 'sine.inOut',
      },
      0.18
    );

    // 4. Card rises out and tilts toward the viewer.
    tl.to(
      this.cardGroup.position,
      { y: 1.05, z: 0.24, duration: 1.15, ease: 'power3.out' },
      0.72
    );
    tl.to(
      this.cardGroup.rotation,
      { x: -0.16, y: -0.035, z: 0.012, duration: 1.15, ease: 'power3.out' },
      0.72
    );
    tl.to(
      this.cardGroup.scale,
      { x: 1.02, y: 1.02, z: 1.02, duration: 1.0, ease: 'power2.out' },
      0.95
    );

    // 5. Envelope settles back/down; camera eases in; overlay fades.
    tl.to(
      this.envelopeGroup.position,
      { y: -0.55, duration: 1.05, ease: 'power2.inOut' },
      1.0
    );
    tl.to(
      this.envelopeGroup.rotation,
      { x: -0.22, z: 0.02, duration: 1.05, ease: 'power2.inOut' },
      1.0
    );
    tl.to(
      this.camera.position,
      {
        z: this.baseCamera.z * 1.05,
        y: this.baseCamera.y + 0.12,
        duration: 1.1,
        ease: 'power2.inOut',
      },
      1.0
    );
    tl.to(
      this.container,
      { opacity: 0, duration: 0.7, ease: 'power1.out' },
      1.8
    );
  }

  /* ------------------------------------------------------------------
     Finish / hand-off
     ------------------------------------------------------------------ */
  finish() {
    if (this.finished) return;
    this.finished = true;

    this.stopRender();
    this.hideOverlayImmediately();
    this.unlockScroll();
    this.dispose();

    const heroTitle = document.getElementById('hero-title');
    if (heroTitle) {
      heroTitle.setAttribute('tabindex', '-1');
      heroTitle.focus();
    }

    this.notifyOpened();
  }

  notifyOpened() {
    if (this.notified) return;
    this.notified = true;
    if (typeof this.options?.onOpened === 'function') {
      this.options.onOpened();
    }
  }

  /* ------------------------------------------------------------------
     Idle render loop
     ------------------------------------------------------------------ */
  render() {
    if (!this.renderer || !this.camera || !this.scene) return;

    const time = performance.now() * 0.001;

    if (!this.opened) {
      this.envelopeGroup.position.y = Math.sin(time * 0.85) * 0.03;
      this.envelopeGroup.rotation.z =
        BASE_ROTATION.z + Math.sin(time * 0.6) * 0.008;
      this.envelopeGroup.rotation.y =
        BASE_ROTATION.y + Math.sin(time * 0.45) * 0.02;

      if (this.hasHoverCapability) {
        this.mouse.lerp(this.targetMouse, 0.07);
        this.camera.position.x +=
          (this.baseCamera.x + this.mouse.x * 0.16 - this.camera.position.x) *
          0.08;
        this.camera.position.y +=
          (this.baseCamera.y + this.mouse.y * 0.1 - this.camera.position.y) *
          0.08;
        this.camera.lookAt(0, 0.0, 0);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.animationFrameId = requestAnimationFrame(() => this.render());
  }

  stopRender() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /* ------------------------------------------------------------------
     Dispose
     ------------------------------------------------------------------ */
  dispose() {
    this.stopRender();

    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }

    // Geometries + materials
    if (this.scene) {
      this.scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material)
            ? object.material
            : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
    }

    // Procedural textures
    if (this.textures) {
      [this.textures.paper, this.textures.card, this.textures.seal].forEach(
        (set) => {
          Object.values(set).forEach((texture) => texture?.dispose?.());
        }
      );
      this.textures.liner?.dispose?.();
    }

    this.envelope?.extraTextures?.forEach((texture) => texture.dispose());
    this.contactShadowTexture?.dispose?.();
    this.environment?.dispose?.();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    if (this._removeListeners) {
      this._removeListeners();
      this._removeListeners = null;
    }

    this.scene = null;
    this.camera = null;
    this.envelope = null;
    this.envelopeGroup = null;
    this.flapGroup = null;
    this.cardGroup = null;
    this.textures = null;
    this.contactShadowTexture = null;
    this.environment = null;
  }

  /* ------------------------------------------------------------------
     Public cleanup
     ------------------------------------------------------------------ */
  kill() {
    this.dispose();
    this.unlockScroll();
    if (this.container) this.container.remove();
    this.opened = false;
  }
}

/* -----------------------------------------------------------------------
   Factory
   ----------------------------------------------------------------------- */
export function initIntroSection(container, options = {}) {
  const section = new IntroSection(container);
  section.options = options;
  section.init();

  // Development-only handle for visual QA / timeline scrubbing.
  if (import.meta.env?.DEV) {
    window.__introSection = section;
  }

  return section;
}
