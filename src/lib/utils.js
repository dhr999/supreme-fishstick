/* ==========================================================================
   Utility Functions - Helpers for Math, DOM, SVG, etc.
   ========================================================================== */

/* -----------------------------------------------------------------------
   Math Helpers
   ----------------------------------------------------------------------- */
export function lerp(start, end, t) {
  return start + (end - start) * t;
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function mapRange(value, inMin, inMax, outMin, outMax) {
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);
}

export function round(value, decimals = 2) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function random(min, max, integer = false) {
  const val = Math.random() * (max - min) + min;
  return integer ? Math.floor(val) : val;
}

export function degToRad(deg) {
  return deg * (Math.PI / 180);
}

export function radToDeg(rad) {
  return rad * (180 / Math.PI);
}

/* -----------------------------------------------------------------------
   Easing Functions (for non-GSAP use)
   ----------------------------------------------------------------------- */
export const easing = {
  linear: t => t,
  easeInQuad: t => t * t,
  easeOutQuad: t => t * (2 - t),
  easeInOutQuad: t => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  easeInCubic: t => t * t * t,
  easeOutCubic: t => 1 - Math.pow(1 - t, 3),
  easeInOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeInQuart: t => t * t * t * t,
  easeOutQuart: t => 1 - Math.pow(1 - t, 4),
  easeInOutQuart: t => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  easeInExpo: t => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1))),
  easeOutExpo: t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  easeInOutExpo: t => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    if (t < 0.5) return Math.pow(2, 20 * t - 10) / 2;
    return (2 - Math.pow(2, -20 * t + 10)) / 2;
  },
  easeInBack: t => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  easeOutBack: t => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeInOutBack: t => {
    const c1 = 1.70158;
    const c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },
};

/* -----------------------------------------------------------------------
   DOM Helpers
   ----------------------------------------------------------------------- */
export function $(selector, context = document) {
  return context.querySelector(selector);
}

export function $$(selector, context = document) {
  return Array.from(context.querySelectorAll(selector));
}

export function createElement(tag, attributes = {}, children = []) {
  const el = document.createElement(tag);
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === 'class') {
      el.className = value;
    } else if (key === 'style' && typeof value === 'object') {
      Object.assign(el.style, value);
    } else if (key.startsWith('on') && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else {
      el.setAttribute(key, value);
    }
  });
  children.forEach(child => {
    if (typeof child === 'string') {
      el.appendChild(document.createTextNode(child));
    } else if (child instanceof Node) {
      el.appendChild(child);
    }
  });
  return el;
}

export function setAttributes(element, attributes) {
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
}

export function getRect(element) {
  return element.getBoundingClientRect();
}

export function getStyle(element, property) {
  return getComputedStyle(element).getPropertyValue(property);
}

export function setStyle(element, property, value) {
  element.style.setProperty(property, value);
}

export function setStyles(element, styles) {
  Object.assign(element.style, styles);
}

/* -----------------------------------------------------------------------
   SVG Helpers
   ----------------------------------------------------------------------- */
export const SVG_NS = 'http://www.w3.org/2000/svg';

export function createSVG(tag, attributes = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([key, value]) => {
    el.setAttribute(key, value);
  });
  return el;
}

export function createSVGElement(tag, attributes = {}, children = []) {
  const el = createSVG(tag, attributes);
  children.forEach(child => {
    if (child instanceof Node) {
      el.appendChild(child);
    }
  });
  return el;
}

export function setSVGAttributes(element, attributes) {
  Object.entries(attributes).forEach(([key, value]) => {
    element.setAttribute(key, value);
  });
}

export function pathLength(path) {
  if (path && typeof path.getTotalLength === 'function' && path.tagName === 'path') {
    return path.getTotalLength();
  }
  return 0;
}

export function getPointAtLength(path, length) {
  if (path && typeof path.getPointAtLength === 'function' && path.tagName === 'path') {
    return path.getPointAtLength(length);
  }
  return { x: 0, y: 0 };
}

export function createPath(data) {
  return createSVG('path', { d: data });
}

export function createCircle(cx, cy, r, attributes = {}) {
  return createSVG('circle', { cx, cy, r, ...attributes });
}

export function createLine(x1, y1, x2, y2, attributes = {}) {
  return createSVG('line', { x1, y1, x2, y2, ...attributes });
}

export function createRect(x, y, width, height, attributes = {}) {
  return createSVG('rect', { x, y, width, height, ...attributes });
}

export function createGroup(attributes = {}, children = []) {
  const g = createSVG('g', attributes);
  children.forEach(child => g.appendChild(child));
  return g;
}

export function createDefs(children = []) {
  const defs = createSVG('defs');
  children.forEach(child => defs.appendChild(child));
  return defs;
}

export function createGradient(type, id, stops, attributes = {}) {
  const gradient = createSVG(type, { id, ...attributes });
  stops.forEach(stop => {
    gradient.appendChild(createSVG('stop', stop));
  });
  return gradient;
}

export function createLinearGradient(id, stops, x1, y1, x2, y2) {
  return createGradient('linearGradient', id, stops, { x1, y1, x2, y2 });
}

export function createRadialGradient(id, stops, cx, cy, r, fx, fy) {
  return createGradient('radialGradient', id, stops, { cx, cy, r, fx, fy });
}

/* -----------------------------------------------------------------------
   ViewBox Helpers
   ----------------------------------------------------------------------- */
