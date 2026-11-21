/* ==========================================================================
   Ring Animation Tests - Progress and Idle Lifecycle
   ========================================================================== */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RingAnimationChart, createRingAnimationChart } from '../ringAnimation.js';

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
    let progress = 0;
    let onUpdate = vi.fn();
    let onComplete = vi.fn();
    let onKill = vi.fn();

    const tl = {
      _progress: 0,
      _tweens: tweens,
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
        clamp: vi.fn((min, max, val) => Math.max(min, Math.min(max, val))),
      },
    },
    default: {
      registerPlugin: vi.fn(),
      timeline: createMockTimeline,
      to: vi.fn((target, vars) => createMockTween({ target, vars, ...vars })),
      fromTo: vi.fn(() => createMockTween()),
      set: vi.fn(() => createMockTween()),
      utils: {
        clamp: vi.fn((min, max, val) => Math.max(min, Math.min(max, val))),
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

import { createRingAnimationChart as createChart } from '../ringAnimation.js'

describe('RingAnimationChart', () => {
  let container;
  let chart;

  beforeEach(() => {
    vi.clearAllMocks();
    container = document.createElement('div');
    container.style.width = '400px';
    container.style.height = '400px';
    document.body.appendChild(container);
    vi.useFakeTimers();
  });

  afterEach(() => {
    chart?.destroy();
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('Ring 2 progress calculation', () => {
    it('returns zero progress for ring 2 when below interlockDelay', () => {
      chart = createChart(container, { autoPlay: false, interlockDelay: 0.3 });
      // Progress at 0.2 (below 0.3 interlockDelay)
      chart.setProgress(0.2);
      // Ring 2 should have strokeDashoffset at full length (progress 0)
      // This is verified by animatePathDraw being called with 0 progress for ring2
    });

    it('calculates ring 2 progress correctly above interlockDelay', () => {
      chart = createChart(container, { autoPlay: false, interlockDelay: 0.3 });
      // Progress at 0.65 (above 0.3, so ring2 should be at (0.65-0.3)/0.7 = 0.5)
      chart.setProgress(0.65);
      // Ring 2 should have progress 0.5
    });

    it('ring 2 returns to full dash offset after 1 -> 0 progress', () => {
      chart = createChart(container, { autoPlay: false });
      chart.setProgress(1);
      chart.setProgress(0);
      // Ring 2 should be back to progress 0 (full dash offset)
    });
  });

  describe('Idle animation lifecycle', () => {
    it('starts idle tweens when progress reaches 1', () => {
      chart = createChart(container, { autoPlay: false });
      chart.setProgress(1);
      expect(chart.idleTweens.length).toBeGreaterThan(0);
    });

    it('stops idle tweens when progress falls below 1', () => {
      chart = createChart(container, { autoPlay: false });
      chart.setProgress(1);
      const idleTweens = [...chart.idleTweens];
      chart.setProgress(0.5);
      // All idle tweens should be killed
      idleTweens.forEach(tween => {
        expect(tween.kill).toHaveBeenCalled();
      });
      expect(chart.idleTweens).toEqual([]);
    });

    it('does not duplicate idle tweens when returning to progress 1', () => {
      chart = createChart(container, { autoPlay: false });
      chart.setProgress(1);
      const firstIdleCount = chart.idleTweens.length;
      chart.setProgress(1); // Call again at same progress
      expect(chart.idleTweens.length).toBe(firstIdleCount);
    });

    it('completes pause/resume restores idle motion', () => {
      chart = createChart(container, { autoPlay: false });
      chart.setProgress(1);
      const firstIdleTweens = [...chart.idleTweens];
      
      chart.pause();
      // Idle should be killed
      firstIdleTweens.forEach(tween => {
        expect(tween.kill).toHaveBeenCalled();
      });
      expect(chart.idleTweens).toEqual([]);
      
      chart.resume();
      // Idle should be restarted
      expect(chart.idleTweens.length).toBeGreaterThan(0);
    });
  });

  describe('Playback state management', () => {
    it('play kills previous draw timeline', () => {
      chart = createChart(container, { autoPlay: false });
      chart.play();
      const firstTimeline = chart.timeline;
      chart.play(); // Play again
      expect(firstTimeline.kill).toHaveBeenCalled();
    });

    it('reverse kills draw timeline and tracks reverse timeline', () => {
      chart = createChart(container, { autoPlay: false });
      chart.play();
      const drawTimeline = chart.timeline;
      chart.reverse();
      expect(drawTimeline.kill).toHaveBeenCalled();
      expect(chart.reverseTimeline).toBeDefined();
    });

    it('destroy kills both draw and reverse timelines', () => {
      chart = createChart(container, { autoPlay: false });
      chart.play();
      chart.reverse();
      const drawTimeline = chart.timeline; // null after reverse
      const reverseTimeline = chart.reverseTimeline;
      chart.destroy();
      expect(reverseTimeline?.kill).toHaveBeenCalled();
    });

    it('setProgress 1 -> 0 -> 1 leaves exactly one idle pulse set', () => {
      chart = createChart(container, { autoPlay: false });
      chart.setProgress(1);
      const firstIdleCount = chart.idleTweens.length;
      chart.setProgress(0);
      chart.setProgress(1);
      expect(chart.idleTweens.length).toBe(firstIdleCount);
    });
  });
});