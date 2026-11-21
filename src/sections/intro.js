/* ==========================================================================
   Intro Section - 3D Envelope Intro (Three.js)
   A real 3D envelope: wax seal breaks, flap opens, card rises out,
   then hands off to the page (DOM reveal + hero entrance).
   ========================================================================== */

import * as THREE from 'three';
import { gsap } from 'gsap';
import {
  prefersReducedMotion,
  easings,
  durations,
} from '../lib/motion.js';

/* -----------------------------------------------------------------------
   Brand / design constants (mirror tokens.css)
   ----------------------------------------------------------------------- */
const BRAND_COLOR = 0xd63a5e; // --color-primary-500
const SEAL_COLOR = 0xa3203e; // --color-primary-700
const PAPER_COLOR = 0xf5efe7;
const INK_COLOR = 0x1c1917; // --color-secondary-900

const ENVELOPE_W = 2.6;
const ENVELOPE_H = 1.8;
const ENVELOPE_D = 0.18;
const FLAP_H = 1.05;

const INTRO_DURATION = {
  sealSplit: 0.5,
  flapOpen: 1.4,
  cardRise: 1.0,
  sceneFade: 0.6,
};

/* -----------------------------------------------------------------------
   Paper texture generator (CanvasTexture) - subtle fibres / noise
   ----------------------------------------------------------------------- */
function createPaperTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base paper tone
  ctx.fillStyle = '#f5efe7';
  ctx.fillRect(0, 0, size, size);

  // Fibre noise
  ctx.strokeStyle = 'rgba(140, 120, 100, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 6 + Math.random() * 20;
    const ang = Math.random() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCardTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fafaf9';
  ctx.fillRect(0, 0, size, size);

  // Card border
  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  // Title - script font
  ctx.fillStyle = '#d63a5e';
  ctx.font = 'bold 96px Great Vibes, Dancing Script, cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("You're invited", size / 2, size * 0.38);

  ctx.fillStyle = '#1c1917';
  ctx.font = '22px DM Sans, sans-serif';
  ctx.fillText('Emma & James', size / 2, size * 0.62);
  ctx.font = '16px DM Sans, sans-serif';
  ctx.fillText('October 12, 2024', size / 2, size * 0.70);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSealBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  // Embossed "E&J" - lighter = raised
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 140px Great Vibes, Dancing Script, cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E&J', size / 2, size * 0.52);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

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

    // Objects
    this.envelopeGroup = null;
    this.flapGroup = null;
    this.sealGroup = null;
    this.sealHalfL = null;
    this.sealHalfR = null;
    this.cardMesh = null;
    this.groundMesh = null;

    // Animation
    this.timeline = null;

    // Input state
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.hasHoverCapability = false;

    // Reduced motion / WebGL support
    this.isReducedMotion = false;
    this.webglAvailable = true;
    this.opened = false;
  }

  /* ------------------------------------------------------------------
     Init
     ------------------------------------------------------------------ */
  init() {
    this.cacheElements();
    this.isReducedMotion = prefersReducedMotion();

    if (this.isReducedMotion || !this.webglAvailable) {
      this.skipIntro();
      return;
    }

    // Reveal the overlay (JS gate: .js on html + .intro--active on the container)
    document.documentElement.classList.add('js');
    this.container.classList.add('intro--active');

    // Lock body scroll while the intro sits idle on screen
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');

    try {
      this.setupThree();
      this.buildScene();
      this.setupInput();
      this.render();
    } catch (error) {
      console.warn('[Intro] WebGL setup failed, skipping intro:', error);
      this.webglAvailable = false;
      this.skipIntro();
      return;
    }

    // Click / Enter / Space on the button opens the envelope
    this.openButton.addEventListener('click', () => this.open());
    this.openButton.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.open();
      }
    });

    // Accessibility: focus the open button now that the overlay is revealed
    if (this.openButton) {
      this.openButton.focus();
    }
  }

  cacheElements() {
    this.canvasMount = this.container.querySelector('.intro__canvas');
    this.openButton = this.container.querySelector('.intro__open');
    this.hint = this.container.querySelector('.intro__hint');
  }

  /* ------------------------------------------------------------------
     Skip intro (reduced motion / no WebGL) - page content visible
     ------------------------------------------------------------------ */
  skipIntro() {
    this.webglAvailable = false;
    this.hideOverlayImmediately();
    // Unlock scroll (nothing locked, but be safe)
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');
    // Signal main.js to proceed with hero entrance
    this.notifyOpened();
  }

  hideOverlayImmediately() {
    if (this.container) {
      this.container.style.display = 'none';
    }
  }

  /* ------------------------------------------------------------------
     Three.js setup
     ------------------------------------------------------------------ */
  setupThree() {
    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvasMount,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = null; // transparent, CSS backdrop shows through
    this.scene.fog = null;

    // Camera
    const aspect = this.container.clientWidth / this.container.clientHeight || 1;
    this.camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    this.camera.position.set(0, 0, 5.2);
    this.camera.lookAt(0, 0, 0);
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const aspect = width / height || 1;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  /* ------------------------------------------------------------------
     Scene build
     ------------------------------------------------------------------ */
  buildScene() {
    const paperTexture = createPaperTexture();
    const paperMaterial = new THREE.MeshStandardMaterial({
      map: paperTexture,
      color: PAPER_COLOR,
      roughness: 0.85,
      metalness: 0.05,
      flatShading: false,
    });

    // Lights
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 0.55);
    hemiLight.position.set(0, 10, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffeedd, 1.1);
    keyLight.position.set(2.5, 4, 3);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 12;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    this.scene.add(keyLight);

    const fillLight = new THREE.PointLight(0xffd6cc, 0.5, 10);
    fillLight.position.set(-2.5, 1, 2);
    this.scene.add(fillLight);

    // Shadow ground plane (ShadowMaterial receives shadows, transparent elsewhere)
    const groundGeo = new THREE.PlaneGeometry(14, 14);
    this.groundMesh = new THREE.Mesh(
      groundGeo,
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.18, transparent: true })
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.y = -ENVELOPE_H / 2 - 0.02;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // Envelope container (bobs idle)
    this.envelopeGroup = new THREE.Group();
    this.envelopeGroup.position.y = 0;
    this.scene.add(this.envelopeGroup);

    // Back panel
    const backGeo = new THREE.PlaneGeometry(ENVELOPE_W, ENVELOPE_H);
    const back = new THREE.Mesh(backGeo, paperMaterial);
    back.position.z = ENVELOPE_D / 2 + 0.001;
    back.castShadow = true;
    back.receiveShadow = true;
    this.envelopeGroup.add(back);

    // Front pocket (slightly smaller)
    const pocketGeo = new THREE.PlaneGeometry(ENVELOPE_W * 0.94, ENVELOPE_H * 0.94);
    const pocket = new THREE.Mesh(pocketGeo, paperMaterial);
    pocket.position.z = ENVELOPE_D / 2 + 0.02;
    pocket.castShadow = true;
    pocket.receiveShadow = true;
    this.envelopeGroup.add(pocket);

    // Envelope seams (triangle fold lines) as thin planes along diagonal edges
    const seamMat = new THREE.MeshStandardMaterial({
      color: 0x3e2e26,
      roughness: 1,
      metalness: 0,
    });

    const seamThickness = 0.012;
    const seamGeoL = new THREE.PlaneGeometry(
      Math.sqrt((ENVELOPE_W / 2) ** 2 + (ENVELOPE_H / 2) ** 2),
      seamThickness
    );
    const seamGeoR = seamGeoL.clone();

    const seamL = new THREE.Mesh(seamGeoL, seamMat);
    seamL.position.set(-ENVELOPE_W / 4, ENVELOPE_H / 4, ENVELOPE_D / 2 + 0.021);
    seamL.rotation.z = -Math.atan((ENVELOPE_H / 2) / (ENVELOPE_W / 2));
    seamL.castShadow = true;
    this.envelopeGroup.add(seamL);

    const seamR = new THREE.Mesh(seamGeoR, seamMat);
    seamR.position.set(ENVELOPE_W / 4, ENVELOPE_H / 4, ENVELOPE_D / 2 + 0.021);
    seamR.rotation.z = Math.atan((ENVELOPE_H / 2) / (ENVELOPE_W / 2));
    seamR.castShadow = true;
    this.envelopeGroup.add(seamR);

    // Bottom seam
    const seamB = new THREE.Mesh(new THREE.PlaneGeometry(ENVELOPE_W * 0.9, seamThickness), seamMat);
    seamB.position.set(0, -ENVELOPE_H / 4, ENVELOPE_D / 2 + 0.021);
    seamB.rotation.z = Math.PI / 2;
    seamB.castShadow = true;
    this.envelopeGroup.add(seamB);

    // Flap group - origin at hinge (top edge), rotation.x swings it
    this.flapGroup = new THREE.Group();
    this.flapGroup.position.set(0, ENVELOPE_H / 2, ENVELOPE_D / 2 + 0.022);
    this.envelopeGroup.add(this.flapGroup);

    const flapGeo = new THREE.PlaneGeometry(ENVELOPE_W * 0.96, FLAP_H);
    // DoubleSide so the flap stays visible when swung past 90° (toward -PI)
    const flapMaterial = paperMaterial.clone();
    flapMaterial.side = THREE.DoubleSide;
    const flap = new THREE.Mesh(flapGeo, flapMaterial);
    flap.position.y = -FLAP_H / 2;
    flap.castShadow = true;
    flap.receiveShadow = true;
    this.flapGroup.add(flap);

    // Wax seal group - sits at flap tip, splits into two halves on open
    this.sealGroup = new THREE.Group();
    this.sealGroup.position.set(0, ENVELOPE_H / 2 - FLAP_H / 2, ENVELOPE_D / 2 + 0.024);
    this.flapGroup.add(this.sealGroup);

    const bumpTex = createSealBumpTexture();
    const sealMat = new THREE.MeshPhysicalMaterial({
      color: SEAL_COLOR,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.15,
      bumpMap: bumpTex,
      bumpScale: 0.015,
    });

    const sealRadius = 0.17;
    const sealThickness = 0.06;

    // Split into two half cylinders that break apart
    const halfGeoL = new THREE.CylinderGeometry(sealRadius, sealRadius, sealThickness, 32, 1, true, 0, Math.PI);
    this.sealHalfL = new THREE.Mesh(halfGeoL, sealMat);
    this.sealHalfL.position.x = -sealRadius / 2;
    this.sealHalfL.rotation.z = Math.PI / 2;
    this.sealHalfL.castShadow = true;
    this.sealHalfL.receiveShadow = true;
    this.sealGroup.add(this.sealHalfL);

    const halfGeoR = new THREE.CylinderGeometry(sealRadius, sealRadius, sealThickness, 32, 1, true, Math.PI, Math.PI);
    this.sealHalfR = new THREE.Mesh(halfGeoR, sealMat);
    this.sealHalfR.position.x = sealRadius / 2;
    this.sealHalfR.rotation.z = -Math.PI / 2;
    this.sealHalfR.castShadow = true;
    this.sealHalfR.receiveShadow = true;
    this.sealGroup.add(this.sealHalfR);

    // Card / letter - rises out of the envelope
    const cardGeo = new THREE.BoxGeometry(ENVELOPE_W * 0.82, ENVELOPE_H * 0.82, 0.05);
    const cardTex = createCardTexture();
    const cardMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.02,
    });
    this.cardMesh = new THREE.Mesh(cardGeo, cardMat);
    this.cardMesh.position.set(0, -ENVELOPE_H / 2 + 0.1, ENVELOPE_D / 2 + 0.03);
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = true;
    this.envelopeGroup.add(this.cardMesh);

    // Store textures/materials for disposal
    this._resources = [
      paperTexture,
      paperMaterial,
      flapMaterial,
      seamMat,
      sealMat,
      bumpTex,
      cardTex,
      cardMat,
      groundGeo,
      backGeo,
      pocketGeo,
      seamGeoL,
      seamGeoR,
      flapGeo,
      halfGeoL,
      halfGeoR,
      cardGeo,
    ];
  }

  /* ------------------------------------------------------------------
     Input - mouse parallax (hover capable only)
     ------------------------------------------------------------------ */
  setupInput() {
    this.hasHoverCapability = window.matchMedia('(hover: hover)').matches;

    const onMove = (event) => {
      const rect = this.container.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.targetMouse.set(x, y);
    };

    this.container.addEventListener('mousemove', onMove);
    this._removeListeners = () => {
      this.container.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', this._onResize);
    };
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  /* ------------------------------------------------------------------
     Open sequence (GSAP timeline over three.js object props)
     ------------------------------------------------------------------ */
  open() {
    if (this.opened || !this.renderer) return;
    this.opened = true;

    // Reparent seal halves out of the flap group so they fall straight down
    // instead of swinging with the flap when it opens.
    if (this.sealHalfL && this.sealHalfR) {
      this.envelopeGroup.attach(this.sealHalfL);
      this.envelopeGroup.attach(this.sealHalfR);
    }

    // Lock body scroll
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');

    const tl = gsap.timeline({
      defaults: { ease: easings.power2.inOut },
      onComplete: () => this.finish(),
    });

    // 1. Seal halves split & fall (~0.5s, power2.in)
    tl.to(
      this.sealHalfL.position,
      {
        x: -0.55,
        y: -0.55,
        z: 0.6,
        rotationZ: -1.2,
        duration: INTRO_DURATION.sealSplit,
        ease: easings.power2.in,
      },
      0
    );
    tl.to(
      this.sealHalfR.position,
      {
        x: 0.55,
        y: -0.55,
        z: 0.6,
        rotationZ: 1.2,
        duration: INTRO_DURATION.sealSplit,
        ease: easings.power2.in,
      },
      0
    );

    // 2. Flap opens slowly (~1.4s, power2.inOut, slight overshoot via back)
    tl.to(
      this.flapGroup.rotation,
      { x: -Math.PI, duration: INTRO_DURATION.flapOpen, ease: 'back.out(1.2)' },
      INTRO_DURATION.sealSplit * 0.6
    );

    // 3. Card slides up out (~1.0s, back.out)
    tl.to(
      this.cardMesh.position,
      {
        y: 0.55,
        z: ENVELOPE_D / 2 + 0.15,
        duration: 1.0,
        ease: 'back.out(1.4)',
      },
      INTRO_DURATION.sealSplit * 0.8
    );

    // 4. Scene fades / scales down (~0.6s)
    tl.to(
      this.envelopeGroup.scale,
      { x: 0.6, y: 0.6, z: 0.6, duration: INTRO_DURATION.sceneFade, ease: easings.power2.in },
      INTRO_DURATION.sealSplit + INTRO_DURATION.flapOpen * 0.5
    );
    tl.to(
      this.envelopeGroup.position,
      { y: -0.6, duration: INTRO_DURATION.sceneFade, ease: easings.power2.in },
      INTRO_DURATION.sealSplit + INTRO_DURATION.flapOpen * 0.5
    );
    tl.to(
      this.camera.position,
      { z: 6.4, duration: INTRO_DURATION.sceneFade, ease: easings.power2.in },
      INTRO_DURATION.sealSplit + INTRO_DURATION.flapOpen * 0.5
    );

    this.timeline = tl;
  }

  /* ------------------------------------------------------------------
     Finish: hide overlay, unlock scroll, dispose, hand off
     ------------------------------------------------------------------ */
  finish() {
    // Remove overlay from DOM flow
    if (this.container) {
      this.container.style.display = 'none';
    }

    // Unlock scroll
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');

    // Stop render loop
    this.stopRender();

    // Dispose three.js resources
    this.dispose();

    // Move focus to hero h1
    const heroTitle = document.getElementById('hero-title');
    if (heroTitle) {
      heroTitle.setAttribute('tabindex', '-1');
      heroTitle.focus();
    }

    // Signal main.js that intro is done -> play hero entrance
    this.notifyOpened();
  }

  notifyOpened() {
    if (typeof this.options?.onOpened === 'function') {
      this.options.onOpened();
    }
  }

  /* ------------------------------------------------------------------
     Idle render loop (floating bob + mouse parallax)
     ------------------------------------------------------------------ */
  render() {
    if (!this.renderer || !this.camera || !this.scene) return;

    const time = performance.now() * 0.001;

    // Gentle floating bob
    const bobY = Math.sin(time * 1.2) * 0.035;
    if (this.envelopeGroup) {
      this.envelopeGroup.position.y = bobY;
      // Subtle tilt
      this.envelopeGroup.rotation.z = Math.sin(time * 0.8) * 0.015;
    }

    // Camera parallax following mouse (lerped)
    if (this.hasHoverCapability) {
      this.mouse.lerp(this.targetMouse, 0.08);
      if (this.camera) {
        this.camera.position.x = this.mouse.x * 0.35;
        this.camera.position.y = this.mouse.y * 0.35;
        this.camera.lookAt(this.mouse.x * 0.15, this.mouse.y * 0.15, 0);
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
     Dispose all resources
     ------------------------------------------------------------------ */
  dispose() {
    this.stopRender();

    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }

    if (this.renderer) {
      // Dispose geometries, materials, textures
      (this._resources || []).forEach((resource) => {
        if (resource && typeof resource.dispose === 'function') {
          resource.dispose();
        }
      });
      this._resources = [];

      this.renderer.dispose();
      this.renderer = null;
    }

    this.scene = null;
    this.camera = null;

    // Remove listeners
    if (this._removeListeners) {
      this._removeListeners();
      this._removeListeners = null;
    }
    this._onResize = null;
    this.openButton = null;
    this.canvasMount = null;
    this.hint = null;
  }

  /* ------------------------------------------------------------------
     Kill - public cleanup
     ------------------------------------------------------------------ */
  kill() {
    this.dispose();
    // Ensure scroll lock is released if the intro is still active
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');
    if (this.container) {
      this.container.remove();
    }
    this.opened = false;
  }
}

/* -----------------------------------------------------------------------
   Factory Function
   ----------------------------------------------------------------------- */
export function initIntroSection(container, options = {}) {
  const section = new IntroSection(container);
  section.options = options;
  section.init();
  return section;
}