export function createViewBox(width, height, x = 0, y = 0) {
  return `${x} ${y} ${width} ${height}`;
}

export function preserveAspectRatio(align = 'xMidYMid', meetOrSlice = 'meet') {
  return `${align} ${meetOrSlice}`;
}

export function fitViewBoxToContainer(svg, container, padding = 0) {
  const rect = container.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = Math.min(
    (rect.width - padding * 2) / vb.width,
    (rect.height - padding * 2) / vb.height
  );
  const tx = (rect.width - vb.width * scale) / 2;
  const ty = (rect.height - vb.height * scale) / 2;
  svg.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  svg.style.transformOrigin = '0 0';
}

/* -----------------------------------------------------------------------
   Color Helpers
   ----------------------------------------------------------------------- */
export function hexToRgb(hex) {
  // Handle 3-char hex (#rgb) and 6-char hex (#rrggbb)
  const shorthand = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(hex);
  if (shorthand) {
    return {
      r: parseInt(shorthand[1] + shorthand[1], 16),
      g: parseInt(shorthand[2] + shorthand[2], 16),
      b: parseInt(shorthand[3] + shorthand[3], 16),
    };
  }

  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

export function rgbToHex(r, g, b) {
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

export function interpolateColor(color1, color2, t) {
  const c1 = hexToRgb(color1);
  const c2 = hexToRgb(color2);
  if (!c1 || !c2) return color1;
  const r = Math.round(lerp(c1.r, c2.r, t));
  const g = Math.round(lerp(c1.g, c2.g, t));
  const b = Math.round(lerp(c1.b, c2.b, t));
  return rgbToHex(r, g, b);
}

/* -----------------------------------------------------------------------
   Debounce & Throttle
   ----------------------------------------------------------------------- */
export function debounce(fn, delay) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

export function throttle(fn, limit) {
  let inThrottle;
  return (...args) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

/* -----------------------------------------------------------------------
   Animation Frame Loop
   ----------------------------------------------------------------------- */
export function rafLoop(callback) {
  let running = true;
  function loop() {
    if (!running) return;
    callback();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return () => {
    running = false;
  };
}

/* -----------------------------------------------------------------------
   Promise Helpers
   ----------------------------------------------------------------------- */
export function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function waitForFrame(count = 1) {
  return new Promise(resolve => {
    let frames = 0;
    function check() {
      frames++;
      if (frames >= count) {
        resolve();
      } else {
        requestAnimationFrame(check);
      }
    }
    requestAnimationFrame(check);
  });
}

/* -----------------------------------------------------------------------
   Device/Environment Detection
   ----------------------------------------------------------------------- */
export const device = {
  isMobile: () => window.innerWidth < 768,
  isTablet: () => window.innerWidth >= 768 && window.innerWidth < 1024,
  isDesktop: () => window.innerWidth >= 1024,
  isTouch: () => 'ontouchstart' in window || navigator.maxTouchPoints > 0,
  isIOS: () => /iPad|iPhone|iPod/.test(navigator.userAgent),
  isAndroid: () => /Android/.test(navigator.userAgent),
  prefersReducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  prefersDark: () => window.matchMedia('(prefers-color-scheme: dark)').matches,
};

/* -----------------------------------------------------------------------
   Unique ID Generator
   ----------------------------------------------------------------------- */
let idCounter = 0;
export function uniqueId(prefix = 'id') {
  return `${prefix}-${++idCounter}-${Math.random().toString(36).slice(2, 9)}`;
}

/* -----------------------------------------------------------------------
   Data Attribute Helpers
   ----------------------------------------------------------------------- */
export function getData(element, key, defaultValue = null) {
  const value = element.dataset[key];
  if (value === undefined) return defaultValue;
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (!isNaN(value) && value !== '') return Number(value);
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function setData(element, key, value) {
  element.dataset[key] = typeof value === 'object' ? JSON.stringify(value) : value;
}

/* -----------------------------------------------------------------------
   Class List Helpers
   ----------------------------------------------------------------------- */
export function toggleClass(element, className, force) {
  return element.classList.toggle(className, force);
}

export function addClass(element, ...classes) {
  element.classList.add(...classes);
}

export function removeClass(element, ...classes) {
  element.classList.remove(...classes);
}

export function hasClass(element, className) {
  return element.classList.contains(className);
}

/* -----------------------------------------------------------------------
   Export All
   ----------------------------------------------------------------------- */
export default {
  lerp,
  clamp,
  mapRange,
  round,
  random,
  degToRad,
  radToDeg,
  easing,
  $,
  $$,
  createElement,
  setAttributes,
  getRect,
  getStyle,
  setStyle,
  setStyles,
  SVG_NS,
  createSVG,
  createSVGElement,
  setSVGAttributes,
  pathLength,
  getPointAtLength,
  createPath,
  createCircle,
  createLine,
  createRect,
  createGroup,
  createDefs,
  createGradient,
  createLinearGradient,
  createRadialGradient,
  createViewBox,
  preserveAspectRatio,
  fitViewBoxToContainer,
  hexToRgb,
  rgbToHex,
  interpolateColor,
  debounce,
  throttle,
  rafLoop,
  wait,
  waitForFrame,
  device,
  uniqueId,
  getData,
  setData,
  toggleClass,
  addClass,
  removeClass,
  hasClass,
};
