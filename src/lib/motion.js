/* ==========================================================================
   Motion Utilities - Reduced Motion, MatchMedia, Shared Easings
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Reduced Motion Detection
   ----------------------------------------------------------------------- */
export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const reducedMotionMediaQuery = '(prefers-reduced-motion: reduce)';

/* -----------------------------------------------------------------------
   Breakpoint Media Queries (matching tokens.css)
   ----------------------------------------------------------------------- */
export const mediaQueries = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
  wide: '(min-width: 1280px)',
  reducedMotion: reducedMotionMediaQuery,
  noReducedMotion: `(not ${reducedMotionMediaQuery})`,
  hover: '(hover: hover)',
  noHover: '(hover: none)',
  dark: '(prefers-color-scheme: dark)',
  light: '(prefers-color-scheme: light)',
};

/* -----------------------------------------------------------------------
   GSAP MatchMedia Helper
   Creates responsive GSAP contexts that auto-cleanup on breakpoint change
   ----------------------------------------------------------------------- */
export function createMatchMedia() {
  return gsap.matchMedia();
}

/* -----------------------------------------------------------------------
   Shared Easings (matching CSS tokens)
   ----------------------------------------------------------------------- */
export const easings = {
  // Standard
  linear: 'none',
  in: 'power1.in',
  out: 'power1.out',
  inOut: 'power1.inOut',

  // Power variants
  power1: { in: 'power1.in', out: 'power1.out', inOut: 'power1.inOut' },
  power2: { in: 'power2.in', out: 'power2.out', inOut: 'power2.inOut' },
  power3: { in: 'power3.in', out: 'power3.out', inOut: 'power3.inOut' },
  power4: { in: 'power4.in', out: 'power4.out', inOut: 'power4.inOut' },

  // Expo
  expo: { in: 'expo.in', out: 'expo.out', inOut: 'expo.inOut' },

  // Back (overshoot)
  back: { in: 'back.in(1.7)', out: 'back.out(1.7)', inOut: 'back.inOut(1.7)' },

  // Elastic
  elastic: { in: 'elastic.in(1, 0.3)', out: 'elastic.out(1, 0.3)', inOut: 'elastic.inOut(1, 0.3)' },

  // Custom for scrub (linear feel)
  scrub: 'none',
  scrubSmooth: 'power1.inOut',

  // Entrance animations
  entrance: 'power3.out',
  entranceSlow: 'expo.out',

  // Exit animations
  exit: 'power2.in',
  exitFast: 'power3.in',
};

/* -----------------------------------------------------------------------
   Duration Constants (ms)
   ----------------------------------------------------------------------- */
export const durations = {
  fast: 0.15,
  normal: 0.3,
  slow: 0.5,
  slower: 0.8,
  slowest: 1.2,
  entrance: 1.0,
  entranceSlow: 1.5,
};

/* -----------------------------------------------------------------------
   Stagger Helpers
   ----------------------------------------------------------------------- */
export const stagger = {
  fast: 0.05,
  normal: 0.1,
  slow: 0.15,
  slower: 0.2,
  fromCenter: { amount: 0.3, from: 'center' },
  fromStart: { amount: 0.3, from: 'start' },
  fromEnd: { amount: 0.3, from: 'end' },
};

/* -----------------------------------------------------------------------
   Reduced Motion GSAP Config
   ----------------------------------------------------------------------- */
export function setupReducedMotion() {
  const mm = createMatchMedia();

  mm.add(reducedMotionMediaQuery, () => {
    // Disable all ScrollTrigger scrub animations
    ScrollTrigger.getAll().forEach((st) => {
      if (st.vars.scrub !== false && st.vars.scrub !== 0) {
        st.vars.scrub = 0;
        st.animation?.progress(1);
      }
    });

    // Disable pinning on mobile for reduced motion
    ScrollTrigger.getAll().forEach((st) => {
      if (st.vars.pin) {
        st.vars.pin = false;
      }
    });

    // Set global GSAP defaults for reduced motion
    gsap.defaults({
      duration: 0,
      ease: 'none',
    });

    // Kill all existing animations and set to end state
    gsap.globalTimeline.clear();
  });

  return mm;
}

/* -----------------------------------------------------------------------
   Safe Animation Wrapper
   Respects reduced motion automatically
   ----------------------------------------------------------------------- */
export function animate(element, vars, options = {}) {
  const { reducedMotion = 'skip' } = options; // 'skip' | 'instant' | 'animate'

  if (prefersReducedMotion()) {
    if (reducedMotion === 'skip') {
      return gsap.set(element, { ...vars, immediateRender: true });
    }
    if (reducedMotion === 'instant') {
      return gsap.to(element, { ...vars, duration: 0, ease: 'none' });
    }
  }

  return gsap.to(element, vars);
}

