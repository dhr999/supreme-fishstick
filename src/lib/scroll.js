/* ==========================================================================
   Scroll Configuration - ScrollTrigger Defaults, Setup, Refresh Logic
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { mediaQueries, easings, durations } from './motion.js';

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
   Default ScrollTrigger Options (internal use only)
   ----------------------------------------------------------------------- */
const scrollDefaults = {
  // Scrub defaults
  scrub: {
    scrub: 1,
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
    markers: false,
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
    end: '+=300%',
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

/* -----------------------------------------------------------------------
   Initialize Scroll System
   ----------------------------------------------------------------------- */
export async function initScroll() {
  gsap.defaults({
    ease: easings.power2.out,
    duration: durations.normal,
  });

  document.documentElement.style.scrollBehavior = 'smooth';

  console.log('[Scroll] Initialized');

  return {
    refresh: () => ScrollTrigger.refresh(),
    kill: () => ScrollTrigger.getAll().forEach((st) => st.kill()),
  };
}