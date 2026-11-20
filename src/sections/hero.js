/* ==========================================================================
   Hero Section - Section 1: "Our Story Begins"
   Heart beat animation with names and intro text
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createHeartBeatChart, renderHeartBeatStatic } from '../charts/heartBeat.js';
import { createMatchMedia, prefersReducedMotion, easings, durations } from '../lib/motion.js';
import { createScrubConfig, initScroll } from '../lib/scroll.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Hero Section Module
   ----------------------------------------------------------------------- */
export class HeroSection {
  constructor(container) {
    this.container = container;
    this.chart = null;
    this.scrollTrigger = null;
    this.mm = null;
    this.elements = {};
  }

  init() {
    this.cacheElements();
    this.createChart();
    this.setupAnimations();
    this.setupScrollTrigger();
    this.setupReducedMotion();
  }

  cacheElements() {
    this.elements = {
      names: this.container.querySelector('.hero__names'),
      subtitle: this.container.querySelector('.hero__subtitle'),
      dateLine: this.container.querySelector('.hero__date-line'),
      particles: this.container.querySelectorAll('.hero__particle'),
      chartContainer: this.container.querySelector('.hero__chart'),
    };
  }

  createChart() {
    if (!this.elements.chartContainer) return;

    // Create the heart beat chart
    this.chart = createHeartBeatChart(this.elements.chartContainer, {
      width: 300,
      height: 270,
      autoPlay: false, // We'll control via scroll
      drawDuration: durations.slower,
    });

    // Also render static fallback for no-JS
    if (prefersReducedMotion()) {
      renderHeartBeatStatic(this.elements.chartContainer, { width: 300, height: 270 });
    }
  }

  setupAnimations() {
    // Initial entrance animations (when page loads)
    const entranceTl = gsap.timeline({ defaults: { ease: easings.entrance } });

    entranceTl
      .fromTo(this.elements.names, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.entrance }, 0)
      .fromTo(this.elements.subtitle, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: durations.slow }, 0.2)
      .fromTo(this.elements.dateLine, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: durations.slow, ease: 'back.out(1.5)' }, 0.4);

    // Particle entrance
    if (this.elements.particles.length) {
      entranceTl.fromTo(this.elements.particles, { opacity: 0, scale: 0 }, { opacity: 0.6, scale: 1, duration: durations.slow, ease: 'back.out(2)', stagger: 0.1 }, 0.3);
    }

    // Chart container entrance
    entranceTl.fromTo(this.elements.chartContainer, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: durations.slow, ease: easings.entrance }, 0.1);
  }

  setupScrollTrigger() {
    this.mm = createMatchMedia();

    // Desktop: Scrubbed heart drawing
    this.mm.add('(min-width: 768px)', () => {
      this.scrollTrigger = ScrollTrigger.create({
        ...createScrubConfig({
          trigger: this.container,
          start: 'top top',
          end: 'bottom 60%',
          scrub: 1,
          id: 'hero-scrub',
          onUpdate: (self) => {
            if (this.chart) {
              this.chart.setProgress(self.progress);
            }
          },
        }),
      });
    });

    // Mobile: Simple reveal, no scrub
    this.mm.add('(max-width: 767px)', () => {
      this.scrollTrigger = ScrollTrigger.create({
        trigger: this.container,
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse',
        id: 'hero-mobile',
        onEnter: () => {
          if (this.chart) {
            this.chart.play();
          }
        },
        onLeaveBack: () => {
          if (this.chart) {
            this.chart.reverse();
          }
        },
      });
    });

    // Reduced motion: Instant final state
    this.mm.add('(prefers-reduced-motion: reduce)', () => {
      if (this.chart) {
        this.chart.setProgress(1);
      }
    });
  }

  setupReducedMotion() {
    // Handled by matchMedia above
  }

  refresh() {
    ScrollTrigger.refresh();
  }

  kill() {
    this.scrollTrigger?.kill();
    this.mm?.kill();
    this.chart?.destroy();
  }
}

/* -----------------------------------------------------------------------
   Factory Function
   ----------------------------------------------------------------------- */
export function initHeroSection(container) {
  const section = new HeroSection(container);
  section.init();
  return section;
}

/* -----------------------------------------------------------------------
   Auto-init on DOM ready
   ----------------------------------------------------------------------- */
export function autoInitHero() {
  const heroSection = document.querySelector('[data-section="hero"]');
  if (heroSection) {
    return initHeroSection(heroSection);
  }
  return null;
}

export default {
  HeroSection,
  initHeroSection,
  autoInitHero,
};
