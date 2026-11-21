/* ==========================================================================
   Forever Section - Section 4: "Forever Starts Here"
   Final animated flourish, thank you message, social links
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { createMatchMedia, prefersReducedMotion, easings, durations } from '../lib/motion.js';
import { createRevealConfig } from '../lib/scroll.js';
import { createSparkle, animateSparkle } from '../charts/shared/svg-helpers.js';
import { chartColors, chartSizes } from '../charts/shared/theme.js';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Forever Section Module
   ----------------------------------------------------------------------- */
export class ForeverSection {
  constructor(container) {
    this.container = container;
    this.scrollTriggers = [];
    this.mm = null;
    this.elements = {};
    this.sparkles = [];
    this.sparkleTimeouts = [];
    this.sparkleTimelines = [];
  }

  init() {
    this.cacheElements();

    if (prefersReducedMotion()) {
      this.applyReducedMotionState();
      return;
    }

    this.createSparkles();
    this.setupAnimations();
    this.setupScrollTriggers();
  }

  cacheElements() {
    this.elements = {
      title: this.container.querySelector('.forever__title'),
      date: this.container.querySelector('.forever__date'),
      message: this.container.querySelector('.forever__message'),
      signatures: this.container.querySelector('.forever__signatures'),
      socialLinks: this.container.querySelectorAll('.forever__social-link'),
      decorativeLine: this.container.querySelector('.forever__line'),
      sparkleContainer: this.container.querySelector('.forever__sparkles'),
    };
  }

  applyReducedMotionState() {
    gsap.set([
      this.elements.title,
      this.elements.date,
      this.elements.message,
      this.elements.signatures,
      ...this.elements.socialLinks,
      this.elements.decorativeLine,
    ], { opacity: 1, y: 0, scale: 1, scaleX: 1, clearProps: 'transform' });

    if (this.elements.sparkleContainer) {
      gsap.set(this.elements.sparkleContainer, { display: 'none' });
    }
  }

  createSparkles() {
    if (!this.elements.sparkleContainer) return;

    const container = this.elements.sparkleContainer;
    const rect = container.getBoundingClientRect();
    const count = 12;

    for (let i = 0; i < count; i++) {
      const x = Math.random() * rect.width;
      const y = Math.random() * rect.height;
      const size = chartSizes.sparkleSize + Math.random() * 4;
      const color = Math.random() > 0.5 ? chartColors.gold : chartColors.rose;

      const sparkle = createSparkle(x, y, size, color);
      sparkle.style.opacity = '0';
      this.sparkles.push({ element: sparkle, x, y });
      container.appendChild(sparkle);
    }
  }

  setupAnimations() {
    const entranceTl = gsap.timeline({ defaults: { ease: easings.entrance } });

    entranceTl
      .fromTo(this.elements.title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.entranceSlow }, 0)
      .fromTo(this.elements.date, { opacity: 0, y: 20, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: durations.slow, ease: 'back.out(1.5)' }, 0.3)
      .fromTo(this.elements.message, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: durations.slow }, 0.5)
      .fromTo(this.elements.signatures, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.slow }, 0.7)
      .fromTo(this.elements.socialLinks, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: durations.slow, stagger: 0.08, ease: 'back.out(1.5)' }, 0.9)
      .fromTo(this.elements.decorativeLine, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: durations.slow, ease: easings.entrance }, 0.6);

    if (this.sparkles.length) {
      entranceTl.call(() => this.triggerSparkles(), null, '+=0.5');
    }
  }

  setupScrollTriggers() {
    this.mm = createMatchMedia();

    this.mm.add('(min-width: 768px)', () => {
      const trigger = ScrollTrigger.create({
        ...createRevealConfig({
          trigger: this.container,
          start: 'top 80%',
          end: 'bottom 20%',
          id: 'forever-reveal',
          onEnter: () => this.animateIn(),
          onLeaveBack: () => this.animateOut(),
        }),
      });
      this.scrollTriggers.push(trigger);
    });

    this.mm.add('(max-width: 767px)', () => {
      const trigger = ScrollTrigger.create({
        ...createRevealConfig({
          trigger: this.container,
          start: 'top 85%',
          end: 'bottom 15%',
          id: 'forever-reveal-mobile',
          onEnter: () => this.animateIn(),
          onLeaveBack: () => this.animateOut(),
        }),
      });
      this.scrollTriggers.push(trigger);
    });

    this.mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set([
        this.elements.title,
        this.elements.date,
        this.elements.message,
        this.elements.signatures,
        ...this.elements.socialLinks,
        this.elements.decorativeLine,
      ], { opacity: 1, y: 0, scale: 1, scaleX: 1 });
      this.sparkles.forEach(({ element }) => gsap.set(element, { opacity: 0 }));
    });
  }

  animateIn() {
    const tl = gsap.timeline({ defaults: { ease: easings.entrance } });

    tl.fromTo(this.elements.title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.slow }, 0)
      .fromTo(this.elements.date, { opacity: 0, y: 20, scale: 0.9 }, { opacity: 1, y: 0, scale: 1, duration: durations.slow, ease: 'back.out(1.5)' }, 0.2)
      .fromTo(this.elements.message, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: durations.slow }, 0.4)
      .fromTo(this.elements.signatures, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: durations.slow }, 0.6)
      .fromTo(this.elements.socialLinks, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: durations.slow, stagger: 0.08, ease: 'back.out(1.5)' }, 0.8)
      .fromTo(this.elements.decorativeLine, { opacity: 0, scaleX: 0 }, { opacity: 1, scaleX: 1, duration: durations.slow, ease: easings.entrance }, 0.5)
      .call(() => this.triggerSparkles(), null, '+=0.3');
  }

  animateOut() {
    gsap.to([
      this.elements.title,
      this.elements.date,
      this.elements.message,
      this.elements.signatures,
      ...this.elements.socialLinks,
      this.elements.decorativeLine,
    ], { opacity: 0, y: 20, duration: durations.fast, ease: easings.exit });

    this.sparkles.forEach(({ element }) => gsap.to(element, { opacity: 0, duration: durations.fast }));
  }

  triggerSparkles() {
    this.sparkles.forEach(({ element }, i) => {
      const timeoutId = setTimeout(() => {
        this.sparkleTimeouts = this.sparkleTimeouts.filter(id => id !== timeoutId);
        const tl = animateSparkle(element, 0);
        this.sparkleTimelines.push(tl);
        tl.eventCallback('onComplete', () => {
          this.sparkleTimelines = this.sparkleTimelines.filter(t => t !== tl);
        });
      }, i * 60);
      this.sparkleTimeouts.push(timeoutId);
    });
  }


  kill() {
    this.scrollTriggers.forEach((st) => st.kill?.());
    this.mm?.kill();
    // Clear pending sparkle timeouts
    this.sparkleTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    this.sparkleTimeouts = [];
    // Kill started sparkle timelines
    this.sparkleTimelines.forEach(tl => tl.kill());
    this.sparkleTimelines = [];
  }
}

/* -----------------------------------------------------------------------
   Factory Function
   ----------------------------------------------------------------------- */
export function initForeverSection(container) {
  const section = new ForeverSection(container);
  section.init();
  return section;
}
