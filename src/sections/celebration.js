/* ==========================================================================
   Celebration Section - Section 3: "The Celebration"
   Ring animation + wedding details, pinned while details reveal
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createRingAnimationChart, renderRingAnimationStatic } from '../charts/ringAnimation.js';
import { createMatchMedia, prefersReducedMotion, easings, durations } from '../lib/motion.js';
import { createPinnedStepsConfig, createRevealConfig } from '../lib/scroll.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Celebration Section Module
   ----------------------------------------------------------------------- */
export class CelebrationSection {
  constructor(container) {
    this.container = container;
    this.chart = null;
    this.scrollTriggers = [];
    this.mm = null;
    this.elements = {};
  }

  init() {
    this.cacheElements();
    this.createChart();

    if (prefersReducedMotion()) {
      this.setupReducedMotionFallback();
      return;
    }

    this.setupAnimations();
    this.setupScrollTriggers();
  }

  cacheElements() {
    this.elements = {
      title: this.container.querySelector('.celebration__title'),
      subtitle: this.container.querySelector('.celebration__subtitle'),
      chartContainer: this.container.querySelector('.celebration__chart'),
      details: this.container.querySelector('.celebration__details'),
      detailItems: this.container.querySelectorAll('.celebration__detail'),
      rsvpButton: this.container.querySelector('.celebration__rsvp'),
    };
  }

  createChart() {
    if (!this.elements.chartContainer) return;

    if (prefersReducedMotion()) {
      renderRingAnimationStatic(this.elements.chartContainer, { width: 300, height: 300 });
      return;
    }

    this.chart = createRingAnimationChart(this.elements.chartContainer, {
      width: 300,
      height: 300,
      autoPlay: false,
      drawDuration: durations.slower,
    });
  }

  setupAnimations() {
    const entranceTl = gsap.timeline({ defaults: { ease: easings.entrance } });

    entranceTl
      .fromTo(this.elements.title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.entrance }, 0)
      .fromTo(this.elements.subtitle, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: durations.slow }, 0.2);

    if (this.elements.detailItems.length) {
      entranceTl.fromTo(this.elements.detailItems, { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: durations.slow, stagger: 0.1, ease: easings.entrance }, 0.3);
    }

    if (this.elements.rsvpButton) {
      entranceTl.fromTo(this.elements.rsvpButton, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: durations.slow, ease: 'back.out(1.5)' }, 0.5);
    }
  }

  setupScrollTriggers() {
    this.mm = createMatchMedia();

    this.mm.add('(min-width: 768px)', () => {
      const pinTrigger = ScrollTrigger.create({
        ...createPinnedStepsConfig({
          trigger: this.container,
          start: 'top top',
          end: '+=250%',
          pin: this.container.querySelector('.celebration__pinned') || this.container,
          id: 'celebration-pin',
        }),
      });
      this.scrollTriggers.push(pinTrigger);

      const chartTrigger = ScrollTrigger.create({
        trigger: this.elements.chartContainer,
        start: 'top 70%',
        end: 'top 30%',
        toggleActions: 'play none none reverse',
        id: 'celebration-chart',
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
      this.scrollTriggers.push(chartTrigger);

      this.elements.detailItems.forEach((item, index) => {
        const itemTrigger = ScrollTrigger.create({
          trigger: item,
          start: 'top 65%',
          end: 'bottom 35%',
          toggleActions: 'play none none reverse',
          id: `celebration-detail-${index}`,
          onEnter: () => {
            gsap.to(item, { opacity: 1, x: 0, duration: durations.normal, ease: easings.entrance });
          },
          onLeaveBack: () => {
            gsap.to(item, { opacity: 0, x: -30, duration: durations.fast });
          },
        });
        this.scrollTriggers.push(itemTrigger);
      });

      if (this.elements.rsvpButton) {
        const rsvpTrigger = ScrollTrigger.create({
          trigger: this.elements.rsvpButton,
          start: 'top 80%',
          end: 'bottom 20%',
          toggleActions: 'play none none reverse',
          id: 'celebration-rsvp',
          onEnter: () => {
            gsap.to(this.elements.rsvpButton, { scale: 1.05, duration: 0.8, ease: 'power1.inOut', yoyo: true, repeat: 3 });
          },
        });
        this.scrollTriggers.push(rsvpTrigger);
      }
    });

    this.mm.add('(max-width: 767px)', () => {
      const chartTrigger = ScrollTrigger.create({
        trigger: this.elements.chartContainer,
        start: 'top 80%',
        end: 'bottom 20%',
        toggleActions: 'play none none reverse',
        id: 'celebration-chart-mobile',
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
      this.scrollTriggers.push(chartTrigger);

      this.elements.detailItems.forEach((item, index) => {
        const itemTrigger = ScrollTrigger.create({
          trigger: item,
          start: 'top 85%',
          end: 'bottom 15%',
          toggleActions: 'play none none reverse',
          id: `celebration-detail-mobile-${index}`,
          onEnter: () => {
            gsap.to(item, { opacity: 1, y: 0, duration: durations.normal, ease: easings.entrance });
          },
          onLeaveBack: () => {
            gsap.to(item, { opacity: 0, y: 20, duration: durations.fast });
          },
        });
        this.scrollTriggers.push(itemTrigger);
      });
    });
  }

  setupReducedMotionFallback() {
    gsap.set(
      [
        this.elements.title,
        this.elements.subtitle,
        ...this.elements.detailItems,
        this.elements.rsvpButton,
      ].filter(Boolean),
      { opacity: 1, x: 0, y: 0, scale: 1 }
    );
  }

  refresh() {
    ScrollTrigger.refresh();
  }

  kill() {
    this.scrollTriggers.forEach((st) => st.kill?.());
    this.mm?.kill();
    this.chart?.destroy();
  }
}

/* -----------------------------------------------------------------------
   Factory Function
   ----------------------------------------------------------------------- */
export function initCelebrationSection(container) {
  const section = new CelebrationSection(container);
  section.init();
  return section;
}