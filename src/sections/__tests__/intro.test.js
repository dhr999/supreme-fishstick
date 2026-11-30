import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* -----------------------------------------------------------------------
   Mock the heavy scene modules. The lifecycle tests do not need real
   geometry/texture generation; they exercise init, open, finish, skip and
   cleanup behaviour.
   ----------------------------------------------------------------------- */
vi.mock('../../lib/envelope/textures.js', () => {
  const makeTexture = () => ({
    dispose: vi.fn(),
    needsUpdate: false,
    repeat: { set: vi.fn() },
    offset: { set: vi.fn() },
    center: { set: vi.fn() },
    clone: vi.fn(() => makeTexture()),
  });

  return {
    createPaperTextures: () => ({
      map: makeTexture(),
      bumpMap: makeTexture(),
      roughnessMap: makeTexture(),
    }),
    createLiningTexture: () => makeTexture(),
    createCardTextures: () => ({ map: makeTexture(), bumpMap: makeTexture() }),
    createSealTextures: () => ({ map: makeTexture(), bumpMap: makeTexture() }),
    createEnvironmentTexture: () => ({ texture: {}, dispose: vi.fn() }),
    createContactShadowTexture: () => makeTexture(),
  };
});

vi.mock('../../lib/envelope/buildEnvelope.js', () => {
  const makeNode = () => ({
    position: {
      x: 0,
      y: 0,
      z: 0,
      set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
      },
    },
    rotation: {
      x: 0,
      y: 0,
      z: 0,
      set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
      },
    },
    scale: {
      x: 1,
      y: 1,
      z: 1,
      set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
      },
      setScalar(value) {
        this.x = value;
        this.y = value;
        this.z = value;
      },
    },
    visible: true,
    add: vi.fn(),
    attach: vi.fn(),
    traverse: vi.fn(),
  });

  return {
    ENVELOPE: {
      width: 2.8,
      height: 1.95,
      flapLength: 1.28,
      flapDepth: 0.014,
      layers: { topFlap: 0.08 },
    },
    buildEnvelope: vi.fn(() => ({
      group: makeNode(),
      flapGroup: makeNode(),
      cardGroup: makeNode(),
      sealGroup: makeNode(),
      sealIntact: makeNode(),
      sealHalves: [makeNode(), makeNode()],
      crumbs: [makeNode(), makeNode()],
      extraTextures: [],
      materials: {},
    })),
  };
});

/* -----------------------------------------------------------------------
   Minimal Three.js surface used by intro.js.
   ----------------------------------------------------------------------- */
