/* ==========================================================================
   Chart SVG Helpers - Reusable SVG creation utilities for charts
   ========================================================================== */

import { gsap } from 'gsap';
import {
  createSVG,
  createSVGElement,
  createPath,
  createCircle,
  createLine,
  createGroup,
  createDefs,
  createLinearGradient,
  createRadialGradient,
  pathLength,
  getPointAtLength,
  SVG_NS,
} from '../../lib/utils.js';

/* -----------------------------------------------------------------------
   Chart Container Factory
   ----------------------------------------------------------------------- */
export function createChartContainer(width = 400, height = 400, className = '') {
  const svg = createSVG('svg', {
    viewBox: `0 0 ${width} ${height}`,
    preserveAspectRatio: 'xMidYMid meet',
    class: `chart-svg ${className}`,
    role: 'img',
    'aria-hidden': 'true',
  });

  const defs = createDefs();
  svg.appendChild(defs);

  return { svg, defs };
}

/* -----------------------------------------------------------------------
   Gradient Creators for Charts
   ----------------------------------------------------------------------- */
export function addHeartGradient(defs, id = 'heart-gradient') {
  const gradient = createLinearGradient(
    id,
    [
      { offset: '0%', 'stop-color': 'var(--color-primary-400)', 'stop-opacity': '1' },
      { offset: '50%', 'stop-color': 'var(--color-primary-500)', 'stop-opacity': '1' },
      { offset: '100%', 'stop-color': 'var(--color-primary-600)', 'stop-opacity': '1' },
    ],
    '0%',
    '0%',
    '100%',
    '100%'
  );
  defs.appendChild(gradient);
  return gradient;
}

export function addRingGradient(defs, id, color1, color2) {
  const gradient = createLinearGradient(
    id,
    [
      { offset: '0%', 'stop-color': color1, 'stop-opacity': '1' },
      { offset: '100%', 'stop-color': color2, 'stop-opacity': '1' },
    ],
    '0%',
    '0%',
    '100%',
    '100%'
  );
  defs.appendChild(gradient);
  return gradient;
}

export function addGoldGradient(defs, id = 'gold-gradient') {
  const gradient = createLinearGradient(
    id,
    [
      { offset: '0%', 'stop-color': '#f5d742', 'stop-opacity': '1' },
      { offset: '50%', 'stop-color': '#d4af37', 'stop-opacity': '1' },
      { offset: '100%', 'stop-color': '#c9a84c', 'stop-opacity': '1' },
    ],
    '0%',
    '0%',
    '100%',
    '100%'
  );
  defs.appendChild(gradient);
  return gradient;
}

export function addRoseGradient(defs, id = 'rose-gradient') {
  const gradient = createLinearGradient(
    id,
    [
      { offset: '0%', 'stop-color': '#f8c8cc', 'stop-opacity': '1' },
      { offset: '50%', 'stop-color': '#e8b4b8', 'stop-opacity': '1' },
      { offset: '100%', 'stop-color': '#d89aa0', 'stop-opacity': '1' },
    ],
    '0%', '0%', '100%', '100%'
  );
  defs.appendChild(gradient);
  return gradient;
}

export function addPathGradient(defs, id = 'path-gradient') {
  const gradient = createLinearGradient(
    id,
    [
      { offset: '0%', 'stop-color': 'var(--color-secondary-300)', 'stop-opacity': '0.5' },
      { offset: '50%', 'stop-color': 'var(--color-primary-400)', 'stop-opacity': '0.8' },
      { offset: '100%', 'stop-color': 'var(--color-primary-500)', 'stop-opacity': '1' },
    ],
    '0%', '0%', '100%', '0%'
  );
  defs.appendChild(gradient);
  return gradient;
}

export function addGlowFilter(
  defs,
  id = 'glow',
  stdDeviation = 4,
  color = 'var(--color-primary-500)'
) {
  const filter = createSVG('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' });
  const feGaussianBlur = createSVG('feGaussianBlur', { stdDeviation, result: 'coloredBlur' });
  const feMerge = createSVG('feMerge');
  const feMergeNode1 = createSVG('feMergeNode', { in: 'coloredBlur' });
  const feMergeNode2 = createSVG('feMergeNode', { in: 'SourceGraphic' });
  feMerge.appendChild(feMergeNode1);
  feMerge.appendChild(feMergeNode2);
  filter.appendChild(feGaussianBlur);
  filter.appendChild(feMerge);
  defs.appendChild(filter);
  return filter;
}

export function addDropShadowFilter(
  defs,
  id = 'drop-shadow',
  dx = 0,
  dy = 4,
  stdDeviation = 8,
  opacity = 0.15
) {
  const filter = createSVG('filter', { id, x: '-20%', y: '-20%', width: '140%', height: '140%' });
  const feDropShadow = createSVG('feDropShadow', {
    dx,
    dy,
    stdDeviation,
    'flood-color': 'var(--color-secondary-900)',
    'flood-opacity': opacity,
  });
  filter.appendChild(feDropShadow);
  defs.appendChild(filter);
  return filter;
}

