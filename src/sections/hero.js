/* ==========================================================================
   Hero Section - Section 1: "Our Story Begins"
   Heart beat animation with names and intro text
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createHeartBeatChart, renderHeartBeatStatic } from '../charts/heartBeat.js';
import { createMatchMedia, prefersReducedMotion, easings, durations } from '../lib/motion.js';
import { createScrubConfig } from '../lib/scroll.js';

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

    if (prefersReducedMotion()) {
      this.createStaticChart();
      return;
    }

    this.createChart();
    this.setupScrollTrigger();
  }

  /* ------------------------------------------------------------------
     Deferred entrance animation - played after the envelope intro
     ------------------------------------------------------------------ */
  playEntrance() {
    if (prefersReducedMotion()) return;
    this.setupAnimations();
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

    this.chart = createHeartBeatChart(this.elements.chartContainer, {
      width: 300,
      height: 270,
      autoPlay: false,
      drawDuration: durations.slower,
    });
  }

  createStaticChart() {
    if (!this.elements.chartContainer) return;

    renderHeartBeatStatic(this.elements.chartContainer, { width: 300, height: 270 });
  }

  setupAnimations() {
    const entranceTl = gsap.timeline({ defaults: { ease: easings.entrance } });

    entranceTl
      .fromTo(this.elements.names, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.entrance }, 0)
      .fromTo(this.elements.subtitle, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: durations.slow }, 0.2)
      .fromTo(this.elements.dateLine, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: durations.slow, ease: 'back.out(1.5)' }, 0.4);

    if (this.elements.particles.length) {
      entranceTl.fromTo(this.elements.particles, { opacity: 0, scale: 0 }, { opacity: 0.6, scale: 1, duration: durations.slow, ease: 'back.out(2)', stagger: 0.1 }, 0.3);
    }

    entranceTl.fromTo(this.elements.chartContainer, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: durations.slow, ease: easings.entrance }, 0.1);
  }

  setupScrollTrigger() {
    this.mm = createMatchMedia();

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