vi.mock('three', () => {
  class Vector2 {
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
  }

  const makeVector3 = (x = 0, y = 0, z = 0) => ({
    x,
    y,
    z,
    set(nx, ny, nz) {
      this.x = nx;
      this.y = ny;
      this.z = nz;
    },
    copy(v) {
      this.x = v.x;
      this.y = v.y;
      this.z = v.z;
      return this;
    },
    clone() {
      return makeVector3(this.x, this.y, this.z);
    },
  });

  class Scene {
    constructor() {
      this.add = vi.fn();
      this.remove = vi.fn();
      this.traverse = vi.fn();
      this.environment = null;
      this.background = null;
    }
  }

  class PerspectiveCamera {
    constructor() {
      this.position = makeVector3();
      this.lookAt = vi.fn();
      this.aspect = 1;
      this.updateProjectionMatrix = vi.fn();
    }
  }

  class WebGLRenderer {
    constructor() {
      this.setPixelRatio = vi.fn();
      this.setSize = vi.fn();
      this.setClearColor = vi.fn();
      this.render = vi.fn();
      this.dispose = vi.fn();
      this.domElement = document.createElement('canvas');
      this.shadowMap = { enabled: false, type: null };
      this.outputColorSpace = null;
      this.toneMapping = null;
      this.toneMappingExposure = 1;
      this.capabilities = { getMaxAnisotropy: vi.fn(() => 1) };
    }
  }

  class Mesh {
    constructor(geometry, material) {
      this.geometry = geometry;
      this.material = material;
      this.position = makeVector3();
      this.rotation = { x: 0, y: 0, z: 0 };
      this.scale = makeVector3(1, 1, 1);
      this.castShadow = false;
      this.receiveShadow = false;
    }
  }

  class Group extends Mesh {}

  class HemisphereLight {
    constructor() {
      this.position = makeVector3();
    }
  }

  class DirectionalLight {
    constructor() {
      this.position = makeVector3();
      this.target = { position: makeVector3() };
      this.castShadow = false;
      this.shadow = {
        mapSize: { set: vi.fn() },
        camera: {},
        bias: 0,
        normalBias: 0,
        radius: 0,
      };
    }
  }

  class Material {
    constructor() {
      this.dispose = vi.fn();
    }
    clone() {
      return new this.constructor();
    }
  }

  class Geometry {
    constructor() {
      this.dispose = vi.fn();
    }
    clone() {
      return new this.constructor();
    }
  }

  return {
    __esModule: true,
    default: {},
    Vector2,
    Vector3: function Vector3(x, y, z) {
      return makeVector3(x, y, z);
    },
    Scene,
    PerspectiveCamera,
    WebGLRenderer,
    Mesh,
    Group,
    HemisphereLight,
    DirectionalLight,
    ShadowMaterial: class ShadowMaterial extends Material {},
    MeshBasicMaterial: class MeshBasicMaterial extends Material {},
    MeshStandardMaterial: class MeshStandardMaterial extends Material {},
    MeshPhysicalMaterial: class MeshPhysicalMaterial extends Material {},
    PlaneGeometry: class PlaneGeometry extends Geometry {},
    ExtrudeGeometry: class ExtrudeGeometry extends Geometry {},
    ShapeGeometry: class ShapeGeometry extends Geometry {},
    TetrahedronGeometry: class TetrahedronGeometry extends Geometry {},
    CanvasTexture: class CanvasTexture extends Material {
      constructor() {
        super();
        this.repeat = { set: vi.fn() };
        this.offset = { set: vi.fn() };
        this.center = { set: vi.fn() };
      }
    },
    Color: class Color {},
    MathUtils: { degToRad: (degrees) => (degrees * Math.PI) / 180 },
    PCFShadowMap: 'pcf',
    ACESFilmicToneMapping: 'aces',
    SRGBColorSpace: 'srgb',
    NoColorSpace: 'none',
    RepeatWrapping: 'repeat',
    MirroredRepeatWrapping: 'mirror',
    ClampToEdgeWrapping: 'clamp',
    EquirectangularReflectionMapping: 'equirect',
    DoubleSide: 2,
    FrontSide: 0,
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
  return {
    __esModule: true,
    default: { timeline: mockTimeline, registerPlugin: vi.fn() },
    gsap: { timeline: mockTimeline, registerPlugin: vi.fn() },
  };
});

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

describe('IntroSection (3D envelope)', () => {
  let container;

  beforeEach(() => {
    vi.clearAllMocks();
    window.matchMedia = normalMatchMedia();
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

      expect(container.style.display).toBe('none');
      expect(onOpened).toHaveBeenCalled();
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

      expect(container.classList.contains('intro--active')).toBe(true);
      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);
      expect(document.body.classList.contains('intro-locked')).toBe(true);

      section.open();
      expect(document.documentElement.classList.contains('intro-locked')).toBe(true);
      expect(document.body.classList.contains('intro-locked')).toBe(true);

      const onComplete = section.timeline.eventCallback('onComplete');
      onComplete();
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

  describe('seal break', () => {
    it('hides the intact seal and reveals the halves when opening', () => {
      container = buildIntroContainer();
      const section = initIntroSection(container, { onOpened: vi.fn() });

      expect(section.envelope.sealIntact.visible).toBe(true);

      section.open();

      expect(section.envelope.sealIntact.visible).toBe(false);
      section.envelope.sealHalves.forEach((half) => {
        expect(half.visible).toBe(true);
      });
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

      initIntroSection(container, { onOpened: vi.fn() });

      expect(container.style.display).toBe('none');
      expect(document.activeElement).not.toBe(container.querySelector('.intro__open'));
    });

    it('sets tabindex=-1 on hero title and focuses it after finish()', () => {
      const heroTitle = document.createElement('h1');
      heroTitle.id = 'hero-title';
      document.body.appendChild(heroTitle);

      container = buildIntroContainer();
      const section = initIntroSection(container, { onOpened: vi.fn() });

      section.open();
      const onComplete = section.timeline.eventCallback('onComplete');
      onComplete();

      expect(heroTitle.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement.id).toBe('hero-title');
    });
  });
});
