/* ==========================================================================
   Vitest Test Setup - Browser API Stubs for jsdom Environment
   ========================================================================== */

import { vi } from 'vitest';

/* -----------------------------------------------------------------------
   JSDOM SVG Element Constructors (missing in jsdom)
   ----------------------------------------------------------------------- */
global.SVGElement = class SVGElement extends HTMLElement {};
global.SVGGraphicsElement = class SVGGraphicsElement extends SVGElement {};
global.SVGPathElement = class SVGPathElement extends SVGGraphicsElement {};
global.SVGCircleElement = class SVGCircleElement extends SVGGraphicsElement {};
global.SVGRectElement = class SVGRectElement extends SVGGraphicsElement {};

// SVGSVGElement with viewBox.baseVal - needed by makeResponsive()
// JSDOM provides SVGSVGElement but without viewBox.baseVal
if (typeof global.SVGSVGElement !== 'undefined') {
  const originalCreateElementNS = document.createElementNS.bind(document);
  document.createElementNS = function(namespace, qualifiedName) {
    const el = originalCreateElementNS(namespace, qualifiedName);
    if (namespace === 'http://www.w3.org/2000/svg' && qualifiedName === 'svg') {
      el.viewBox = {
        baseVal: { width: 300, height: 270 }
      };
    }
    return el;
  };
}

/* -----------------------------------------------------------------------
   matchMedia Stub
   ----------------------------------------------------------------------- */
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

/* -----------------------------------------------------------------------
   ResizeObserver Stub (used by some chart libraries)
   ----------------------------------------------------------------------- */
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

/* -----------------------------------------------------------------------
   IntersectionObserver Stub
   ----------------------------------------------------------------------- */
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

/* -----------------------------------------------------------------------
   SVG Geometry Stubs
   ----------------------------------------------------------------------- */
// Ensure SVG constructor globals exist (jsdom may not expose them)
global.SVGElement = global.SVGElement || class SVGElement extends Element {};
global.SVGGraphicsElement = global.SVGGraphicsElement || class SVGGraphicsElement extends SVGElement {};
global.SVGSVGElement = global.SVGSVGElement || class SVGSVGElement extends SVGGraphicsElement {};
global.SVGPathElement = global.SVGPathElement || class SVGPathElement extends SVGGraphicsElement {};
global.SVGCircleElement = global.SVGCircleElement || class SVGCircleElement extends SVGGraphicsElement {};
global.SVGRectElement = global.SVGRectElement || class SVGRectElement extends SVGGraphicsElement {};
global.SVGLineElement = global.SVGLineElement || class SVGLineElement extends SVGGraphicsElement {};
global.SVGEllipseElement = global.SVGEllipseElement || class SVGEllipseElement extends SVGGraphicsElement {};
global.SVGPolylineElement = global.SVGPolylineElement || class SVGPolylineElement extends SVGGraphicsElement {};
global.SVGPolygonElement = global.SVGPolygonElement || class SVGPolygonElement extends SVGGraphicsElement {};

// getTotalLength - used by pathLength() in src/lib/utils.js
SVGPathElement.prototype.getTotalLength = vi.fn(() => 1000);
SVGPathElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

// getTotalLength & getPointAtLength for other SVG geometry elements
SVGCircleElement.prototype.getTotalLength = vi.fn(() => 157.08);
SVGCircleElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

SVGRectElement.prototype.getTotalLength = vi.fn(() => 300);
SVGRectElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

SVGLineElement.prototype.getTotalLength = vi.fn(() => 141.42);
SVGLineElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

SVGEllipseElement.prototype.getTotalLength = vi.fn(() => 200);
SVGEllipseElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

SVGPolylineElement.prototype.getTotalLength = vi.fn(() => 141.42);
SVGPolylineElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

SVGPolygonElement.prototype.getTotalLength = vi.fn(() => 141.42);
SVGPolygonElement.prototype.getPointAtLength = vi.fn(() => ({ x: 0, y: 0 }));

// getBoundingClientRect - used by preparePathForDrawing() in svg-helpers.js
// and makeResponsive() in svg-helpers.js
SVGGraphicsElement.prototype.getBoundingClientRect = vi.fn(() => ({
  x: 0,
  y: 0,
  width: 300,
  height: 270,
  top: 0,
  left: 0,
  bottom: 270,
  right: 300,
}));

// Also apply to SVGElement for broader compatibility
SVGElement.prototype.getBoundingClientRect = vi.fn(() => ({
  x: 0,
  y: 0,
  width: 300,
  height: 270,
  top: 0,
  left: 0,
  bottom: 270,
  right: 300,
}));

// viewBox.baseVal stub - used by makeResponsive() in svg-helpers.js
// jsdom doesn't fully implement SVGAnimatedRect for viewBox.baseVal
const originalCreateSVG = document.createElementNS.bind(document);
document.createElementNS = function(namespace, tag) {
  const element = originalCreateSVG(namespace, tag);
  if (namespace === 'http://www.w3.org/2000/svg' && tag === 'svg') {
    // Ensure viewBox.baseVal exists with width/height properties
    if (!element.viewBox || !element.viewBox.baseVal) {
      element.viewBox = {
        baseVal: {
          x: 0,
          y: 0,
          width: 0,
          height: 0,
        },
        animVal: {
          x: 0,
          y: 0,
          width: 0,
          height: 0,
        },
      };
    }
  }
  return element;
};

/* -----------------------------------------------------------------------
   requestAnimationFrame / cancelAnimationFrame Stubs
   ----------------------------------------------------------------------- */
global.requestAnimationFrame = vi.fn((cb) => setTimeout(cb, 16));
global.cancelAnimationFrame = vi.fn((id) => clearTimeout(id));

/* -----------------------------------------------------------------------
   HTMLElement Stubs
   ----------------------------------------------------------------------- */
// scrollIntoView - sometimes used by components
HTMLElement.prototype.scrollIntoView = vi.fn();

/* -----------------------------------------------------------------------
   Console Warnings Suppression (optional - uncomment to reduce noise)
   ----------------------------------------------------------------------- */
// const originalWarn = console.warn;
// console.warn = (...args) => {
//   if (args[0]?.includes?.('act(...)')) return;
//   originalWarn.apply(console, args);
// };

/* -----------------------------------------------------------------------
   Cleanup after each test
   ----------------------------------------------------------------------- */
afterEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
});

/* -----------------------------------------------------------------------
   Global test timeout (optional)
   ----------------------------------------------------------------------- */
// vi.setConfig({ testTimeout: 10000 });