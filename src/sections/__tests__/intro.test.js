import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* -----------------------------------------------------------------------
   Mock three.js (jsdom has no WebGL). WebGLRenderer always succeeds so the
   rendering path can be exercised; reduced-motion tests skip before setupThree
   via matchMedia instead.
   ----------------------------------------------------------------------- */
vi.mock('three', () => {
  const actualEventTarget = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
  return {
    __esModule: true,
    default: {},
    WebGLRenderer: vi.fn(() => ({
      setPixelRatio: vi.fn(),
      setSize: vi.fn(),
      shadowMap: { enabled: false, type: null },
      outputColorSpace: null,
      toneMapping: null,
      toneMappingExposure: 1,
      domElement: document.createElement('canvas'),
      render: vi.fn(),
      dispose: vi.fn(),
    })),
    PerspectiveCamera: vi.fn(() => ({
      position: { set: vi.fn() },
      lookAt: vi.fn(),
      aspect: 1,
      updateProjectionMatrix: vi.fn(),
    })),
    Scene: vi.fn(() => ({ add: vi.fn(), remove: vi.fn() })),
    HemisphereLight: vi.fn(() => ({ position: { set: vi.fn() } })),
    DirectionalLight: vi.fn(() => ({
      position: { set: vi.fn() },
      castShadow: true,
      shadow: { mapSize: { set: vi.fn() }, camera: { near: 0, far: 0, left: 0, right: 0, top: 0, bottom: 0 } },
    })),
    PointLight: vi.fn(() => ({ position: { set: vi.fn() } })),
    Mesh: vi.fn(() => ({
      position: { set: vi.fn(), x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { set: vi.fn(), x: 1, y: 1, z: 1 },
      castShadow: true,
      receiveShadow: true,
      attach: vi.fn(),
      material: { opacity: 1 },
    })),
    Group: vi.fn(() => ({ position: { set: vi.fn(), x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, add: vi.fn(), attach: vi.fn() })),
    PlaneGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}) })),
    CylinderGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}) })),
    BoxGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}) })),
    TorusGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}) })),
    TubeGeometry: vi.fn(() => ({ rotateX: vi.fn(), clone: vi.fn().mockReturnValue({}) })),
    MeshStandardMaterial: vi.fn(() => ({
      clone: vi.fn().mockReturnValue({ side: null, dispose: vi.fn() }),
      dispose: vi.fn(),
    })),
    MeshPhysicalMaterial: vi.fn(() => ({ dispose: vi.fn() })),
    ShadowMaterial: vi.fn(() => ({ dispose: vi.fn() })),
    CanvasTexture: vi.fn(() => ({ dispose: vi.fn() })),
    CatmullRomCurve3: vi.fn(() => ({})),
    Vector2: class {
      constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
      }
      set(x, y) {
        this.x = x;
        this.y = y;
      }
      lerp(v, t) {
        this.x += (v.x - this.x) * t;
        this.y += (v.y - this.y) * t;
        return this;
      }
    },
    RepeatWrapping: 'repeat',
    ClampToEdgeWrapping: 'clamp',
    SRGBColorSpace: 'srgb',
    ACESFilmicToneMapping: 'aces',
    PCFSoftShadowMap: 'pcfsoft',
    DoubleSide: 2,
    LinearMipmapLinearFilter: 'linear-mipmap-linear',
    LinearFilter: 'linear',
  };
});

vi.mock('gsap', () => {
  const mockTweens = [];
  const createMockTween = (target, vars) => {
    const tween = {
      target,
      vars,
      then: vi.fn(),
    };
    mockTweens.push(tween);
    return tween;
  };

  const tl = {
    _callbacks: {},
    _tweens: mockTweens,
    to: vi.fn((target, vars) => {
      createMockTween(target, vars);
      return tl;
    }),
    defaults: vi.fn().mockReturnThis(),
    kill: vi.fn(),
    progress: vi.fn(),
    eventCallback: vi.fn((type, cb) => {
      if (cb !== undefined) {
        tl._callbacks[type] = cb;
      }
      return tl._callbacks[type];
    }),
  };
  const mockTimeline = vi.fn((vars) => {
    if (vars && vars.onComplete) {
      tl._callbacks.onComplete = vars.onComplete;
    }
    return tl;
  });

  // Expose mockTweens for assertions
  mockTimeline.getTweens = () => mockTweens;
  mockTimeline.resetTweens = () => { mockTweens.length = 0; };

  return {
    __esModule: true,
    default: { timeline: mockTimeline, registerPlugin: vi.fn() },
    gsap: { timeline: mockTimeline, registerPlugin: vi.fn() },
  };
});

