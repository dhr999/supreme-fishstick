/* ==========================================================================
   Main Entry Point - Wedding Invitation
   Initializes all sections, scroll system, and global handlers
   ========================================================================== */

import './style.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initScroll } from './lib/scroll.js';
import { initMotion } from './lib/motion.js';
import { initIntroSection } from './sections/intro.js';
import { initHeroSection } from './sections/hero.js';
import { initJourneySection } from './sections/journey.js';
import { initCelebrationSection } from './sections/celebration.js';
import { initForeverSection } from './sections/forever.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Global State
   ----------------------------------------------------------------------- */
const sections = {};
let scrollSystem = null;

/* -----------------------------------------------------------------------
   Initialize All Sections
   ----------------------------------------------------------------------- */
function initSections() {
  // Create hero section first (entrance is deferred until intro completes)
  const heroEl = document.querySelector('[data-section="hero"]');
  if (heroEl) {
    sections.hero = initHeroSection(heroEl);
  }

  // Intro section (3D envelope) - auto-plays on load; .intro__open button acts as skip.
  // The intro handles: idle bow → untie (tails up/down) → flap open → card rise → fade → onOpened.
  // Reduced-motion or WebGL failure skips immediately and fires onOpened.
  const introEl = document.querySelector('.intro');
  if (introEl) {
    sections.intro = initIntroSection(introEl, {
      onOpened: () => {
        // Unlock body scroll (intro already does this, be safe)
        document.documentElement.classList.remove('intro-locked');
        document.body.classList.remove('intro-locked');
        // Play hero entrance once the envelope sequence completes (auto or skipped)
        if (sections.hero && typeof sections.hero.playEntrance === 'function') {
          sections.hero.playEntrance();
        }
        console.log('[App] Intro completed - hero entrance queued');
      },
    });
  } else {
    // No intro element - hero entrance plays immediately
    if (sections.hero && typeof sections.hero.playEntrance === 'function') {
      sections.hero.playEntrance();
    }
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
   Refresh All ScrollTriggers - single global refresh
   ----------------------------------------------------------------------- */
function refreshAll() {
  ScrollTrigger.refresh();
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
   Visibility change handling is now managed by ScrollTrigger's
   autoRefreshEvents config ('visibilitychange,DOMContentLoaded,load')
   ----------------------------------------------------------------------- */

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
    // Initialize motion system (fonts, images)
    await initMotion();

    // Initialize scroll system
    scrollSystem = await initScroll();

    // Initialize all sections
    initSections();

    // Global event listeners - single debounced resize
    window.addEventListener('resize', handleResize);

    // Initial refresh after everything is set up
    setTimeout(refreshAll, 0);

    console.log('[App] Initialization complete');

  } catch (error) {
    console.error('[App] Initialization failed:', error);
  }
}

/* -----------------------------------------------------------------------
   Cleanup (for SPA navigation or testing)
   ----------------------------------------------------------------------- */
function destroy() {
  window.removeEventListener('resize', handleResize);

  // Section-owned cleanup
  Object.values(sections).forEach((section) => {
    section?.kill?.();
  });

  // Single global ScrollTrigger sweep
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