/* -----------------------------------------------------------------------
   Path Animation Helpers (stroke-dasharray technique)
   ----------------------------------------------------------------------- */
export function preparePathForDrawing(pathElement) {
  const length = pathLength(pathElement);
  pathElement.style.strokeDasharray = length;
  pathElement.style.strokeDashoffset = length;
  pathElement.getBoundingClientRect();
  return length;
}

export function animatePathDraw(pathElement, progress, length = null) {
  const len = length || pathLength(pathElement);
  const offset = len * (1 - progress);
  pathElement.style.strokeDashoffset = offset;
  return offset;
}

export function createDrawTimeline(pathElement, duration = 1, ease = 'power2.inOut') {
  const length = preparePathForDrawing(pathElement);
  return {
    length,
    play: (delay = 0) => {
      return gsap.to(pathElement, {
        strokeDashoffset: 0,
        duration,
        ease,
        delay,
      });
    },
    reverse: (duration = 0.5) => {
      return gsap.to(pathElement, {
        strokeDashoffset: length,
        duration,
        ease: 'power2.in',
      });
    },
    setProgress: progress => {
      animatePathDraw(pathElement, progress, length);
    },
  };
}

/* -----------------------------------------------------------------------
   Marker/Point Helpers
   ----------------------------------------------------------------------- */
export function createMarker(cx, cy, r = 6, className = '', attributes = {}) {
  return createCircle(cx, cy, r, {
    class: `chart-marker ${className}`,
    ...attributes,
  });
}

export function createMilestoneMarker(cx, cy, index, data = {}) {
  const group = createGroup({ class: 'milestone-marker' });

  const outerRing = createCircle(cx, cy, 14, {
    class: 'milestone-ring-outer',
    fill: 'none',
    stroke: 'var(--color-ring-gold)',
    'stroke-width': 2,
    opacity: 0,
  });

  const innerDot = createCircle(cx, cy, 6, {
    class: 'milestone-dot',
    fill: 'var(--color-ring-gold)',
    opacity: 0,
  });

  const pulseRing = createCircle(cx, cy, 14, {
    class: 'milestone-pulse',
    fill: 'none',
    stroke: 'var(--color-ring-gold)',
    'stroke-width': 2,
    opacity: 0,
  });

  const label = createSVG('text', {
    x: cx,
    y: cy - 22,
    'text-anchor': 'middle',
    class: 'milestone-label',
    'font-size': '11px',
    fill: 'var(--color-text-secondary)',
    opacity: 0,
  });
  label.textContent = data.label || '';

  const date = createSVG('text', {
    x: cx,
    y: cy - 34,
    'text-anchor': 'middle',
    class: 'milestone-date',
    'font-size': '10px',
    fill: 'var(--color-text-muted)',
    opacity: 0,
  });
  date.textContent = data.date || '';

  group.appendChild(pulseRing);
  group.appendChild(outerRing);
  group.appendChild(innerDot);
  group.appendChild(label);
  group.appendChild(date);

  // Track all owned animations for cleanup
  let animateInTimeline = null;
  let animateOutTween = null;
  let activeTweens = [];

  function killAllOwnedAnimations() {
    animateInTimeline?.kill();
    animateOutTween?.kill();
    activeTweens.forEach(tween => tween?.kill());
    animateInTimeline = null;
    animateOutTween = null;
    activeTweens = [];
  }

  function killEntranceAndActive() {
    animateInTimeline?.kill();
    activeTweens.forEach(tween => tween?.kill());
    animateInTimeline = null;
    activeTweens = [];
  }

  return {
    element: group,
    outerRing,
    innerDot,
    pulseRing,
    label,
    date,
    animateIn: (delay = 0) => {
      // Kill any previous entrance and active animations before starting new
      killEntranceAndActive();

      const tl = gsap.timeline({ delay });
      tl.to(innerDot, {
        opacity: 1,
        scale: 1,
        duration: 0.4,
        ease: 'back.out(1.7)',
        transformOrigin: 'center center',
      })
        .to(outerRing, { opacity: 1, duration: 0.3, ease: 'power2.out' }, '-=0.2')
        .to(label, { opacity: 1, y: -2, duration: 0.3, ease: 'power2.out' }, '-=0.1')
        .to(date, { opacity: 1, y: -2, duration: 0.3, ease: 'power2.out' }, '-=0.1')
        .to(
          pulseRing,
          {
            opacity: 0.6,
            scale: 2,
            duration: 1.5,
            ease: 'power1.out',
            repeat: -1,
            transformOrigin: 'center center',
          },
          '-=0.3'
        );
      animateInTimeline = tl;
      return tl;
    },
    animateOut: () => {
      // Kill entrance timeline including its repeating pulse before animating out
      animateInTimeline?.kill();
      animateInTimeline = null;

      const tween = gsap.to([innerDot, outerRing, label, date, pulseRing], {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
      });
      animateOutTween = tween;
      return tween;
    },
    setActive: active => {
      // Only animate label color, not opacity. Visibility is controlled by animateIn/animateOut.
      // Kill only previous color tweens, not entrance/exit animations.
      activeTweens.forEach(tween => tween?.kill());
      activeTweens = [];
      const tween = gsap.to(label, {
        fill: active ? 'var(--color-primary-500)' : 'var(--color-text-secondary)',
        duration: 0.3,
      });
      activeTweens.push(tween);
    },
    cleanup: () => {
      killAllOwnedAnimations();
    },
  };
}

