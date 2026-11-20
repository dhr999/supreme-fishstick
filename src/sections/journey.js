/* ==========================================================================
   Journey Section - Section 2: "The Journey"
   Timeline path with milestone markers, pinned section
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createTimelinePathChart, renderTimelinePathStatic, defaultMilestones } from '../charts/timelinePath.js';
import { createMatchMedia, prefersReducedMotion, easings, durations } from '../lib/motion.js';
import { createPinnedScrubConfig, createPinnedStepsConfig } from '../lib/scroll.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Journey Section Module
   ----------------------------------------------------------------------- */
export class JourneySection {
  constructor(container) {
    this.container = container;
    this.chart = null;
    this.scrollTriggers = [];
    this.mm = null;
    this.elements = {};
    this.milestones = defaultMilestones;
  }

  init() {
    this.cacheElements();
    this.createChart();
    this.setupAnimations();
    this.setupScrollTriggers();
    this.setupReducedMotion();
  }

  cacheElements() {
    this.elements = {
      title: this.container.querySelector('.journey__title'),
      subtitle: this.container.querySelector('.journey__subtitle'),
      chartContainer: this.container.querySelector('.journey__chart'),
      milestones: this.container.querySelectorAll('.journey__milestone'),
      milestoneCards: this.container.querySelectorAll('.journey__card'),
    };
  }

  createChart() {
    if (!this.elements.chartContainer) return;

    // Allow custom milestones from data attributes
    const customMilestones = this.elements.chartContainer.dataset.milestones;
    if (customMilestones) {
      try {
        this.milestones = JSON.parse(customMilestones);
      } catch (e) {
        console.warn('Invalid milestones data, using defaults');
      }
    }

    this.chart = createTimelinePathChart(this.elements.chartContainer, {
      width: 800,
      height: 200,
      milestones: this.milestones,
      autoPlay: false,
      drawDuration: durations.slowest,
    });

    if (prefersReducedMotion()) {
      renderTimelinePathStatic(this.elements.chartContainer, { width: 800, height: 200 });
    }
  }

  setupAnimations() {
    // Entrance for text elements
    const entranceTl = gsap.timeline({ defaults: { ease: easings.entrance } });

    entranceTl
      .fromTo(this.elements.title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.entrance }, 0)
      .fromTo(this.elements.subtitle, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: durations.slow }, 0.2);

    // Milestone cards entrance (staggered)
    if (this.elements.milestoneCards.length) {
      entranceTl.fromTo(this.elements.milestoneCards, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.slow, stagger: 0.1, ease: easings.entrance }, 0.3);
    }
  }

  setupScrollTriggers() {
    this.mm = createMatchMedia();

    // Desktop: Pinned section with scrubbed timeline
    this.mm.add('(min-width: 768px)', () => {
      // Main pin + scrub
      const pinTrigger = ScrollTrigger.create({
        ...createPinnedScrubConfig({
          trigger: this.container,
          start: 'top top',
          end: '+=200%', // 2x viewport height pinned
          scrub: 1,
          id: 'journey-pin',
          onUpdate: (self) => {
            if (this.chart) {
              this.chart.setProgress(self.progress);
            }
          },
        }),
      });
      this.scrollTriggers.push(pinTrigger);

      // Individual milestone card triggers (step highlighting)
      this.elements.milestoneCards.forEach((card, index) => {
        const milestone = this.milestones[index];
        if (!milestone) return;

        const cardTrigger = ScrollTrigger.create({
          trigger: card,
          start: 'top 60%',
          end: 'bottom 40%',
          toggleActions: 'play none none reverse',
          id: `journey-card-${index}`,
          onEnter: () => {
            card.classList.add('journey__card--active');
            this.chart?.milestones[index]?.setActive?.(true);
          },
          onLeave: () => {
            card.classList.remove('journey__card--active');
            this.chart?.milestones[index]?.setActive?.(false);
          },
          onEnterBack: () => {
            card.classList.add('journey__card--active');
            this.chart?.milestones[index]?.setActive?.(true);
          },
          onLeaveBack: () => {
            card.classList.remove('journey__card--active');
            this.chart?.milestones[index]?.setActive?.(false);
          },
        });
        this.scrollTriggers.push(cardTrigger);
      });
    });

    // Mobile: Stacked layout, no pin
    this.mm.add('(max-width: 767px)', () => {
      // Chart draws on scroll into view
      const chartTrigger = ScrollTrigger.create({
        trigger: this.elements.chartContainer,
        start: 'top 80%',
        end: 'bottom 20%',
        scrub: 0.5,
        id: 'journey-chart-mobile',
        onUpdate: (self) => {
          if (this.chart) {
            this.chart.setProgress(self.progress);
          }
        },
      });
      this.scrollTriggers.push(chartTrigger);

      // Cards fade in on scroll
      this.elements.milestoneCards.forEach((card, index) => {
        const cardTrigger = ScrollTrigger.create({
          trigger: card,
          start: 'top 85%',
          end: 'bottom 15%',
          toggleActions: 'play none none reverse',
          id: `journey-card-mobile-${index}`,
          onEnter: () => {
            gsap.to(card, { opacity: 1, y: 0, duration: durations.normal, ease: easings.entrance });
            this.chart?.milestones[index]?.animateIn?.(0);
          },
          onLeaveBack: () => {
            gsap.to(card, { opacity: 0, y: 20, duration: durations.fast });
            this.chart?.milestones[index]?.animateOut?.();
          },
        });
        this.scrollTriggers.push(cardTrigger);
      });
    });

    // Reduced motion
    this.mm.add('(prefers-reduced-motion: reduce)', () => {
      if (this.chart) {
        this.chart.setProgress(1);
      }
      this.elements.milestoneCards.forEach((card) => {
        gsap.set(card, { opacity: 1, y: 0 });
      });
    });
  }

  setupReducedMotion() {
    // Handled by matchMedia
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
export function initJourneySection(container) {
  const section = new JourneySection(container);
  section.init();
  return section;
}

export function autoInitJourney() {
  const section = document.querySelector('[data-section="journey"]');
  if (section) {
    return initJourneySection(section);
  }
  return null;
}

export default {
  JourneySection,
  initJourneySection,
  autoInitJourney,
};
