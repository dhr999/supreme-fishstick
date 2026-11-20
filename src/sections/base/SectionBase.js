import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Base class for all section modules.
 * Eliminates duplicate boilerplate across section implementations.
 */
export class SectionBase {
  /**
   * @param {HTMLElement} container - The section's root DOM element
   */
  constructor(container) {
    this.container = container;
    this.chart = null;
    this.mm = gsap.matchMedia();
    this.triggers = [];
    this.elements = {};
    this._reducedMotion = false;
  }

  /**
   * Initialize the section: cache elements, create chart, setup animations and responsive triggers.
   * Checks prefers-reduced-motion FIRST to avoid creating unnecessary animations.
   */
  init() {
    this.cacheElements();
    this.createChart();

    // Check reduced motion early
    this._reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (this._reducedMotion) {
      this.setFinalStates();
    }
    // Entrance animations now handled by CSS via .is-loaded class
    // Override setupEntranceAnimations() if custom JS entrance needed

    this.setupResponsiveTriggers();
  }

  // ========================================================================
  // Abstract methods (must be overridden by subclasses)
  // ========================================================================

  /**
   * Cache all DOM elements needed by the section.
   * Populate this.elements with references.
   */
  cacheElements() {
    throw new Error('cacheElements() must be implemented by subclass');
  }

  /**
   * Create the chart instance and assign to this.chart.
   */
  createChart() {
    throw new Error('createChart() must be implemented by subclass');
  }

  /**
   * Create GSAP entrance animation timeline.
   */
  setupEntranceAnimations() {
    throw new Error('setupEntranceAnimations() must be implemented by subclass');
  }

  /**
   * Create ScrollTrigger configs for mobile (default, < 768px).
   * @returns {Array<ScrollTrigger>} Array of ScrollTrigger instances
   */
  createMobileTriggers() {
    throw new Error('createMobileTriggers() must be implemented by subclass');
  }

  /**
   * Create ScrollTrigger configs for desktop (≥ 768px).
   * @returns {Array<ScrollTrigger>} Array of ScrollTrigger instances
   */
  createDesktopTriggers() {
    throw new Error('createDesktopTriggers() must be implemented by subclass');
  }

  /**
   * Set all elements to their final visible state.
   * Used for prefers-reduced-motion accessibility.
   */
  setFinalStates() {
    throw new Error('setFinalStates() must be implemented by subclass');
  }

  // ========================================================================
  // Responsive trigger management
  // ========================================================================

  /**
   * Setup responsive ScrollTriggers using gsap.matchMedia.
   * - Reduced motion checked in init() - if enabled, skip triggers and set final states
   * - Mobile triggers active by default (no media query)
   * - Desktop triggers activate at ≥768px with cleanup on breakpoint change
   * - Reduced motion listener for runtime changes (OS settings toggle)
   */
  setupResponsiveTriggers() {
    // If reduced motion was detected at init, skip all trigger creation
    if (this._reducedMotion) {
      return;
    }

    // Mobile triggers (default, no media query)
    this.triggers = this.createMobileTriggers();

    // Desktop triggers (≥768px) - returns cleanup function
    this.mm.add('(min-width: 768px)', () => {
      this.killTriggers(this.triggers);
      this.triggers = this.createDesktopTriggers();

      // Cleanup function: called when media query no longer matches
      return () => {
        this.killTriggers(this.triggers);
        this.triggers = this.createMobileTriggers();
      };
    });

    // Reduced motion listener for runtime changes (OS settings toggle)
    this.mm.add('(prefers-reduced-motion: reduce)', () => {
      this.killTriggers(this.triggers);
      this.triggers = [];
      this.setFinalStates();
    });
  }

  // ========================================================================
  // Helper methods
  // ========================================================================

  /**
   * Kill an array of ScrollTrigger instances.
   * @param {Array<ScrollTrigger>} triggers
   */
  killTriggers(triggers) {
    if (Array.isArray(triggers)) {
      triggers.forEach(trigger => {
        if (trigger && typeof trigger.kill === 'function') {
          trigger.kill();
        }
      });
    }
  }

  /**
   * Destroy all triggers, matchMedia, and chart instance.
   * Call when section is unmounted or no longer needed.
   */
  kill() {
    this.killTriggers(this.triggers);
    this.triggers = [];

    if (this.mm) {
      this.mm.kill();
      this.mm = null;
    }

    if (this.chart && typeof this.chart.destroy === 'function') {
      this.chart.destroy();
      this.chart = null;
    }
  }

  /**
   * Refresh ScrollTrigger positions (e.g., after layout changes).
   */
  refresh() {
    ScrollTrigger.refresh();
  }
}
