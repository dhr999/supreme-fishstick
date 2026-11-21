import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/* -----------------------------------------------------------------------
   Mock three.js (jsdom has no WebGL). The constructor throws so the
   try/catch fallback in intro.js is exercised (skipIntro path).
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
    WebGLRenderer: vi.fn(() => {
      throw new Error('No WebGL context in jsdom');
    }),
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
    Mesh: vi.fn(() => ({ position: { set: vi.fn() }, rotation: { x: 0 }, castShadow: true, receiveShadow: true })),
    Group: vi.fn(() => ({ position: { set: vi.fn() }, rotation: { x: 0, z: 0 }, add: vi.fn() })),
    PlaneGeometry: vi.fn(() => {}),
    CylinderGeometry: vi.fn(() => {}),
    BoxGeometry: vi.fn(() => {}),
    MeshStandardMaterial: vi.fn(() => {}),
    MeshPhysicalMaterial: vi.fn(() => {}),
    ShadowMaterial: vi.fn(() => {}),
    CanvasTexture: vi.fn(() => {}),
    RepeatWrapping: 'repeat',
    SRGBColorSpace: 'srgb',
    ACESFilmicToneMapping: 'aces',
    PCFSoftShadowMap: 'pcfsoft',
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
  };
});

vi.mock('gsap', () => {
  const tl = {
    to: vi.fn().mockReturnThis(),
    defaults: vi.fn().mockReturnThis(),
    kill: vi.fn(),
    progress: vi.fn(),
    eventCallback: vi.fn(),
  };
  return {
    __esModule: true,
    default: { timeline: vi.fn(() => tl), registerPlugin: vi.fn() },
    gsap: { timeline: vi.fn(() => tl), registerPlugin: vi.fn() },
  };
});

import { initIntroSection } from '../intro.js';

function buildIntroContainer() {
  const container = document.createElement('div');
  container.className = 'intro';
  container.innerHTML = `
    <div class="intro__canvas"></div>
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
    // Default matchMedia: not reduced motion, hover capable
    window.matchMedia = vi.fn((query) => ({
      matches:
        query === '(prefers-reduced-motion: reduce)' ||
        query === '(hover: hover)'
          ? false
          : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    document.body.innerHTML = '';
    container = null;
  });

  describe('reduced motion fallback', () => {
    it('hides overlay and calls onOpened without creating a renderer', () => {
      window.matchMedia = vi.fn((query) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      const onOpened = vi.fn();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened });

      // Overlay hidden immediately
      expect(container.style.display).toBe('none');
      // onOpened called (hands off to hero entrance)
      expect(onOpened).toHaveBeenCalled();
      // No renderer created (WebGL threw, fell back)
      expect(section.webglAvailable).toBe(false);
    });

    it('does not leave body scroll locked', () => {
      window.matchMedia = vi.fn((query) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      const onOpened = vi.fn();
      container = buildIntroContainer();

      initIntroSection(container, { onOpened });

      expect(document.documentElement.classList.contains('intro-locked')).toBe(false);
      expect(document.body.classList.contains('intro-locked')).toBe(false);
    });
  });

  describe('kill()', () => {
    it('is safe to call on a skipped (reduced-motion) section', () => {
      window.matchMedia = vi.fn((query) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      const onOpened = vi.fn();
      container = buildIntroContainer();

      const section = initIntroSection(container, { onOpened });
      expect(() => section.kill()).not.toThrow();
    });

    it('is safe to call twice', () => {
      window.matchMedia = vi.fn((query) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));

      container = buildIntroContainer();
      const section = initIntroSection(container, { onOpened: vi.fn() });
      section.kill();
      expect(() => section.kill()).not.toThrow();
    });
  });
});