// Mock canvas 2D context (jsdom returns null for getContext('2d'))
HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
  fillStyle: '',
  fillRect: vi.fn(),
  strokeStyle: '',
  lineWidth: 0,
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  strokeRect: vi.fn(),
  font: '',
  textAlign: '',
  textBaseline: '',
  fillText: vi.fn(),
  measureText: vi.fn(() => ({ width: 0 })),
  createLinearGradient: vi.fn(() => ({
    addColorStop: vi.fn(),
  })),
  createRadialGradient: vi.fn(() => ({
    addColorStop: vi.fn(),
  })),
  arc: vi.fn(),
  ellipse: vi.fn(),
  closePath: vi.fn(),
  translate: vi.fn(),
  scale: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  quadraticCurveTo: vi.fn(),
  setLineDash: vi.fn(),
}));

// Mock ribbonBow module
vi.mock('../../lib/ribbonBow.js', () => {
  const createMockMesh = (overrides = {}) => ({
    position: { set: vi.fn(), x: 0, y: 0, z: 0, ...overrides.position },
    rotation: { x: 0, y: 0, z: 0, ...overrides.rotation },
    scale: { set: vi.fn(), x: 1, y: 1, z: 1, ...overrides.scale },
    material: { opacity: 1, ...overrides.material },
    geometry: { dispose: vi.fn() },
    castShadow: true,
    receiveShadow: true,
  });

  const mockGroup = {
    add: vi.fn(),
    position: { set: vi.fn(), x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    clear: vi.fn(),
    name: 'RibbonBow',
  };

  const mockMeshes = {
    leftLoop: createMockMesh(),
    rightLoop: createMockMesh(),
    knot: createMockMesh(),
    leftTail: createMockMesh(),
    rightTail: createMockMesh(),
    horizontalBand: createMockMesh(),
    verticalBand: createMockMesh(),
  };

  const mockMaterial = { dispose: vi.fn() };

  return {
    __esModule: true,
    createRibbonBow: vi.fn(() => ({
      group: mockGroup,
      getMeshes: () => mockMeshes,
      dispose: vi.fn(),
      material: mockMaterial,
    })),
    RibbonBow: vi.fn(),
  };
});

// Mock paintedArt module
vi.mock('../../lib/paintedArt.js', () => ({
  __esModule: true,
  createEnvelopePaintedTexture: vi.fn(() => ({ dispose: vi.fn() })),
  createCardPaintedTexture: vi.fn(() => ({ dispose: vi.fn() })),
  createPaperTexture: vi.fn(() => ({ dispose: vi.fn() })),
  createSealBumpTexture: vi.fn(() => ({ dispose: vi.fn() })),
}));

import { initIntroSection } from '../intro.js';

function buildIntroContainer() {
  const container = document.createElement('div');
  container.className = 'intro';
  container.innerHTML = `
    <canvas class="intro__canvas"></canvas>
    <button type="button" class="intro__open" aria-label="Skip the intro">Skip the intro</button>
    <p class="intro__hint">Tap anywhere to skip</p>
  `;
  document.body.appendChild(container);
  return container;
}

function reducedMotionMatchMedia() {
  return vi.fn((query) => ({
    matches: query === '(prefers-reduced-motion: reduce)',
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function normalMatchMedia() {
  return vi.fn(() => ({
    matches: false,
    media: '',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe('IntroSection (3D envelope with ribbon bow)', () => {
  let container;

  beforeEach(() => {
    vi.clearAllMocks();
    window.matchMedia = normalMatchMedia();
    vi.useFakeTimers();
  });

  afterEach(() => {
    document.body.innerHTML = '';
    container = null;
    vi.useRealTimers();
  });

  describe('reduced motion fallback', () => {
    it('hides overlay and calls onOpened without creating a renderer', () => {
      window.matchMedia = reducedMotionMatchMedia();

      const onOpened = vi.fn();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened });

      // Overlay hidden immediately
      expect(container.style.display).toBe('none');
      // onOpened called (hands off to hero entrance)
      expect(onOpened).toHaveBeenCalledTimes(1);
      // No renderer created (WebGL skipped due to reduced motion)
      expect(section.webglAvailable).toBe(false);
    });

    it('does not leave body scroll locked', () => {
      window.matchMedia = reducedMotionMatchMedia();

      const onOpened = vi.fn();
      container = buildIntroContainer();

      initIntroSection(container, { onOpened });

      expect(document.documentElement.classList.contains('intro-locked')).toBe(false);
      expect(document.body.classList.contains('intro-locked')).toBe(false);
    });
  });

  describe('normal path (WebGL rendering path)', () => {
    beforeEach(() => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();
    });

    it('reveals overlay, locks scroll, and focuses the open button on init', () => {
      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      expect(container.classList.contains('intro--active')).toBe(true);
      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);
      expect(document.body.classList.contains('intro-locked')).toBe(true);
      expect(document.activeElement).toBe(container.querySelector('.intro__open'));
      expect(section.webglAvailable).toBe(true);
      expect(section.renderer).toBeTruthy();
      expect(section.ribbonBow).toBeTruthy();
    });

    it('creates ribbon bow with all expected mesh components', () => {
      const section = initIntroSection(container, { onOpened: vi.fn() });

      expect(section.ribbonBow).toBeTruthy();
      expect(section.ribbonBow.getMeshes).toBeDefined();
      const meshes = section.ribbonBow.getMeshes();
      expect(meshes.leftLoop).toBeDefined();
      expect(meshes.rightLoop).toBeDefined();
      expect(meshes.knot).toBeDefined();
      expect(meshes.leftTail).toBeDefined();
      expect(meshes.rightTail).toBeDefined();
      expect(meshes.horizontalBand).toBeDefined();
      expect(meshes.verticalBand).toBeDefined();
    });
  });

  describe('AUTO-START: playSequence begins after autoStartDelay', () => {
    it('advances timers past autoStartDelay and playSequence runs (timeline created)', async () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened: vi.fn() });

      // Initially no timeline (idle phase)
      expect(section.timeline).toBeNull();

      // Advance past autoStartDelay (0.9s = 900ms)
      vi.advanceTimersByTime(1000);

      // playSequence should have been called, creating a timeline
      expect(section.timeline).toBeTruthy();
      // gsap.timeline should have been called
      const { gsap } = await import('gsap');
      expect(gsap.timeline).toHaveBeenCalled();
    });

    it('does NOT auto-start if reduced motion', () => {
      window.matchMedia = reducedMotionMatchMedia();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened: vi.fn() });

      vi.advanceTimersByTime(1000);

      expect(section.timeline).toBeNull();
    });
  });

  describe('SEQUENCE SHAPE: playSequence creates correct GSAP tweens', () => {
    let section;
    let gsap;

    beforeEach(async () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();
      section = initIntroSection(container, { onOpened: vi.fn() });

      // Advance to trigger auto-start
      vi.advanceTimersByTime(1000);

      // Get gsap mock
      gsap = (await import('gsap')).gsap;
      // Reset tweens tracking
      gsap.timeline.getTweens().length = 0;
      // Re-run playSequence to capture tweens (since it was already called)
      section.playSequence();
    });

    it('targets leftTail.position with positive y (UP) and rightTail.position with negative y (DOWN)', () => {
      const tweens = gsap.timeline.getTweens();

      // Find tweens targeting leftTail.position and rightTail.position
      const leftTailPosTweens = tweens.filter(t =>
        t.target === section.ribbonBow.getMeshes().leftTail.position
      );
      const rightTailPosTweens = tweens.filter(t =>
        t.target === section.ribbonBow.getMeshes().rightTail.position
      );

      expect(leftTailPosTweens.length).toBeGreaterThan(0);
      expect(rightTailPosTweens.length).toBeGreaterThan(0);

      // At least one tween should have positive y for left tail (UP)
      const leftTailUp = leftTailPosTweens.some(t => t.vars.y > 0);
      expect(leftTailUp).toBe(true);

      // At least one tween should have negative y for right tail (DOWN)
      const rightTailDown = rightTailPosTweens.some(t => t.vars.y < 0);
      expect(rightTailDown).toBe(true);
    });

    it('targets flapGroup.rotation with negative x (opens backward past 90°)', () => {
      const tweens = gsap.timeline.getTweens();

      const flapRotTweens = tweens.filter(t =>
        t.target === section.flapGroup.rotation
      );

      expect(flapRotTweens.length).toBeGreaterThan(0);

      // Should target negative x rotation (flap opens backward)
      const flapOpensBack = flapRotTweens.some(t => t.vars.x < 0);
      expect(flapOpensBack).toBe(true);
      // Should be around -PI * 1.1 (past 90°)
      const flapFullOpen = flapRotTweens.some(t => t.vars.x <= -Math.PI);
      expect(flapFullOpen).toBe(true);
    });

    it('timeline onComplete callback leads to finish()', () => {
      const onComplete = section.timeline.eventCallback('onComplete');
      expect(typeof onComplete).toBe('function');

      // Spy on finish
      const finishSpy = vi.spyOn(section, 'finish');

      // Call onComplete
      onComplete();

      expect(finishSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('SKIP: open() jumps to finish()', () => {
    it('open() while idle → finish(): container display none, scroll unlocked, onOpened called once', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      // Call open() while idle (before auto-start)
      section.open();

      expect(container.style.display).toBe('none');
      expect(document.documentElement.classList.contains('intro-locked')).toBe(false);
      expect(document.body.classList.contains('intro-locked')).toBe(false);
      expect(onOpened).toHaveBeenCalledTimes(1);
      expect(section.opened).toBe(true);
    });

    it('calling open() again is a no-op (onOpened still once)', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      section.open();
      section.open(); // second call

      expect(onOpened).toHaveBeenCalledTimes(1);
    });

    it('playSequence() after opened is a no-op', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      section.open(); // marks opened = true
      vi.advanceTimersByTime(1000); // would trigger auto-start

      // playSequence should not create a new timeline
      expect(section.timeline).toBeNull();
      expect(onOpened).toHaveBeenCalledTimes(1);
    });

    it('click on .intro__open triggers open()', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      const openButton = container.querySelector('.intro__open');
      openButton.click();
      expect(onOpened).toHaveBeenCalledTimes(1);
    });

    it('Enter key on .intro__open triggers open()', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      const openButton = container.querySelector('.intro__open');
      openButton.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      expect(onOpened).toHaveBeenCalledTimes(1);
    });

    it('Space key on .intro__open triggers open()', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      const openButton = container.querySelector('.intro__open');
      openButton.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      expect(onOpened).toHaveBeenCalledTimes(1);
    });
  });

  describe('finish() via timeline onComplete', () => {
    it('sets tabindex=-1 on #hero-title and focuses it', () => {
      // Add hero title to DOM
      const heroTitle = document.createElement('h1');
      heroTitle.id = 'hero-title';
      document.body.appendChild(heroTitle);

      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      // Trigger finish via timeline onComplete
      const onComplete = section.timeline?.eventCallback?.('onComplete') || (() => section.finish());
      section.playSequence(); // ensure timeline exists
      const complete = section.timeline.eventCallback('onComplete');
      complete();

      expect(heroTitle.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement.id).toBe('hero-title');
      expect(onOpened).toHaveBeenCalledTimes(1);
    });
  });

  describe('kill()', () => {
    it('releases scroll lock when called while idle', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const onOpened = vi.fn();
      const section = initIntroSection(container, { onOpened });

      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);

      section.kill();

      expect(document.documentElement.classList.contains('intro-locked')).toBe(false);
      expect(document.body.classList.contains('intro-locked')).toBe(false);
    });

    it('is safe to call twice', () => {
      window.matchMedia = normalMatchMedia();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened: vi.fn() });

      section.kill();
      expect(() => section.kill()).not.toThrow();
    });

    it('is safe to call on a skipped (reduced-motion) section', () => {
      window.matchMedia = reducedMotionMatchMedia();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened: vi.fn() });

      expect(() => section.kill()).not.toThrow();
    });
  });
});