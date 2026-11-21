/* ==========================================================================
   Timeline Path Tests - Progress Clamping and Marker Cleanup
   ========================================================================== */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TimelinePathChart, createTimelinePathChart, defaultMilestones } from '../timelinePath.js';

// Mock GSAP
vi.mock('gsap', () => {
  const createMockTween = (config = {}) => ({
    kill: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    play: vi.fn(),
    reverse: vi.fn(),
    progress: vi.fn((v) => v),
    ...config,
  });

  const createMockTimeline = () => {
    const tweens = [];
    let onUpdate = vi.fn();
    let onComplete = vi.fn();
    let onKill = vi.fn();

    const tl = {
      _progress: 0,
      _tweens: tweens,
      _callbacks: {},
      to: vi.fn((target, vars, position) => {
        const tween = createMockTween({
          target,
          vars,
          onUpdate: vars?.onUpdate,
          onComplete: vars?.onComplete,
        });
        tweens.push(tween);
        return tl;
      }),
      fromTo: vi.fn().mockReturnThis(),
      call: vi.fn().mockReturnThis(),
      defaults: vi.fn().mockReturnThis(),
      pause: vi.fn(() => { tl._paused = true; return tl; }),
      resume: vi.fn(() => { tl._paused = false; return tl; }),
      play: vi.fn(() => { tl._paused = false; return tl; }),
      reverse: vi.fn(() => { tl._reversed = true; return tl; }),
      kill: vi.fn(() => {
        onKill();
        onComplete?.();
        tweens.forEach(t => t.kill?.());
        tl._killed = true;
      }),
      progress: vi.fn((v) => {
        if (v !== undefined) {
          tl._progress = v;
          onUpdate?.(v);
          if (v >= 1) onComplete?.();
          return tl;
        }
        return tl._progress;
      }),
      eventCallback: vi.fn((type, cb) => {
        if (type === 'onUpdate') onUpdate = cb;
        if (type === 'onComplete') onComplete = cb;
        if (type === 'onKill') onKill = cb;
        return tl;
      }),
      _paused: false,
      _reversed: false,
      _killed: false,
    };
    return tl;
  };

  return {
    gsap: {
      registerPlugin: vi.fn(),
      timeline: createMockTimeline,
      to: vi.fn((target, vars) => createMockTween({ target, vars, ...vars })),
      fromTo: vi.fn(() => createMockTween()),
      set: vi.fn(() => createMockTween()),
      utils: {
        clamp: vi.fn((min, max, val) => Math.max(min, Math.min(max, val)))
      },
    },
    default: {
      registerPlugin: vi.fn(),
      timeline: createMockTimeline,
      to: vi.fn((target, vars) => createMockTween({ target, vars, ...vars })),
      fromTo: vi.fn(() => createMockTween()),
      set: vi.fn(() => createMockTween()),
      utils: {
        clamp: vi.fn((min, max, val) => Math.max(min, Math.min(max, val)))
      },
    },
  };
});

// Mock GSAP ScrollTrigger
vi.mock('gsap/ScrollTrigger', () => ({
  ScrollTrigger: {
    create: vi.fn(() => ({
      kill: vi.fn(),
      refresh: vi.fn(),
      progress: 0
    })),
    refresh: vi.fn(),
    getAll: vi.fn(() => []),
    kill: vi.fn(),
    config: vi.fn()
  },
  default: {
    create: vi.fn(() => ({
      kill: vi.fn(),
      refresh: vi.fn(),
      progress: 0
    })),
    refresh: vi.fn(),
    getAll: vi.fn(() => []),
    kill: vi.fn(),
    config: vi.fn()
  }
}));

// Mock matchMedia
window.matchMedia = vi.fn(() => ({
  matches: false,
  media: '',
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn()
}));

// Mock SVG helpers
vi.mock('../shared/svg-helpers.js', () => {
  const createMockSvg = () => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 800 200');
    svg.appendChild = vi.fn(svg.appendChild.bind(svg));
    svg.remove = vi.fn(svg.remove.bind(svg));
    svg.querySelector = vi.fn(() => ({ appendChild: vi.fn() }));
    svg.setAttribute = vi.fn(svg.setAttribute.bind(svg));
    svg.style = {};
    return svg;
  };
  return {
    createChartContainer: vi.fn(() => ({
      svg: createMockSvg(),
      defs: document.createElementNS('http://www.w3.org/2000/svg', 'defs'),
    })),
    addPathGradient: vi.fn(),
    addGoldGradient: vi.fn(),
    addGlowFilter: vi.fn(),
    addDropShadowFilter: vi.fn(),
    preparePathForDrawing: vi.fn((el) => {
      el.getTotalLength = vi.fn(() => 1000);
      el.style = {};
      el.setAttribute = vi.fn();
      el.getPointAtLength = vi.fn((len) => ({ x: len * 0.5, y: 100 }));
      return 1000;
    }),
    animatePathDraw: vi.fn(),
    createMilestoneMarker: vi.fn((cx, cy, index, data) => {
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.appendChild = vi.fn(g.appendChild.bind(g));
      const marker = {
        element: g,
        animated: false,
        animateIn: vi.fn((delay) => ({
          kill: vi.fn(),
          eventCallback: vi.fn((type, cb) => {}),
        })),
        animateOut: vi.fn(() => ({ kill: vi.fn() })),
        setActive: vi.fn(),
        cleanup: vi.fn(),
      };
      return marker;
    }),
    makeResponsive: vi.fn(),
    applyChartTheme: vi.fn(),
    createSVG: vi.fn((tag, attrs) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
      el.setAttribute = vi.fn(el.setAttribute.bind(el));
      el.style = {};
      el.getTotalLength = vi.fn(() => 1000);
      el.getPointAtLength = vi.fn((len) => ({ x: len * 0.5, y: 100 }));
      el.appendChild = vi.fn(el.appendChild.bind(el));
      return el;
    }),
  };
});

