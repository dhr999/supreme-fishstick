/* ==========================================================================
   Scroll Configuration - ScrollTrigger Defaults, Setup, Refresh Logic
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mediaQueries, easings, durations, initMotion } from './motion.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   ScrollTrigger Global Configuration
   ----------------------------------------------------------------------- */
ScrollTrigger.config({
  limitCallbacks: true,
  ignoreMobileResize: true,
  autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load',
});

/* -----------------------------------------------------------------------
   Default ScrollTrigger Options
   ----------------------------------------------------------------------- */
export const scrollDefaults = {
  // Scrub defaults
  scrub: {
    scrub: 1,                    // Smooth scrub with 1s lag
    ease: easings.scrubSmooth,
    immediateRender: true,
  },

  // Pin defaults
  pin: {
    pin: true,
    pinSpacing: true,
    anticipatePin: 1,
  },

  // Trigger position defaults
  trigger: {
    start: 'top 80%',
    end: 'bottom 20%',
    toggleActions: 'play none none reverse',
  },

  // Full viewport section defaults
  section: {
    start: 'top top',
    end: 'bottom bottom',
    pin: true,
    pinSpacing: true,
    anticipatePin: 1,
    scrub: 1,
  },

  // Development markers
  markers: {
    markers: false, // Set to true for debugging
    id: 'debug',
  },
};

/* -----------------------------------------------------------------------
   Create Standard ScrollTrigger Configs
   ----------------------------------------------------------------------- */

// Scrubbed animation tied to scroll position
export function createScrubConfig(custom = {}) {
  return {
    ...scrollDefaults.scrub,
    ...scrollDefaults.trigger,
    ...custom,
  };
}

// Pinned section with scrub
export function createPinnedScrubConfig(custom = {}) {
  return {
    ...scrollDefaults.section,
    ...custom,
  };
}

// Pinned section with stepped animations (text steps)
export function createPinnedStepsConfig(custom = {}) {
  return {
    ...scrollDefaults.pin,
    start: 'top top',
    end: '+=300%', // 3x viewport height for steps
    pin: true,
    pinSpacing: true,
    anticipatePin: 1,
    scrub: false,
    toggleActions: 'play none none reverse',
    ...custom,
  };
}

// Simple reveal (no pin, no scrub)
export function createRevealConfig(custom = {}) {
  return {
    ...scrollDefaults.trigger,
    scrub: false,
    ...custom,
  };
}

// Mobile-first: different config for mobile
export function createResponsiveConfig(desktopConfig, mobileConfig = {}) {
  return {
    ...desktopConfig,
    ...mobileConfig,
  };
}

/* -----------------------------------------------------------------------
   MatchMedia-based Responsive ScrollTriggers
   ----------------------------------------------------------------------- */
export function createResponsiveScrollTriggers(configs) {
  const mm = gsap.matchMedia();
  const contexts = [];

  // Desktop (min-width: 768px) - full pinned/scrub experience
  const desktopCtx = mm.add(mediaQueries.tablet, () => {
    configs.desktop?.forEach((config) => {
      const st = ScrollTrigger.create(config);
      contexts.push(st);
    });
  });
  contexts.push(desktopCtx);

  // Mobile (max-width: 767px) - simplified, no pin
  const mobileCtx = mm.add(mediaQueries.mobile, () => {
    configs.mobile?.forEach((config) => {
      const st = ScrollTrigger.create(config);
      contexts.push(st);
    });
  });
  contexts.push(mobileCtx);

  // Reduced motion - no scrub, no pin, instant
  const reducedCtx = mm.add(mediaQueries.reducedMotion, () => {
    configs.reduced?.forEach((config) => {
      const st = ScrollTrigger.create({
        ...config,
        scrub: 0,
        pin: false,
        toggleActions: 'play none none none',
        onEnter: (self) => self.animation?.progress(1),
      });
      contexts.push(st);
    });
  });
  contexts.push(reducedCtx);

  return {
    kill: () => contexts.forEach((ctx) => ctx.kill?.()),
    refresh: () => ScrollTrigger.refresh(),
  };
}

/* -----------------------------------------------------------------------
   Section Manager - Handles Multiple Scroll Sections
   ----------------------------------------------------------------------- */
export class SectionManager {
  constructor() {
    this.sections = [];
    this.triggers = [];
    this.mm = gsap.matchMedia();
  }

  addSection(section) {
    this.sections.push(section);
    return this;
  }

