/* ==========================================================================
   Main Entry Point - Wedding Invitation
   Initializes all sections, scroll system, and global handlers
   ========================================================================== */

import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initScroll, SectionManager } from './lib/scroll.js';
import { initMotion, prefersReducedMotion } from './lib/motion.js';
import { initHeroSection, autoInitHero } from './sections/hero.js';
import { initJourneySection, autoInitJourney } from './sections/journey.js';
import { initCelebrationSection, autoInitCelebration } from './sections/celebration.js';
import { initForeverSection, autoInitForever } from './sections/forever.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Global State
   ----------------------------------------------------------------------- */
const sections = {};
let scrollSystem = null;
let motionSystem = null;

/* -----------------------------------------------------------------------
   Initialize All Sections
   ----------------------------------------------------------------------- */
function initSections() {
  // Hero section
  const heroEl = document.querySelector('[data-section="hero"]');
  if (heroEl) {
    sections.hero = initHeroSection(heroEl);
  }

  // Journey section
  const journeyEl = document.querySelector('[data-section="journey"]');
  if (journeyEl) {
    sections.journey = initJourneySection(journeyEl);
  }

  // Celebration section
  const celebrationEl = document.querySelector('[data-section="celebration"]');
  if (celebrationEl) {
    sections.celebration = initCelebrationSection(celebrationEl);
  }

  // Forever section
  const foreverEl = document.querySelector('[data-section="forever"]');
  if (foreverEl) {
    sections.forever = initForeverSection(foreverEl);
  }

  console.log('[App] Sections initialized:', Object.keys(sections));
}

/* -----------------------------------------------------------------------
   Refresh All ScrollTriggers
   ----------------------------------------------------------------------- */
function refreshAll() {
  ScrollTrigger.refresh();
  Object.values(sections).forEach((section) => {
    section?.refresh?.();
  });
}

/* -----------------------------------------------------------------------
   Handle Resize
   ----------------------------------------------------------------------- */
let resizeTimeout;
function handleResize() {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    refreshAll();
  }, 150);
}

/* -----------------------------------------------------------------------
   Handle Visibility Change (tab focus)
   ----------------------------------------------------------------------- */
function handleVisibilityChange() {
  if (!document.hidden) {
    // Tab became visible, refresh to ensure correct positions
    setTimeout(refreshAll, 100);
  }
}

/* -----------------------------------------------------------------------
   Keyboard Navigation
   ----------------------------------------------------------------------- */
function handleKeydown(event) {
  // Escape key - pause all animations
  if (event.key === 'Escape') {
    Object.values(sections).forEach((section) => {
      section?.chart?.pause?.();
    });
    ScrollTrigger.getAll().forEach((st) => st.pause());
  }

  // Space key - resume
  if (event.key === ' ') {
    Object.values(sections).forEach((section) => {
      section?.chart?.resume?.();
    });
    ScrollTrigger.getAll().forEach((st) => st.play());
  }
}

/* -----------------------------------------------------------------------
   Error Boundary
   ----------------------------------------------------------------------- */
window.addEventListener('error', (event) => {
  console.error('[App] Global error:', event.error);
  // Don't break the page, just log
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('[App] Unhandled rejection:', event.reason);
});

/* -----------------------------------------------------------------------
   Main Initialization
   ----------------------------------------------------------------------- */
async function init() {
  console.log('[App] Initializing Wedding Invitation...');

  try {
    // Initialize motion system (fonts, images, reduced motion)
    motionSystem = await initMotion();

    // Initialize scroll system
    scrollSystem = await initScroll();

    // Initialize all sections
    initSections();

    // Global event listeners
    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('keydown', handleKeydown);

    // Initial refresh after everything is set up
    setTimeout(refreshAll, 0);

    // Mark as loaded for CSS transitions
    document.documentElement.classList.add('is-loaded');

    console.log('[App] Initialization complete');

    // Expose for debugging
    window.__INVITATION__ = {
      sections,
      scrollSystem,
      motionSystem,
      gsap,
      ScrollTrigger,
      refresh: refreshAll,
    };

  } catch (error) {
    console.error('[App] Initialization failed:', error);
    // Show fallback content
    document.documentElement.classList.add('is-error');
  }
}

/* -----------------------------------------------------------------------
   Cleanup (for SPA navigation or testing)
   ----------------------------------------------------------------------- */
function destroy() {
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('visibilitychange', handleVisibilityChange);
  document.removeEventListener('keydown', handleKeydown);

  Object.values(sections).forEach((section) => {
    section?.kill?.();
  });

  motionSystem?.kill?.();
  scrollSystem?.kill?.();
  ScrollTrigger.getAll().forEach((st) => st.kill());

  console.log('[App] Destroyed');
}

// Export for testing
export { init, destroy, sections, refreshAll };

/* -----------------------------------------------------------------------
   Auto-initialize on DOM ready
   ----------------------------------------------------------------------- */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
