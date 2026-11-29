/* ==========================================================================
   Intro Section - 3D Envelope Intro with Ribbon Bow (Three.js)
   Page loads → envelope with tied white satin ribbon bow (idle bob)
   → bow auto-unties: loops collapse into knot & vanish,
     tails part (LEFT sweeps UP, RIGHT sweeps DOWN with flutter) & fade
   → envelope flap opens (hinge at top edge)
   → card rises out
   → scene fades/scales away, overlay removed, options.onOpened() fires
   Whole sequence AUTO-PLAYS on load (~0.9s after init); not click-gated.
   Click/Enter/Space on .intro__open = SKIP to end.
   ========================================================================== */

import * as THREE from 'three';
import { gsap } from 'gsap';
import {
  prefersReducedMotion,
  easings,
  durations,
} from '../lib/motion.js';
import { createRibbonBow } from '../lib/ribbonBow.js';
import {
  createEnvelopePaintedTexture,
  createCardPaintedTexture,
  createPaperTexture,
} from '../lib/paintedArt.js';

/* -----------------------------------------------------------------------
   Brand / Design Constants (mirror tokens.css)
   ----------------------------------------------------------------------- */
const BRAND_COLOR = 0xd63a5e; // --color-primary-500
const PAPER_COLOR = 0xf5efe7;
const INK_COLOR = 0x1c1917; // --color-secondary-900

const ENVELOPE_W = 2.6;
const ENVELOPE_H = 1.8;
const ENVELOPE_D = 0.18;
const FLAP_H = 1.05;

/* -----------------------------------------------------------------------
   Auto-Play Timeline Durations (seconds) - per plan table
   ----------------------------------------------------------------------- */
const SEQ = {
  idle: 1.0,          // Phase 0: tied bow, gentle bob
  loopsCollapse: 0.5, // Phase 1: loops collapse into knot & vanish (power2.in)
  tailsPart: 0.9,     // Phase 2: tails part left-UP / right-DOWN with flutter (elastic/back out)
  tailsFade: 0.4,     // Phase 3: tails fade/drift off
  flapOpen: 1.2,      // Phase 4: flap opens (back.out(1.2), hinge at top)
  cardRise: 1.0,      // Phase 5: card rises (back.out(1.4))
  sceneFade: 0.7,     // Phase 6: scene scale-down/fade → finish()
  autoStartDelay: 0.9, // Delay before auto-play begins
};

