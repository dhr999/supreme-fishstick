import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* -----------------------------------------------------------------------
   Mock three.js (jsdom has no WebGL). WebGLRenderer always succeeds so the
   rendering path can be exercised; reduced-motion tests skip before setupThree
   via matchMedia instead.
   ----------------------------------------------------------------------- */
vi.mock('three', () => {
  return {
    __esModule: true,
    default: {},
    WebGLRenderer: vi.fn(() => ({
      setPixelRatio: vi.fn(),
      getPixelRatio: vi.fn(() => 1),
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
      position: { set: vi.fn(), x: 0, y: 0, z: 0 },
      lookAt: vi.fn(),
      aspect: 1,
      updateProjectionMatrix: vi.fn(),
    })),
    Scene: vi.fn(() => ({ add: vi.fn(), remove: vi.fn(), background: null, environment: null, traverse: vi.fn() })),
    HemisphereLight: vi.fn(() => ({ position: { set: vi.fn() } })),
    DirectionalLight: vi.fn(() => ({
      position: { set: vi.fn() },
      castShadow: true,
      shadow: { mapSize: { set: vi.fn() }, camera: { near: 0, far: 0, left: 0, right: 0, top: 0, bottom: 0, updateProjectionMatrix: vi.fn() }, bias: 0, normalBias: 0, radius: 0 },
    })),
    PointLight: vi.fn(() => ({ position: { set: vi.fn() }, castShadow: false })),
    Mesh: vi.fn(() => ({
      position: { set: vi.fn(), x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      castShadow: true,
      receiveShadow: true,
      attach: vi.fn(),
      material: { opacity: 1, dispose: vi.fn() },
      geometry: { dispose: vi.fn() },
      name: '',
      userData: {},
      traverse: vi.fn(),
    })),
    Group: vi.fn(() => ({ 
      position: { set: vi.fn(), x: 0, y: 0, z: 0 }, 
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      add: vi.fn(), 
      attach: vi.fn(),
      traverse: vi.fn(),
      userData: {},
      name: '',
      getObjectByName: vi.fn(),
    })),
    PlaneGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}), dispose: vi.fn() })),
    CylinderGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}), dispose: vi.fn(), morphAttributes: {} })),
    BoxGeometry: vi.fn(() => ({ clone: vi.fn().mockReturnValue({}), dispose: vi.fn() })),
    ExtrudeGeometry: vi.fn(() => ({ translate: vi.fn(), dispose: vi.fn() })),
    Shape: vi.fn(() => ({ moveTo: vi.fn(), lineTo: vi.fn(), quadraticCurveTo: vi.fn(), closePath: vi.fn() })),
    MeshStandardMaterial: vi.fn(() => ({
      clone: vi.fn().mockReturnValue({ side: null, dispose: vi.fn() }),
      dispose: vi.fn(),
      userData: {},
    })),
    MeshPhysicalMaterial: vi.fn(() => ({ dispose: vi.fn(), userData: {} })),
    ShadowMaterial: vi.fn(() => ({ dispose: vi.fn() })),
    CanvasTexture: vi.fn(() => ({ wrapS: 0, wrapT: 0, colorSpace: '', needsUpdate: false, dispose: vi.fn() })),
    DataTexture: vi.fn(() => ({ dispose: vi.fn() })),
    RepeatWrapping: 1000,
    SRGBColorSpace: 'srgb',
    ACESFilmicToneMapping: 'aces',
    PCFSoftShadowMap: 1,
    DoubleSide: 2,
    Vector2: class {
      constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
      }
      set(x, y) { this.x = x; this.y = y; }
      lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; return this; }
    },
    Color: vi.fn(() => ({})),
    HDRLoader: vi.fn(() => ({ loadAsync: vi.fn().mockResolvedValue({ dispose: vi.fn() }) })),
    PMREMGenerator: vi.fn(() => ({ compileEquirectangularShader: vi.fn(), fromEquirectangular: vi.fn(() => ({ texture: {} })), dispose: vi.fn() })),
    EffectComposer: vi.fn(() => ({ addPass: vi.fn(), render: vi.fn(), setSize: vi.fn(), passes: [], dispose: vi.fn() })),
    RenderPass: vi.fn(),
    UnrealBloomPass: vi.fn(),
  };
});

vi.mock('gsap', () => {
  const tl = {
    _callbacks: {},
    to: vi.fn().mockReturnThis(),
    defaults: vi.fn().mockReturnThis(),
    kill: vi.fn(),
    progress: vi.fn(),
    eventCallback: vi.fn((type, cb) => {
      if (cb !== undefined) { tl._callbacks[type] = cb; }
      return tl._callbacks[type];
    }),
  };
  const mockTimeline = vi.fn((vars) => {
    if (vars && vars.onComplete) { tl._callbacks.onComplete = vars.onComplete; }
    return tl;
  });
  return {
    __esModule: true,
    default: { timeline: mockTimeline, registerPlugin: vi.fn() },
    gsap: { timeline: mockTimeline, registerPlugin: vi.fn() },
  };
});