  init() {
    // Desktop experience
    this.mm.add(mediaQueries.tablet, () => {
      this.sections.forEach((section) => {
        if (section.desktop) {
          const st = section.desktop();
          if (st) this.triggers.push(st);
        }
      });
    });

    // Mobile experience
    this.mm.add(mediaQueries.mobile, () => {
      this.sections.forEach((section) => {
        if (section.mobile) {
          const st = section.mobile();
          if (st) this.triggers.push(st);
        }
      });
    });

    // Reduced motion
    this.mm.add(mediaQueries.reducedMotion, () => {
      this.sections.forEach((section) => {
        if (section.reduced) {
          const st = section.reduced();
          if (st) this.triggers.push(st);
        } else if (section.desktop) {
          // Fallback: run desktop but with reduced settings
          const st = section.desktop();
          if (st) {
            st.vars.scrub = 0;
            st.vars.pin = false;
            st.animation?.progress(1);
            this.triggers.push(st);
          }
        }
      });
    });

    return this;
  }

  refresh() {
    ScrollTrigger.refresh();
  }

  kill() {
    this.triggers.forEach((st) => st.kill?.());
    this.mm.kill();
    this.triggers = [];
  }

  getTriggers() {
    return this.triggers;
  }
}

/* -----------------------------------------------------------------------
   Scroll Position Utilities
   ----------------------------------------------------------------------- */
export function getScrollY() {
  return window.scrollY || window.pageYOffset;
}

export function getMaxScrollY() {
  return document.documentElement.scrollHeight - window.innerHeight;
}

export function getScrollProgress() {
  const y = getScrollY();
  const max = getMaxScrollY();
  return max > 0 ? y / max : 0;
}

export function scrollTo(target, options = {}) {
  const {
    offset = 0,
    duration = durations.slow,
    ease = easings.power2.inOut,
    onComplete,
  } = options;

  const targetElement = typeof target === 'string' ? document.querySelector(target) : target;
  if (!targetElement) return Promise.resolve();

  const targetY = targetElement.getBoundingClientRect().top + window.scrollY + offset;

  return new Promise((resolve) => {
    gsap.to(window, {
      scrollTo: { y: targetY, autoKill: true },
      duration,
      ease,
      onComplete: () => {
        onComplete?.();
        resolve();
      },
    });
  });
}

/* -----------------------------------------------------------------------
   Smooth Scroll (Optional - Lenis-like behavior without Lenis)
   ----------------------------------------------------------------------- */
export function enableNativeSmoothScroll() {
  // Already handled by CSS scroll-behavior: smooth
  // This is a placeholder for future Lenis integration
  document.documentElement.style.scrollBehavior = 'smooth';
}

export function disableNativeSmoothScroll() {
  document.documentElement.style.scrollBehavior = 'auto';
}

/* -----------------------------------------------------------------------
   Initialize Scroll System
   ----------------------------------------------------------------------- */
export async function initScroll() {
  // Initialize motion (fonts, images, reduced motion)
  await initMotion();

  // Set GSAP defaults for scroll animations
  gsap.defaults({
    ease: easings.power2.out,
    duration: durations.normal,
  });

  // Enable smooth scroll
  enableNativeSmoothScroll();

  console.log('[Scroll] Initialized');

  return {
    refresh: () => ScrollTrigger.refresh(),
    kill: () => ScrollTrigger.getAll().forEach((st) => st.kill()),
  };
}

/* -----------------------------------------------------------------------
   Debug Helpers
   ----------------------------------------------------------------------- */
export function enableDebugMarkers() {
  ScrollTrigger.getAll().forEach((st) => {
    if (st.vars.markers !== true) {
      st.vars.markers = true;
      st.refresh();
    }
  });
}

export function disableDebugMarkers() {
  ScrollTrigger.getAll().forEach((st) => {
    st.vars.markers = false;
    st.refresh();
  });
}

export function logAllTriggers() {
  ScrollTrigger.getAll().forEach((st, i) => {
    console.log(`[Trigger ${i}]`, {
      id: st.vars.id,
      trigger: st.trigger,
      start: st.start,
      end: st.end,
      pin: st.vars.pin,
      scrub: st.vars.scrub,
      progress: st.progress,
      direction: st.direction,
    });
  });
}

export default {
  scrollDefaults,
  createScrubConfig,
  createPinnedScrubConfig,
  createPinnedStepsConfig,
  createRevealConfig,
  createResponsiveConfig,
  createResponsiveScrollTriggers,
  SectionManager,
  getScrollY,
  getMaxScrollY,
  getScrollProgress,
  scrollTo,
  enableNativeSmoothScroll,
  disableNativeSmoothScroll,
  initScroll,
  enableDebugMarkers,
  disableDebugMarkers,
  logAllTriggers,
};