/* -----------------------------------------------------------------------
   Text on Path Helper
   ----------------------------------------------------------------------- */
export function createTextOnPath(defs, pathId, text, attributes = {}) {
  const textPath = createSVG('textPath', {
    href: `#${pathId}`,
    ...attributes,
  });
  textPath.textContent = text;

  const textEl = createSVG('text', { class: 'text-on-path' });
  textEl.appendChild(textPath);

  defs.appendChild(textEl);
  return textEl;
}

/* -----------------------------------------------------------------------
   Particle/Confetti Helpers
   ----------------------------------------------------------------------- */
export function createParticle(x, y, size = 4, color = 'var(--color-primary-500)') {
  return createCircle(x, y, size, {
    class: 'chart-particle',
    fill: color,
    opacity: 0,
  });
}

export function createSparkle(cx, cy, size = 8, color = 'var(--color-ring-gold)') {
  const group = createGroup({ class: 'sparkle' });

  const line1 = createLine(cx - size, cy, cx + size, cy, {
    stroke: color,
    'stroke-width': 1.5,
    'stroke-linecap': 'round',
  });
  const line2 = createLine(cx, cy - size, cx, cy + size, {
    stroke: color,
    'stroke-width': 1.5,
    'stroke-linecap': 'round',
  });

  const line3 = createLine(cx - size * 0.7, cy - size * 0.7, cx + size * 0.7, cy + size * 0.7, {
    stroke: color,
    'stroke-width': 1,
    'stroke-linecap': 'round',
    opacity: 0.6,
  });
  const line4 = createLine(cx - size * 0.7, cy + size * 0.7, cx + size * 0.7, cy - size * 0.7, {
    stroke: color,
    'stroke-width': 1,
    'stroke-linecap': 'round',
    opacity: 0.6,
  });

  group.appendChild(line1);
  group.appendChild(line2);
  group.appendChild(line3);
  group.appendChild(line4);

  return group;
}

export function animateSparkle(sparkleGroup, delay = 0) {
  const lines = sparkleGroup.querySelectorAll('line');
  const tl = gsap.timeline({ delay });
  tl.fromTo(
    lines,
    { scale: 0, rotation: -45, opacity: 1, transformOrigin: 'center center' },
    { scale: 1, rotation: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)', stagger: 0.02 }
  ).to(
    lines,
    { scale: 0, rotation: 45, opacity: 0, duration: 0.5, ease: 'power2.in', stagger: 0.02 },
    '+=0.3'
  );
  return tl;
}

/* -----------------------------------------------------------------------
   Responsive SVG Sizing
   ----------------------------------------------------------------------- */
export function makeResponsive(svg, container, options = {}) {
  const { padding = 0, maxWidth = '100%', maxHeight = '100%' } = options;

  svg.style.width = maxWidth;
  svg.style.height = maxHeight;
  svg.style.maxWidth = '100%';
  svg.style.maxHeight = '100%';

  if (!svg.viewBox.baseVal.width || !svg.viewBox.baseVal.height) {
    const rect = container.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
  }

  return svg;
}

/* -----------------------------------------------------------------------
   Chart Theme Application
   ----------------------------------------------------------------------- */
export function applyChartTheme(svg, theme = 'default') {
  svg.classList.add(`chart-theme-${theme}`);
  svg.style.setProperty('--chart-stroke', 'var(--chart-path-color)');
  svg.style.setProperty('--chart-stroke-active', 'var(--chart-path-color-active)');
  svg.style.setProperty('--chart-fill', 'var(--color-primary-500)');
  svg.style.setProperty('--chart-gold', 'var(--color-ring-gold)');
  svg.style.setProperty('--chart-rose', 'var(--color-ring-rose)');
}

export default {
  createChartContainer,
  addHeartGradient,
  addRingGradient,
  addGoldGradient,
  addRoseGradient,
  addPathGradient,
  addGlowFilter,
  addDropShadowFilter,
  preparePathForDrawing,
  animatePathDraw,
  createDrawTimeline,
  createMarker,
  createMilestoneMarker,
  createTextOnPath,
  createParticle,
  createSparkle,
  animateSparkle,
  makeResponsive,
  applyChartTheme,
};
