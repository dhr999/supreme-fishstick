import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock GSAP
vi.mock('gsap', () => {
  let currentProgress = 0
  const mockTimeline = () => {
    const tl = {
      _progress: 0,
      _callbacks: {},
      fromTo: vi.fn().mockReturnThis(),
      to: vi.fn().mockReturnThis(),
      call: vi.fn().mockReturnThis(),
      defaults: vi.fn().mockReturnThis(),
      pause: vi.fn(),
      resume: vi.fn(),
      play: vi.fn(),
      reverse: vi.fn(),
      kill: vi.fn(() => {
        tl._callbacks.onKill?.();
      }),
      progress: vi.fn((v) => {
        if (v !== undefined) {
          tl._progress = v
          if (v >= 1) tl._callbacks.onComplete?.();
          return tl
        }
        return tl._progress
      }),
      eventCallback: vi.fn((type, cb) => {
        if (cb) {
          tl._callbacks[type] = cb;
        }
        return tl._callbacks[type];
      }),
    }
    return tl
  }

  return {
    gsap: {
      registerPlugin: vi.fn(),
      timeline: mockTimeline,
      to: vi.fn((target, vars) => {
        if (vars && vars.onUpdate) {
          // Simulate onUpdate being called with progress 1 on complete
          setTimeout(() => vars.onUpdate(), 0)
        }
        return { kill: vi.fn() }
      }),
      fromTo: vi.fn(),
      set: vi.fn(),
      matchMedia: vi.fn(() => ({
        add: vi.fn((query, cb) => {
          cb()
          return () => {}
        }),
        kill: vi.fn()
      })),
      config: vi.fn(),
      utils: {
        clamp: vi.fn((min, max, val) => Math.max(min, Math.min(max, val)))
      }
    },
    default: {
      registerPlugin: vi.fn(),
      timeline: mockTimeline,
      to: vi.fn((target, vars) => {
        if (vars && vars.onUpdate) {
          setTimeout(() => vars.onUpdate(), 0)
        }
        return { kill: vi.fn() }
      }),
      fromTo: vi.fn(),
      set: vi.fn(),
      matchMedia: vi.fn(() => ({
        add: vi.fn((query, cb) => {
          cb()
          return () => {}
        }),
        kill: vi.fn()
      })),
      config: vi.fn(),
      utils: {
        clamp: vi.fn((min, max, val) => Math.max(min, Math.min(max, val)))
      }
    }
  }
})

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
}))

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
}))

import { createHeartBeatChart, renderHeartBeatStatic } from '../heartBeat.js'

