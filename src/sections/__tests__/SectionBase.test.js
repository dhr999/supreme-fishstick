import { describe, it, expect, vi, beforeEach } from 'vitest';
import { SectionBase } from '../base/SectionBase.js';

describe('SectionBase', () => {
  let container;
  let section;

  class TestSection extends SectionBase {
    constructor(container) {
      super(container);
      this.elements = {};
    }

    cacheElements() {
      this.elements = {
        title: this.container.querySelector('h1'),
        content: this.container.querySelector('.content'),
      };
    }

    createChart() {
      this.chart = { destroy: vi.fn(), setProgress: vi.fn(), play: vi.fn(), reverse: vi.fn() };
    }

    setupEntranceAnimations() {
      // Mock implementation
    }

    createMobileTriggers() {
      return [{ kill: vi.fn(), id: 'mobile-test' }];
    }

    createDesktopTriggers() {
      return [{ kill: vi.fn(), id: 'desktop-test' }];
    }

    setFinalStates() {
      this.finalStatesSet = true;
    }
  }

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('section');
    container.innerHTML = '<h1>Test</h1><div class="content">Content</div>';
    document.body.appendChild(container);
    section = new TestSection(container);
  });

  afterEach(() => {
    document.body.removeChild(container);
    section?.kill?.();
  });

  describe('constructor', () => {
    it('initializes with correct defaults', () => {
      expect(section.container).toBe(container);
      expect(section.chart).toBeNull();
      expect(section.triggers).toEqual([]);
      expect(section.elements).toEqual({});
      expect(section.mm).toBeDefined();
    });
  });

  describe('init', () => {
    it('calls all initialization methods', () => {
      const spyCache = vi.spyOn(section, 'cacheElements');
      const spyChart = vi.spyOn(section, 'createChart');
      const spyEntrance = vi.spyOn(section, 'setupEntranceAnimations');
      const spyTriggers = vi.spyOn(section, 'setupResponsiveTriggers');

      section.init();

      expect(spyCache).toHaveBeenCalled();
      expect(spyChart).toHaveBeenCalled();
      // Entrance animations now handled by CSS via .is-loaded class
      expect(spyEntrance).not.toHaveBeenCalled();
      expect(spyTriggers).toHaveBeenCalled();
    });

    it('skips entrance animations when reduced motion', () => {
      window.matchMedia = vi.fn(() => ({ matches: true }));
      section._reducedMotion = true;

      const spyEntrance = vi.spyOn(section, 'setupEntranceAnimations');
      section.init();

      expect(spyEntrance).not.toHaveBeenCalled();
      expect(section.finalStatesSet).toBe(true);
    });
  });

  describe('kill', () => {
    it('cleans up all resources', () => {
      section.init();
      section.kill();

      expect(section.triggers).toEqual([]);
      expect(section.mm).toBeNull();
      expect(section.chart).toBeNull();
    });

    it('kills all triggers', () => {
      section.init();
      // Triggers are created by setupResponsiveTriggers which uses matchMedia
      // The mock calls cb() immediately so triggers should be populated
      const triggers = section.triggers;

      section.kill();

      triggers.forEach(trigger => {
        expect(trigger.kill).toHaveBeenCalled();
      });
    });
  });

  describe('refresh', () => {
    it('calls ScrollTrigger.refresh', async () => {
      const { ScrollTrigger } = await import('gsap/ScrollTrigger');
      const refreshSpy = vi.spyOn(ScrollTrigger, 'refresh');
      section.refresh();
      expect(refreshSpy).toHaveBeenCalled();
    });
  });
});
