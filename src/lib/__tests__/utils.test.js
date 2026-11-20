import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { pathLength, getPointAtLength, createSVG, SVG_NS } from '../utils.js'

describe('utils - SVG helpers', () => {
  describe('pathLength', () => {
    it('returns length for <path> elements', () => {
      const path = createSVG('path', { d: 'M0,0 L100,0' })
      path.getTotalLength = vi.fn(() => 100)

      expect(pathLength(path)).toBe(100)
      expect(path.getTotalLength).toHaveBeenCalled()
    })

    it('returns length for <circle> elements', () => {
      const circle = createSVG('circle', { cx: 50, cy: 50, r: 25 })
      circle.getTotalLength = vi.fn(() => 157.08) // 2 * PI * 25

      expect(pathLength(circle)).toBe(157.08)
      expect(circle.getTotalLength).toHaveBeenCalled()
    })

    it('returns length for <rect> elements', () => {
      const rect = createSVG('rect', { x: 0, y: 0, width: 100, height: 50 })
      rect.getTotalLength = vi.fn(() => 300)

      expect(pathLength(rect)).toBe(300)
      expect(rect.getTotalLength).toHaveBeenCalled()
    })

    it('returns length for <line> elements', () => {
      const line = createSVG('line', { x1: 0, y1: 0, x2: 100, y2: 100 })
      line.getTotalLength = vi.fn(() => 141.42)

      expect(pathLength(line)).toBe(141.42)
      expect(line.getTotalLength).toHaveBeenCalled()
    })

    it('returns length for <ellipse> elements', () => {
      const ellipse = createSVG('ellipse', { cx: 50, cy: 50, rx: 40, ry: 20 })
      ellipse.getTotalLength = vi.fn(() => 200)

      expect(pathLength(ellipse)).toBe(200)
      expect(ellipse.getTotalLength).toHaveBeenCalled()
    })

    it('returns length for <polyline> elements', () => {
      const polyline = createSVG('polyline', { points: '0,0 50,50 100,0' })
      polyline.getTotalLength = vi.fn(() => 141.42)

      expect(pathLength(polyline)).toBe(141.42)
      expect(polyline.getTotalLength).toHaveBeenCalled()
    })

    it('returns length for <polygon> elements', () => {
      const polygon = createSVG('polygon', { points: '0,0 50,50 100,0' })
      polygon.getTotalLength = vi.fn(() => 141.42)

      expect(pathLength(polygon)).toBe(141.42)
      expect(polygon.getTotalLength).toHaveBeenCalled()
    })

    it('returns 0 for elements without getTotalLength', () => {
      const div = document.createElement('div')
      expect(pathLength(div)).toBe(0)
    })

    it('returns 0 for null/undefined', () => {
      expect(pathLength(null)).toBe(0)
      expect(pathLength(undefined)).toBe(0)
    })

    it('returns 0 for elements where getTotalLength is not a function', () => {
      const path = createSVG('path', { d: 'M0,0 L100,0' })
      path.getTotalLength = 'not a function'

      expect(pathLength(path)).toBe(0)
    })
  })

  describe('getPointAtLength', () => {
    it('returns point for <path> elements', () => {
      const path = createSVG('path', { d: 'M0,0 L100,0' })
      path.getPointAtLength = vi.fn(() => ({ x: 50, y: 0 }))

      expect(getPointAtLength(path, 50)).toEqual({ x: 50, y: 0 })
      expect(path.getPointAtLength).toHaveBeenCalledWith(50)
    })

    it('returns point for <circle> elements', () => {
      const circle = createSVG('circle', { cx: 50, cy: 50, r: 25 })
      circle.getPointAtLength = vi.fn(() => ({ x: 75, y: 50 }))

      expect(getPointAtLength(circle, 78.54)).toEqual({ x: 75, y: 50 })
      expect(circle.getPointAtLength).toHaveBeenCalledWith(78.54)
    })

    it('returns { x: 0, y: 0 } for elements without getPointAtLength', () => {
      const div = document.createElement('div')
      expect(getPointAtLength(div, 50)).toEqual({ x: 0, y: 0 })
    })

    it('returns { x: 0, y: 0 } for null/undefined', () => {
      expect(getPointAtLength(null, 50)).toEqual({ x: 0, y: 0 })
      expect(getPointAtLength(undefined, 50)).toEqual({ x: 0, y: 0 })
    })
  })

  describe('createSVG', () => {
    it('creates SVG element with namespace', () => {
      const circle = createSVG('circle', { cx: '50', cy: '50', r: '25' })

      expect(circle.namespaceURI).toBe(SVG_NS)
      expect(circle.tagName).toBe('circle')
      expect(circle.getAttribute('cx')).toBe('50')
      expect(circle.getAttribute('cy')).toBe('50')
      expect(circle.getAttribute('r')).toBe('25')
    })

    it('creates path with d attribute', () => {
      const path = createSVG('path', { d: 'M0,0 L100,100' })

      expect(path.tagName).toBe('path')
      expect(path.getAttribute('d')).toBe('M0,0 L100,100')
    })
  })
})