vi.mock('gsap/CustomEase', () => ({
  __esModule: true,
  CustomEase: { create: vi.fn(), get: vi.fn(), getSVGData: vi.fn() },
}));

// Mock canvas 2D context (jsdom returns null for getContext('2d'))
HTMLCanvasElement.prototype.getContext = vi.fn((type) => {
  if (type === '2d') {
    return {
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
      scale: vi.fn(),
      clearRect: vi.fn(),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      arc: vi.fn(),
      closePath: vi.fn(),
    };
  }
  return null;
});

// Mock matchMedia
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

// Import after mocks
import { initIntroSection } from '../intro.js';

function buildIntroContainer() {
  const container = document.createElement('div');
  container.className = 'intro';
  container.innerHTML = `
    <canvas class="intro__canvas"></canvas>
    <button type="button" class="intro__open" aria-label="Open the invitation">Open the invitation</button>
    <p class="intro__hint">Tap to open</p>
  `;
  document.body.appendChild(container);
  return container;
}

describe('IntroSection (3D envelope)', () => {
  let container;

  beforeEach(() => {
    vi.clearAllMocks();
    window.matchMedia = normalMatchMedia();
    document.documentElement.classList.remove('intro-locked');
    document.body.classList.remove('intro-locked');
  });

  afterEach(() => {
    document.body.innerHTML = '';
    container = null;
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
      expect(onOpened).toHaveBeenCalled();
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

  describe('scroll lock (WebGL rendering path)', () => {
    it('locks scroll on init and unlocks on finish', () => {
      const onOpened = vi.fn();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened });

      // Overlay revealed + scroll locked while idle
      expect(container.classList.contains('intro--active')).toBe(true);
      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);
      expect(document.body.classList.contains('intro-locked')).toBe(true);

      // Opening keeps the lock; finish() removes it
      section.open();
      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);
      expect(document.body.classList.contains('intro-locked')).toBe(true);

      // Manually run the timeline onComplete to reach finish()
      const onComplete = section.openTimeline?.eventCallback?.('onComplete') || section.timeline?.eventCallback?.('onComplete');
      if (onComplete) onComplete();
      expect(container.style.display).toBe('none');
      expect(document.documentElement.classList.contains('intro-locked')).toBe(false);
      expect(document.body.classList.contains('intro-locked')).toBe(false);
      expect(onOpened).toHaveBeenCalled();
    });

    it('does not leak the lock when kill() is called while idle', () => {
      const onOpened = vi.fn();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened });
      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);

      section.kill();
      expect(document.documentElement.classList.contains('intro-locked')).toBe(false);
      expect(document.body.classList.contains('intro-locked')).toBe(false);
    });
  });

  describe('kill()', () => {
    it('is safe to call on a skipped (reduced-motion) section', () => {
      window.matchMedia = reducedMotionMatchMedia();

      const onOpened = vi.fn();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened });
      expect(() => section.kill()).not.toThrow();
    });

    it('is safe to call twice', () => {
      window.matchMedia = reducedMotionMatchMedia();

      container = buildIntroContainer();
      const section = initIntroSection(container, { onOpened: vi.fn() });
      section.kill();
      expect(() => section.kill()).not.toThrow();
    });
  });

  describe('focus management', () => {
    it('focuses the open button after init when overlay is active', () => {
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened: vi.fn() });

      expect(container.classList.contains('intro--active')).toBe(true);
      expect(document.activeElement).toBe(container.querySelector('.intro__open'));
    });

    it('does not focus the open button in reduced motion (overlay hidden)', () => {
      window.matchMedia = reducedMotionMatchMedia();

      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened: vi.fn() });

      expect(container.style.display).toBe('none');
      expect(document.activeElement).not.toBe(container.querySelector('.intro__open'));
    });

    it('sets tabindex=-1 on hero title and focuses it after finish()', () => {
      // Add a hero title to the document
      const heroTitle = document.createElement('h1');
      heroTitle.id = 'hero-title';
      document.body.appendChild(heroTitle);

      container = buildIntroContainer();
      const section = initIntroSection(container, { onOpened: vi.fn() });

      // Open the envelope and run finish() via the timeline onComplete
      section.open();
      const onComplete = section.openTimeline?.eventCallback?.('onComplete') || section.timeline?.eventCallback?.('onComplete');
      if (onComplete) onComplete();

      expect(heroTitle.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement.id).toBe('hero-title');
    });
  });
});