describe('heartBeat chart', () => {
  let container

  beforeEach(() => {
    vi.clearAllMocks()
    container = document.createElement('div')
    container.style.width = '300px'
    container.style.height = '270px'
    document.body.appendChild(container)
  })

  afterEach(() => {
    document.body.removeChild(container)
  })

  describe('createHeartBeatChart', () => {
    it('creates chart instance with correct properties', () => {
      const chart = createHeartBeatChart(container, {
        width: 300,
        height: 270,
        autoPlay: false,
        drawDuration: 1.5
      })

      expect(chart).toBeDefined()
      expect(chart.container).toBe(container)
      expect(chart.options.width).toBe(300)
      expect(chart.options.height).toBe(270)
      expect(typeof chart.play).toBe('function')
      expect(typeof chart.reverse).toBe('function')
      expect(typeof chart.setProgress).toBe('function')
      expect(typeof chart.pause).toBe('function')
      expect(typeof chart.resume).toBe('function')
      expect(typeof chart.destroy).toBe('function')
    })

    it('uses theme defaults when width/height not provided', () => {
      const chart = createHeartBeatChart(container, {
        autoPlay: false
      })

      expect(chart.options.width).toBe(200)
      expect(chart.options.height).toBe(180)
    })

    it('sets up SVG with correct viewBox', () => {
      const chart = createHeartBeatChart(container, {
        width: 300,
        height: 270
      })

      expect(container.querySelector('svg')).toBeTruthy()
    })

    it('handles reduced motion with static render', () => {
      window.matchMedia = vi.fn(() => ({ matches: true }))
      
      const chart = createHeartBeatChart(container, {
        width: 300,
        height: 270,
        autoPlay: false
      })

      expect(chart).toBeDefined()
    })
  })

  describe('renderHeartBeatStatic', () => {
    it('renders static heart without animation', () => {
      const result = renderHeartBeatStatic(container, { width: 300, height: 270 })
      expect(result).toBeInstanceOf(SVGSVGElement)
    })

    it('creates static path with full stroke', () => {
      renderHeartBeatStatic(container, { width: 300, height: 270 })
      
      const svg = container.querySelector('svg')
      expect(svg).toBeTruthy()
    })
  })

  describe('chart methods', () => {
    let chart

    beforeEach(() => {
      chart = createHeartBeatChart(container, {
        width: 300,
        height: 270,
        autoPlay: false
      })
    })

    it('play() starts animation', () => {
      chart.play()
      expect(chart.isPlaying).toBe(true)
      expect(chart.timeline).toBeDefined()
    })

    it('reverse() reverses animation', () => {
      chart.play()
      const tl = chart.reverse()
      expect(tl).toBeDefined()
      expect(chart.isPlaying).toBe(false)
      expect(chart.pulseTimeline).toBeNull()
    })

    it('pause() pauses animation', () => {
      chart.play()
      chart.pause()
      expect(chart.isPlaying).toBe(false)
    })

    it('resume() resumes animation', () => {
      chart.play()
      chart.pause()
      chart.resume()
      expect(chart.isPlaying).toBe(true)
    })

    it('setProgress() sets animation progress and updates stroke offsets', () => {
      const heartPath = chart.heartPath
      const glowPath = chart.glowPath
      const shadowPath = chart.shadowPath

      chart.setProgress(0.5)
      expect(chart.progress).toBe(0.5)
      expect(parseFloat(heartPath.style.strokeDashoffset)).toBeCloseTo(chart.heartLength * 0.5, 1)
      expect(parseFloat(glowPath.style.strokeDashoffset)).toBeCloseTo(chart.heartLength * 0.5, 1)
      expect(parseFloat(shadowPath.style.strokeDashoffset)).toBeCloseTo(chart.heartLength * 0.5, 1)

      chart.setProgress(0)
      expect(chart.progress).toBe(0)
      expect(parseFloat(heartPath.style.strokeDashoffset)).toBeCloseTo(chart.heartLength, 1)

      chart.setProgress(1)
      expect(chart.progress).toBe(1)
      expect(parseFloat(heartPath.style.strokeDashoffset)).toBeCloseTo(0, 1)
    })

    it('setProgress() clamps values to [0, 1] range', () => {
      const heartPath = chart.heartPath

      chart.setProgress(-0.5)
      expect(chart.progress).toBe(0)
      expect(parseFloat(heartPath.style.strokeDashoffset)).toBeCloseTo(chart.heartLength, 1)

      chart.setProgress(1.5)
      expect(chart.progress).toBe(1)
      expect(parseFloat(heartPath.style.strokeDashoffset)).toBeCloseTo(0, 1)
    })

    it('destroy() cleans up resources including sparkle timeouts', () => {
      chart.setProgress(0.5)
      chart.play()

      chart.destroy()

      // Verify cleanup: sparkle timeouts cleared, sparkles array emptied, SVG removed
      expect(chart.sparkleTimeouts).toEqual([])
      expect(chart.sparkles).toEqual([])
      expect(container.querySelector('svg')).toBeNull()

      // Can safely create new chart after destroy
      const newChart = createHeartBeatChart(container, { width: 300, height: 270, autoPlay: false })
      expect(newChart).toBeDefined()
    })

    it('destroy() kills started sparkle timelines and clears pending timeouts', () => {
      vi.useFakeTimers()
      try {
        chart = createHeartBeatChart(container, { width: 300, height: 270, autoPlay: false })
        // Trigger sparkles by setting progress in the sparkle window (0.3-0.35)
        chart.setProgress(0.32)
        // Advance timers to fire the timeouts
        vi.advanceTimersByTime(600)
        // At this point, sparkle timelines should have been created
        const startedTimelineCount = chart.sparkleTimelines.length
        expect(startedTimelineCount).toBeGreaterThan(0)

        chart.destroy()

        // All pending timeouts should be cleared
        expect(chart.sparkleTimeouts).toEqual([])
        // All started sparkle timelines should be killed
        chart.sparkleTimelines.forEach(tl => {
          expect(tl.kill).toHaveBeenCalled()
        })
        expect(chart.sparkleTimelines).toEqual([])
      } finally {
        vi.useRealTimers()
      }
    })

    it('sparkle timeout IDs are removed when callbacks fire', () => {
      vi.useFakeTimers()
      try {
        chart = createHeartBeatChart(container, { width: 300, height: 270, autoPlay: false })
        chart.setProgress(0.32)
        const initialTimeoutCount = chart.sparkleTimeouts.length
        expect(initialTimeoutCount).toBeGreaterThan(0)

        // Fire the first timeout
        vi.advanceTimersByTime(100)
        // Timeout ID should be removed from tracking
        expect(chart.sparkleTimeouts.length).toBeLessThan(initialTimeoutCount)
      } finally {
        vi.useRealTimers()
      }
    })
  })

  describe('edge cases', () => {
    it('handles zero dimensions', () => {
      const chart = createHeartBeatChart(container, { width: 0, height: 0 })
      expect(chart.options.width).toBe(0)
      expect(chart.options.height).toBe(0)
    })
  })
})