// Mock theme
vi.mock('../shared/theme.js', () => ({
  chartPaths: {
    timelineCurve: 'M0,100 C200,50 400,150 600,100',
  },
  chartColors: {
    primary: { 500: '#d63a5e', 300: '#f8c8cc' },
    secondary: { 900: '#1a1a1a' },
  },
  chartSizes: {
    strokeWidth: 3,
    strokeWidthBold: 4,
  },
  chartDurations: {
    draw: 2,
    drawSlow: 3,
    drawFast: 1,
    stagger: 0.1,
  },
  chartEasings: {
    draw: 'power2.inOut',
    drawSlow: 'power2.inOut',
    drawFast: 'power2.out',
  },
  chartViewBoxes: {
    timeline: { width: 800, height: 200 },
  },
}));

// Mock utils
vi.mock('../lib/utils.js', () => ({
  createSVG: vi.fn((tag, attrs) => ({
    tagName: tag.toUpperCase(),
    ...attrs,
    setAttribute: vi.fn(),
    style: {},
    getTotalLength: vi.fn(() => 1000),
    getPointAtLength: vi.fn((len) => ({ x: len * 0.5, y: 100 })),
    appendChild: vi.fn(),
  })),
  SVG_NS: 'http://www.w3.org/2000/svg',
}));

describe('TimelinePathChart', () => {
  let container;
  let chart;

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    container.style.width = '800px';
    container.style.height = '200px';
    document.body.appendChild(container);
    vi.useFakeTimers();
  });

  afterEach(() => {
    chart?.destroy();
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('Progress clamping', () => {
    it('clamps progress to [0, 1] in draw()', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.draw(-0.5);
      expect(chart.progress).toBe(0);
      chart.draw(1.5);
      expect(chart.progress).toBe(1);
    });

    it('clamps progress to [0, 1] in setProgress()', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.setProgress(-0.2);
      expect(chart.progress).toBe(0);
      chart.setProgress(1.2);
      expect(chart.progress).toBe(1);
    });

    it('uses clampedProgress for milestone threshold decisions', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      // Progress 1.5 should be clamped to 1, so all milestones should be reached
      chart.draw(1.5);
      chart.milestones.forEach(marker => {
        expect(marker.animated).toBe(true);
      });
    });
  });

  describe('Playback state management', () => {
    it('play kills previous draw timeline', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.play();
      const firstTimeline = chart.timeline;
      chart.play(); // Play again
      expect(firstTimeline.kill).toHaveBeenCalled();
    });

    it('reverse kills draw timeline and tracks reverse timeline', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.play();
      const drawTimeline = chart.timeline;
      chart.reverse();
      expect(drawTimeline.kill).toHaveBeenCalled();
      expect(chart.reverseTimeline).toBeDefined();
    });

    it('destroy kills both draw and reverse timelines', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.play();
      chart.reverse();
      const drawTimeline = chart.timeline; // null after reverse
      const reverseTimeline = chart.reverseTimeline;
      chart.destroy();
      expect(reverseTimeline?.kill).toHaveBeenCalled();
    });

    it('reverse resets animated flag on markers for re-entry', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.setProgress(1); // Reach all milestones
      chart.milestones.forEach(marker => {
        expect(marker.animated).toBe(true);
      });
      chart.reverse(); // Reverse should reset animated flags
      chart.milestones.forEach(marker => {
        expect(marker.animated).toBe(false);
      });
    });

    it('forward re-entry calls animateIn again after reverse', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.setProgress(1); // First pass - animateIn called
      const animateInCallsAfterFirst = chart.milestones.map(m => m.animateIn.mock.calls.length);
      
      chart.reverse(); // Reverse - animateOut called
      chart.setProgress(1); // Second pass - animateIn should be called again
      
      chart.milestones.forEach((marker, index) => {
        expect(marker.animateIn.mock.calls.length).toBeGreaterThan(animateInCallsAfterFirst[index]);
      });
    });

    it('setProgress does not create redundant active-state tweens', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.setProgress(0.5);
      const firstSetActiveCalls = chart.milestones.map(m => m.setActive.mock.calls.length);
      
      // Call setProgress again with same progress
      chart.setProgress(0.5);
      const secondSetActiveCalls = chart.milestones.map(m => m.setActive.mock.calls.length);
      
      // setActive should not be called again for unchanged state
      expect(secondSetActiveCalls).toEqual(firstSetActiveCalls);
    });
  });

  describe('Marker cleanup', () => {
    it('destroy calls cleanup on all markers', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      chart.destroy();
      chart.milestones.forEach(marker => {
        expect(marker.cleanup).toHaveBeenCalled();
      });
    });

    it('0 -> 1 -> 0 -> 1 restores marker labels, dates, and pulses', () => {
      chart = createTimelinePathChart(container, { autoPlay: false });
      
      // 0 -> 1
      chart.setProgress(1);
      chart.milestones.forEach(marker => {
        expect(marker.animateIn).toHaveBeenCalled();
      });
      
      // 1 -> 0
      chart.setProgress(0);
      chart.milestones.forEach(marker => {
        expect(marker.animateOut).toHaveBeenCalled();
      });
      
      // 0 -> 1 again
      chart.setProgress(1);
      chart.milestones.forEach(marker => {
        expect(marker.animateIn.mock.calls.length).toBeGreaterThanOrEqual(2);
      });
    });
  });
});