export function animateFrom(element, vars, options = {}) {
  const { reducedMotion = 'skip' } = options;

  if (prefersReducedMotion()) {
    if (reducedMotion === 'skip') {
      return gsap.set(element, { immediateRender: true });
    }
    if (reducedMotion === 'instant') {
      return gsap.fromTo(element, vars, { ...vars, duration: 0, ease: 'none', immediateRender: false });
    }
  }

  return gsap.from(element, vars);
}

/* -----------------------------------------------------------------------
   Timeline Factory with Reduced Motion Support
   ----------------------------------------------------------------------- */
export function createTimeline(options = {}) {
  const { reducedMotion = 'skip' } = options;

  if (prefersReducedMotion() && reducedMotion === 'skip') {
    // Return a mock timeline that executes immediately
    const mockTl = {
      _paused: false,
      _callbacks: [],
      to: function(target, vars) {
        gsap.set(target, { ...vars, immediateRender: true });
        return this;
      },
      from: function(target, vars) {
        gsap.set(target, { immediateRender: true });
        return this;
      },
      fromTo: function(target, fromVars, toVars) {
        gsap.set(target, { ...toVars, immediateRender: true });
        return this;
      },
      set: function(target, vars) {
        gsap.set(target, { ...vars, immediateRender: true });
        return this;
      },
      call: function(callback) {
        callback();
        return this;
      },
      add: function() { return this; },
      play: function() { return this; },
      pause: function() { return this; },
      progress: function(v) { return v === undefined ? 1 : this; },
      timeScale: function() { return this; },
      kill: function() { return this; },
      then: function(cb) { cb(); return this; },
    };
    return mockTl;
  }

  return gsap.timeline(options);
}

/* -----------------------------------------------------------------------
   ScrollTrigger Batch Helper for IntersectionObserver-like behavior
   ----------------------------------------------------------------------- */
export function batchTrigger(elements, options = {}) {
  const {
    onEnter,
    onLeave,
    onEnterBack,
    onLeaveBack,
    interval = 0.1,
    ...scrollTriggerOptions
  } = options;

  return ScrollTrigger.batch(elements, {
    interval,
    onEnter: (elements, triggers) => onEnter?.(elements, triggers),
    onLeave: (elements, triggers) => onLeave?.(elements, triggers),
    onEnterBack: (elements, triggers) => onEnterBack?.(elements, triggers),
    onLeaveBack: (elements, triggers) => onLeaveBack?.(elements, triggers),
    ...scrollTriggerOptions,
  });
}

/* -----------------------------------------------------------------------
   Viewport Helpers
   ----------------------------------------------------------------------- */
export function isInViewport(element, threshold = 0) {
  const rect = element.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const vw = window.innerWidth || document.documentElement.clientWidth;

  return (
    rect.bottom >= threshold * vh &&
    rect.top <= (1 - threshold) * vh &&
    rect.right >= threshold * vw &&
    rect.left <= (1 - threshold) * vw
  );
}

export function getScrollProgress(element, start = 'top bottom', end = 'bottom top') {
  const st = ScrollTrigger.create({
    trigger: element,
    start,
    end,
    onUpdate: () => {},
  });
  const progress = st.progress;
  st.kill();
  return progress;
}

/* -----------------------------------------------------------------------
   Font Load Helper - Call ScrollTrigger.refresh() after fonts load
   ----------------------------------------------------------------------- */
export async function waitForFonts() {
  if (!document.fonts) return;

  try {
    await document.fonts.ready;
    // Small delay to ensure layout settles
    await new Promise((r) => requestAnimationFrame(r));
    ScrollTrigger.refresh();
  } catch (e) {
    console.warn('Font loading failed:', e);
    ScrollTrigger.refresh();
  }
}

/* -----------------------------------------------------------------------
   Image Load Helper
   ----------------------------------------------------------------------- */
export function waitForImages(selector = 'img') {
  const images = Array.from(document.querySelectorAll(selector));
  const promises = images.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  });
  return Promise.all(promises);
}

/* -----------------------------------------------------------------------
   Initialize All Motion Systems
   ----------------------------------------------------------------------- */
export async function initMotion() {
  // Setup reduced motion handling
  const mm = setupReducedMotion();

  // Wait for fonts and images, then refresh ScrollTrigger
  await Promise.all([waitForFonts(), waitForImages()]);

  // Initial refresh
  ScrollTrigger.refresh();

  // Refresh on resize (debounced)
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 100);
  });

  return mm;
}

export default {
  prefersReducedMotion,
  mediaQueries,
  createMatchMedia,
  easings,
  durations,
  stagger,
  setupReducedMotion,
  animate,
  animateFrom,
  createTimeline,
  batchTrigger,
  isInViewport,
  getScrollProgress,
  waitForFonts,
  waitForImages,
  initMotion,
};