// Total ≈ 5.7s (close to target 5.5s)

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

    // Scene objects
    this.envelopeGroup = null;
    this.flapGroup = null;
    this.cardMesh = null;
    this.groundMesh = null;
    this.ribbonBow = null; // RibbonBow instance

    // Animation
    this.timeline = null;
    this.autoStartTimeout = null;

    // Input state
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);
    this.hasHoverCapability = false;

    // Reduced motion / WebGL support
    this.isReducedMotion = false;
    this.webglAvailable = true;
    this.opened = false; // idempotent guard for open()/finish()

    // Idle animation state
    this.idleTime = 0;
  }

  /* -----------------------------------------------------------------------
     Init
     ---------------------------------------------------------------------- */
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

    // Click / Enter / Space on the button = SKIP intro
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

    // Auto-start the sequence after a brief delay
    this.autoStartTimeout = setTimeout(() => {
      if (!this.opened && this.renderer) {
        this.playSequence();
      }
    }, SEQ.autoStartDelay * 1000);
  }

  cacheElements() {
    this.canvasMount = this.container.querySelector('.intro__canvas');
    this.openButton = this.container.querySelector('.intro__open');
    this.hint = this.container.querySelector('.intro__hint');
  }

  /* -----------------------------------------------------------------------
     Skip intro (reduced motion / no WebGL) - page content visible immediately
     ---------------------------------------------------------------------- */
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

  /* -----------------------------------------------------------------------
     Three.js Setup
     ---------------------------------------------------------------------- */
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

  /* -----------------------------------------------------------------------
     Scene Build
     ---------------------------------------------------------------------- */
  buildScene() {
    // ---- Textures ----
    const paperTexture = createPaperTexture();           // back, seams, flap back
    const envelopePaintedTexture = createEnvelopePaintedTexture(); // front pocket (Amalfi coast)
    const cardPaintedTexture = createCardPaintedTexture();         // invitation card

    // ---- Materials ----
    const paperMaterial = new THREE.MeshStandardMaterial({
      map: paperTexture,
      color: PAPER_COLOR,
      roughness: 0.85,
      metalness: 0.05,
      flatShading: false,
    });

    const envelopeFrontMaterial = new THREE.MeshStandardMaterial({
      map: envelopePaintedTexture,
      color: 0xffffff, // texture has full color
      roughness: 0.8,
      metalness: 0.02,
    });

    const flapMaterial = new THREE.MeshStandardMaterial({
      map: paperTexture, // flap back uses paper texture
      color: PAPER_COLOR,
      roughness: 0.85,
      metalness: 0.05,
      side: THREE.DoubleSide, // visible when swung past 90°
    });

    const cardMaterial = new THREE.MeshStandardMaterial({
      map: cardPaintedTexture,
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const seamMat = new THREE.MeshStandardMaterial({
      color: 0x3e2e26,
      roughness: 1,
      metalness: 0,
    });

    // ---- Lights ----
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

    // Shadow ground plane
    const groundGeo = new THREE.PlaneGeometry(14, 14);
    this.groundMesh = new THREE.Mesh(
      groundGeo,
      new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.18, transparent: true })
    );
    this.groundMesh.rotation.x = -Math.PI / 2;
    this.groundMesh.position.y = -ENVELOPE_H / 2 - 0.02;
    this.groundMesh.receiveShadow = true;
    this.scene.add(this.groundMesh);

    // ---- Envelope Group (bobs idle) ----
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

    // Front pocket (painted Amalfi coast) - slightly smaller than back
    const pocketGeo = new THREE.PlaneGeometry(ENVELOPE_W * 0.94, ENVELOPE_H * 0.94);
    const pocket = new THREE.Mesh(pocketGeo, envelopeFrontMaterial);
    pocket.position.z = ENVELOPE_D / 2 + 0.02;
    pocket.castShadow = true;
    pocket.receiveShadow = true;
    this.envelopeGroup.add(pocket);

    // Envelope seams (triangle fold lines) as thin planes along diagonal edges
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

    // ---- Flap Group - origin at hinge (top edge), rotation.x swings it ----
    this.flapGroup = new THREE.Group();
    // Flap hinge is at the top edge of the envelope (y = ENVELOPE_H / 2)
    // The flap extends downward from the hinge, so its center is at -FLAP_H / 2
    this.flapGroup.position.set(0, ENVELOPE_H / 2, ENVELOPE_D / 2 + 0.022);
    this.envelopeGroup.add(this.flapGroup);

    const flapGeo = new THREE.PlaneGeometry(ENVELOPE_W * 0.96, FLAP_H);
    const flap = new THREE.Mesh(flapGeo, flapMaterial);
    // Flap mesh center at -FLAP_H/2 so top edge is at y=0 (the hinge)
    flap.position.y = -FLAP_H / 2;
    flap.castShadow = true;
    flap.receiveShadow = true;
    this.flapGroup.add(flap);

    // ---- Ribbon Bow (centered on the flap) ----
    this.ribbonBow = createRibbonBow();
    // Position bow at the center of the flap (flap center is at y = -FLAP_H/2 in flapGroup coords)
    // The bow group's local origin is at its center, so place it at the flap's visual center
    this.ribbonBow.group.position.set(0, -FLAP_H / 2, 0.06); // slightly above flap surface
    this.flapGroup.add(this.ribbonBow.group);

    // ---- Card / Letter - rises out of the envelope ----
    const cardGeo = new THREE.BoxGeometry(ENVELOPE_W * 0.82, ENVELOPE_H * 0.82, 0.05);
    this.cardMesh = new THREE.Mesh(cardGeo, cardMaterial);
    // Start inside envelope, just below the pocket
    this.cardMesh.position.set(0, -ENVELOPE_H / 2 + 0.1, ENVELOPE_D / 2 + 0.03);
    this.cardMesh.castShadow = true;
    this.cardMesh.receiveShadow = true;
    this.envelopeGroup.add(this.cardMesh);

    // Store textures/materials/geometries for disposal
    this._resources = [
      paperTexture,
      envelopePaintedTexture,
      cardPaintedTexture,
      paperMaterial,
      envelopeFrontMaterial,
      flapMaterial,
      cardMaterial,
      seamMat,
      groundGeo,
      backGeo,
      pocketGeo,
      seamGeoL,
      seamGeoR,
      flapGeo,
      cardGeo,
      // Ribbon bow resources will be added after build
    ];

    // Add ribbon bow resources
    if (this.ribbonBow) {
      const bowMeshes = this.ribbonBow.getMeshes();
      Object.values(bowMeshes).forEach((mesh) => {
        if (mesh.geometry) this._resources.push(mesh.geometry);
        if (mesh.material) this._resources.push(mesh.material);
      });
      if (this.ribbonBow.material) this._resources.push(this.ribbonBow.material);
    }
  }

  /* -----------------------------------------------------------------------
     Input - Mouse Parallax (hover capable only)
     ---------------------------------------------------------------------- */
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

  /* -----------------------------------------------------------------------
     Auto-Play Sequence (GSAP timeline over three.js object props)
     Phases per plan:
     0. Idle (handled in render loop)
     1. Loops collapse into knot & vanish (~0.5s, power2.in)
     2. Tails part: left UP, right DOWN with flutter (~0.9s, elastic/back out)
     3. Tails fade/drift off (~0.4s)
     4. Bands fade out (~0.3s, overlaps with flap)
     5. Flap opens (hinge top, rotates back past 90°) (~1.2s, back.out(1.2))
     6. Card rises out of envelope (~1.0s, back.out(1.4))
     7. Scene scales down + fades (~0.7s) → finish()
     ---------------------------------------------------------------------- */
  playSequence() {
    if (this.opened || !this.renderer) return;

    const bowMeshes = this.ribbonBow.getMeshes();
    const { leftLoop, rightLoop, knot, leftTail, rightTail, horizontalBand, verticalBand } = bowMeshes;

    // Clear any pending auto-start
    if (this.autoStartTimeout) {
      clearTimeout(this.autoStartTimeout);
      this.autoStartTimeout = null;
    }

    const tl = gsap.timeline({
      defaults: { ease: easings.power2.inOut },
      onComplete: () => this.finish(),
    });

    // Phase 1: Loops collapse into knot & vanish (~0.5s, power2.in)
    // Scale loops down to 0, rotate them into the knot, fade knot slightly
    tl.to(
      leftLoop.scale,
      { x: 0.01, y: 0.01, z: 0.01, duration: SEQ.loopsCollapse, ease: easings.power2.in },
      0
    );
    tl.to(
      rightLoop.scale,
      { x: 0.01, y: 0.01, z: 0.01, duration: SEQ.loopsCollapse, ease: easings.power2.in },
      0
    );
    // Loops also rotate slightly as they collapse
    tl.to(
      leftLoop.rotation,
      { z: -0.5, x: 0.3, duration: SEQ.loopsCollapse, ease: easings.power2.in },
      0
    );
    tl.to(
      rightLoop.rotation,
      { z: 0.5, x: 0.3, duration: SEQ.loopsCollapse, ease: easings.power2.in },
      0
    );
    // Knot pulses slightly as loops merge
    tl.to(
      knot.scale,
      { x: 1.3, y: 1.3, z: 1.3, duration: SEQ.loopsCollapse * 0.5, ease: 'power1.out', yoyo: true, repeat: 1 },
      0
    );

    // Phase 2: Tails part - left UP, right DOWN with flutter (~0.9s, elastic/back out)
    const tailPartDelay = SEQ.loopsCollapse * 0.3; // slight overlap
    const flutterDur = SEQ.tailsPart;

    // Left tail: sweeps UP and LEFT with flutter
    tl.to(
      leftTail.position,
      {
        x: -0.9,
        y: 0.7,
        z: 0.6,
        duration: flutterDur,
        ease: 'elastic.out(1, 0.4)',
      },
      tailPartDelay
    );
    tl.to(
      leftTail.rotation,
      {
        z: -0.8,
        x: 0.3,
        duration: flutterDur,
        ease: 'back.out(1.5)',
      },
      tailPartDelay
    );

    // Right tail: sweeps DOWN and RIGHT with flutter
    tl.to(
      rightTail.position,
      {
        x: 0.9,
        y: -0.9,
        z: 0.6,
        duration: flutterDur,
        ease: 'elastic.out(1, 0.4)',
      },
      tailPartDelay
    );
    tl.to(
      rightTail.rotation,
      {
        z: 0.8,
        x: -0.3,
        duration: flutterDur,
        ease: 'back.out(1.5)',
      },
      tailPartDelay
    );

    // Knot shrinks and fades as tails depart
    tl.to(
      knot.scale,
      { x: 0.01, y: 0.01, z: 0.01, duration: SEQ.tailsPart * 0.6, ease: easings.power2.in },
      tailPartDelay + SEQ.tailsPart * 0.2
    );
    tl.to(
      knot.material,
      { opacity: 0, duration: SEQ.tailsPart * 0.4, ease: easings.power2.in },
      tailPartDelay + SEQ.tailsPart * 0.5
    );

    // Phase 3: Tails fade/drift off (~0.4s)
    const tailFadeStart = tailPartDelay + SEQ.tailsPart * 0.7;
    tl.to(
      leftTail.position,
      { x: -1.3, y: 1.1, z: 0.9, duration: SEQ.tailsFade, ease: easings.power2.out },
      tailFadeStart
    );
    tl.to(
      rightTail.position,
      { x: 1.3, y: -1.3, z: 0.9, duration: SEQ.tailsFade, ease: easings.power2.out },
      tailFadeStart
    );
    tl.to(
      leftTail.material,
      { opacity: 0, duration: SEQ.tailsFade, ease: easings.power2.in },
      tailFadeStart
    );
    tl.to(
      rightTail.material,
      { opacity: 0, duration: SEQ.tailsFade, ease: easings.power2.in },
      tailFadeStart
    );

    // Phase 4: Bands fade out (horizontal & vertical ribbon bands)
    const bandFadeStart = tailFadeStart + SEQ.tailsFade * 0.5;
    tl.to(
      [horizontalBand.material, verticalBand.material],
      { opacity: 0, duration: 0.35, ease: easings.power2.in },
      bandFadeStart
    );

    // Phase 5: Flap opens (hinge at top, rotates back past 90°) (~1.2s, back.out(1.2))
    const flapOpenStart = bandFadeStart + 0.15;
    tl.to(
      this.flapGroup.rotation,
      { x: -Math.PI * 1.1, duration: SEQ.flapOpen, ease: 'back.out(1.2)' },
      flapOpenStart
    );

    // Phase 6: Card rises out of envelope (~1.0s, back.out(1.4))
    const cardRiseStart = flapOpenStart + SEQ.flapOpen * 0.35;
    tl.to(
      this.cardMesh.position,
      {
        y: 0.55,
        z: ENVELOPE_D / 2 + 0.15,
        duration: SEQ.cardRise,
        ease: 'back.out(1.4)',
      },
      cardRiseStart
    );

    // Phase 7: Scene scales down + fades (~0.7s) → finish()
    const sceneFadeStart = cardRiseStart + SEQ.cardRise * 0.6;
    tl.to(
      this.envelopeGroup.scale,
      { x: 0.5, y: 0.5, z: 0.5, duration: SEQ.sceneFade, ease: easings.power2.in },
      sceneFadeStart
    );
    tl.to(
      this.envelopeGroup.position,
      { y: -0.8, duration: SEQ.sceneFade, ease: easings.power2.in },
      sceneFadeStart
    );
    tl.to(
      this.camera.position,
      { z: 7, duration: SEQ.sceneFade, ease: easings.power2.in },
      sceneFadeStart
    );
    // Fade out envelope group (opacity via material opacity would need transparent materials)
    // Instead we scale down and move away - the finish() will hide the overlay

    this.timeline = tl;
  }

  /* -----------------------------------------------------------------------
     Open / Skip - jumps to end immediately (idempotent via this.opened)
     ---------------------------------------------------------------------- */
  open() {
    if (this.opened || !this.renderer) return;
    this.opened = true;

    // Clear auto-start timeout if still pending
    if (this.autoStartTimeout) {
      clearTimeout(this.autoStartTimeout);
      this.autoStartTimeout = null;
    }

    // If timeline is running, kill it and jump to finish
    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }

    // Lock body scroll (already locked during idle, but ensure)
    document.documentElement.classList.add('intro-locked');
    document.body.classList.add('intro-locked');

    // Fast-forward to end state instantly
    this.finish();
  }

  /* -----------------------------------------------------------------------
     Finish: hide overlay, unlock scroll, dispose, hand off to main.js
     ---------------------------------------------------------------------- */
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

  /* -----------------------------------------------------------------------
     Idle Render Loop (floating bob + mouse parallax)
     Runs until playSequence() starts the timeline
     ---------------------------------------------------------------------- */
  render() {
    if (!this.renderer || !this.camera || !this.scene) return;

    const time = performance.now() * 0.001;
    this.idleTime = time;

    // Gentle floating bob (only if not yet opened/animating)
    if (!this.opened && this.envelopeGroup) {
      const bobY = Math.sin(time * 1.2) * 0.035;
      this.envelopeGroup.position.y = bobY;
      // Subtle tilt
      this.envelopeGroup.rotation.z = Math.sin(time * 0.8) * 0.015;

      // Gentle bow sway (subtle rotation on the bow group)
      if (this.ribbonBow && this.ribbonBow.group) {
        this.ribbonBow.group.rotation.z = Math.sin(time * 0.9) * 0.02;
        this.ribbonBow.group.rotation.y = Math.sin(time * 1.1) * 0.015;
      }
    }

    // Camera parallax following mouse (lerped)
    if (this.hasHoverCapability && !this.opened) {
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

  /* -----------------------------------------------------------------------
     Dispose all resources
     ---------------------------------------------------------------------- */
  dispose() {
    this.stopRender();

    if (this.timeline) {
      this.timeline.kill();
      this.timeline = null;
    }

    if (this.autoStartTimeout) {
      clearTimeout(this.autoStartTimeout);
      this.autoStartTimeout = null;
    }

    if (this.renderer) {
      // Dispose geometries, materials, textures
      (this._resources || []).forEach((resource) => {
        if (resource && typeof resource.dispose === 'function') {
          resource.dispose();
        }
      });
      this._resources = [];

      // Dispose ribbon bow separately
      if (this.ribbonBow) {
        this.ribbonBow.dispose();
        this.ribbonBow = null;
      }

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

  /* -----------------------------------------------------------------------
     Kill - public cleanup
     ---------------------------------------------------------------------- */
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
   ---------------------------------------------------------------------- */
export function initIntroSection(container, options = {}) {
  const section = new IntroSection(container);
  section.options = options;
  section.init();
  return section;
}