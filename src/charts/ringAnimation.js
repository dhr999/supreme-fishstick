/* ==========================================================================
   Ring Animation Chart - Two interlocking rings for Celebration section
   ========================================================================== */

import { gsap } from 'gsap';
import {
  createChartContainer,
  addRingGradient,
  addGoldGradient,
  addRoseGradient,
  addGlowFilter,
  addDropShadowFilter,
  preparePathForDrawing,
  animatePathDraw,
  createSparkle,
  animateSparkle,
  makeResponsive,
  applyChartTheme,
} from './shared/svg-helpers.js';
import {
  createSVG,
} from '../lib/utils.js';
import {
  chartPaths,
  chartColors,
  chartSizes,
  chartDurations,
  chartEasings,
  chartViewBoxes,
} from './shared/theme.js';

/* -----------------------------------------------------------------------
   RingAnimation Chart Class
   ----------------------------------------------------------------------- */
export class RingAnimationChart {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      width: options.width || chartViewBoxes.rings.width,
      height: options.height || chartViewBoxes.rings.height,
      ring1Radius: options.ring1Radius || 70,
      ring2Radius: options.ring2Radius || 60,
      autoPlay: options.autoPlay !== false,
      drawDuration: options.drawDuration || chartDurations.draw,
      interlockDelay: options.interlockDelay || 0.3,
      ...options,
    };

    this.svg = null;
    this.ring1 = null;
    this.ring2 = null;
    this.ring1Glow = null;
    this.ring2Glow = null;
    this.sparkles = [];
    this.timeline = null;
    this.reverseTimeline = null;
    this.isPlaying = false;
    this.progress = 0;
    this.sparklesTriggered = false;
    this.sparkleTimeouts = [];
    this.sparkleTimelines = [];
    this.idleTweens = [];
    this._drawCompletedNormally = false;

    this.init();
  }

  init() {
    this.createSVG();
    this.createRings();
    this.createSparkles();
    this.setupResponsive();
    applyChartTheme(this.svg);

    if (this.options.autoPlay) {
      this.play();
    }
  }

  createSVG() {
    const { svg, defs } = createChartContainer(
      this.options.width,
      this.options.height,
      'ring-chart'
    );

    // Gradients for each ring
    addRingGradient(defs, 'ring1-gradient', chartColors.goldLight, chartColors.goldDark);
    addRingGradient(defs, 'ring2-gradient', chartColors.roseLight, chartColors.roseDark);
    addGoldGradient(defs, 'sparkle-gradient');

    // Glow filters
    addGlowFilter(defs, 'ring1-glow', 4, chartColors.gold);
    addGlowFilter(defs, 'ring2-glow', 4, chartColors.rose);
    addDropShadowFilter(defs, 'ring-shadow', 0, 3, 8, 0.15);

    this.container.appendChild(svg);
    this.svg = svg;
    this.defs = defs;
  }

  createRings() {
    const cx = this.options.width / 2;
    const cy = this.options.height / 2;

    // Ring 1 (Gold - larger, back)
    this.ring1 = createSVG('circle', {
      cx,
      cy,
      r: this.options.ring1Radius,
      fill: 'none',
      stroke: 'url(#ring1-gradient)',
      'stroke-width': chartSizes.strokeWidthBold,
      'stroke-linecap': 'round',
      filter: 'url(#ring1-glow)',
      class: 'ring ring-1',
      transform: `rotate(-90 ${cx} ${cy})`, // Start at top
    });

    this.ring1Glow = createSVG('circle', {
      cx,
      cy,
      r: this.options.ring1Radius,
      fill: 'none',
      stroke: chartColors.gold,
      'stroke-width': chartSizes.strokeWidthBold + 6,
      'stroke-linecap': 'round',
      opacity: 0.2,
      filter: 'url(#ring1-glow)',
      class: 'ring-glow ring-1-glow',
      transform: `rotate(-90 ${cx} ${cy})`,
    });

    // Ring 2 (Rose - smaller, front, interlocked)
    this.ring2 = createSVG('circle', {
      cx,
      cy,
      r: this.options.ring2Radius,
      fill: 'none',
      stroke: 'url(#ring2-gradient)',
      'stroke-width': chartSizes.strokeWidthBold,
      'stroke-linecap': 'round',
      filter: 'url(#ring2-glow)',
      class: 'ring ring-2',
      transform: `rotate(-90 ${cx} ${cy})`,
    });

    this.ring2Glow = createSVG('circle', {
      cx,
      cy,
      r: this.options.ring2Radius,
      fill: 'none',
      stroke: chartColors.rose,
      'stroke-width': chartSizes.strokeWidthBold + 6,
      'stroke-linecap': 'round',
      opacity: 0.2,
      filter: 'url(#ring2-glow)',
      class: 'ring-glow ring-2-glow',
      transform: `rotate(-90 ${cx} ${cy})`,
    });

    // Group rings FIRST (must be in DOM for getTotalLength to work)
    const ringGroup = createSVG('g', { class: 'rings-group' });
    ringGroup.appendChild(this.ring1Glow);
    ringGroup.appendChild(this.ring1);
    ringGroup.appendChild(this.ring2Glow);
    ringGroup.appendChild(this.ring2);
    this.svg.appendChild(ringGroup);
    this.ringGroup = ringGroup;

    // Create interlocking effect with clip paths
    this.createInterlockEffect(cx, cy);

    // Prepare for drawing (stroke-dasharray) - now elements are in DOM
    this.ring1Length = preparePathForDrawing(this.ring1);
    this.ring2Length = preparePathForDrawing(this.ring2);
    preparePathForDrawing(this.ring1Glow);
    preparePathForDrawing(this.ring2Glow);
  }

  createInterlockEffect(cx, cy) {
    // For true interlocking, we'd need clip paths or masking
    // For now, we'll use a visual trick: ring2 appears on top at crossing points
    // This is handled by draw order and the fact that ring2 is drawn after ring1
    // A more sophisticated version would use clipPath to show over/under
  }

  createSparkles() {
    const cx = this.options.width / 2;
    const cy = this.options.height / 2;

    const sparklePositions = [
      { x: cx - this.options.ring1Radius - 15, y: cy - 20 },
      { x: cx + this.options.ring1Radius + 15, y: cy - 10 },
      { x: cx - 20, y: cy - this.options.ring1Radius - 15 },
      { x: cx + 10, y: cy + this.options.ring1Radius + 15 },
      { x: cx - this.options.ring1Radius * 0.7, y: cy - this.options.ring1Radius * 0.7 },
      { x: cx + this.options.ring1Radius * 0.7, y: cy + this.options.ring1Radius * 0.7 },
    ];

    const sparkleGroup = createSVG('g', { class: 'ring-sparkles' });

    sparklePositions.forEach(pos => {
      const sparkle = createSparkle(pos.x, pos.y, chartSizes.sparkleSize, chartColors.gold);
      sparkle.style.opacity = '0';
      this.sparkles.push(sparkle);
      sparkleGroup.appendChild(sparkle);
    });

    this.svg.appendChild(sparkleGroup);
    this.sparkleGroup = sparkleGroup;
  }

  setupResponsive() {
    makeResponsive(this.svg, this.container);
  }

  /* -----------------------------------------------------------------------
     Animation Methods
     ----------------------------------------------------------------------- */

  draw(progress) {
    // Clamp progress to [0, 1]
    const clampedProgress = Math.max(0, Math.min(1, progress));
    this.progress = clampedProgress;

    // Ring 1 draws first
    const ring1Progress = Math.min(clampedProgress / (1 - this.options.interlockDelay), 1);
    animatePathDraw(this.ring1, ring1Progress, this.ring1Length);
    animatePathDraw(this.ring1Glow, ring1Progress, this.ring1Length);

    // Ring 2 starts drawing after interlockDelay - always calculate and apply
    let ring2Progress = 0;
    if (clampedProgress > this.options.interlockDelay) {
      ring2Progress =
        (clampedProgress - this.options.interlockDelay) / (1 - this.options.interlockDelay);
    }
    // Always apply ring 2 progress (0 when below interlockDelay)
    animatePathDraw(this.ring2, ring2Progress, this.ring2Length);
    animatePathDraw(this.ring2Glow, ring2Progress, this.ring2Length);

    // Trigger sparkles when both complete
    if (clampedProgress > 0.9 && !this.sparklesTriggered) {
      this.triggerSparkles();
      this.sparklesTriggered = true;
    }
    if (clampedProgress < 0.1) {
      this.sparklesTriggered = false;
    }
  }

  createDrawTimeline() {
    const tl = gsap.timeline({
      onUpdate: () => {
        this.draw(tl.progress());
      },
      onComplete: () => {
        this._drawCompletedNormally = true;
        this.startIdleAnimation();
      },
      onKill: () => {
        this._drawCompletedNormally = false;
      },
    });

    // Ring 1 draws
    tl.to(
      {},
      {
        duration: this.options.drawDuration * (1 - this.options.interlockDelay),
        ease: chartEasings.draw,
      }
    );

    // Ring 2 draws (overlapping)
    tl.to(
      {},
      {
        duration: this.options.drawDuration * this.options.interlockDelay,
        ease: chartEasings.draw,
      },
      `-=${this.options.drawDuration * this.options.interlockDelay}`
    );

    return tl;
  }

  startIdleAnimation() {
    // Kill any existing idle tweens to prevent duplicate infinite loops
    this.killIdleTweens();

    // Subtle breathing animation
    const breathingTween = gsap.to(this.ringGroup, {
      scale: 1.02,
      transformOrigin: 'center center',
      duration: 2,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1,
    });

    // Glow pulse
    const glowTween = gsap.to([this.ring1Glow, this.ring2Glow], {
      opacity: 0.4,
      duration: 1.5,
      ease: 'power1.inOut',
      yoyo: true,
      repeat: -1,
      stagger: 0.3,
    });

    // Track idle tweens for cleanup
    this.idleTweens.push(breathingTween, glowTween);
  }

  killIdleTweens() {
    this.idleTweens.forEach(tween => tween.kill());
    this.idleTweens = [];
  }

  triggerSparkles() {
    this.sparkles.forEach((sparkle, i) => {
      const timeoutId = setTimeout(() => {
        // Clean up the timeout from our tracking array
        this.sparkleTimeouts = this.sparkleTimeouts.filter(id => id !== timeoutId);
        const tl = animateSparkle(sparkle, 0);
        this.sparkleTimelines.push(tl);
        // Clean up completed sparkle timeline
        tl.eventCallback('onComplete', () => {
          this.sparkleTimelines = this.sparkleTimelines.filter(t => t !== tl);
        });
      }, i * 80);
      this.sparkleTimeouts.push(timeoutId);
    });
  }

  play() {
    // Kill any existing draw or reverse timeline
    this.timeline?.kill();
    this.reverseTimeline?.kill();
    this.reverseTimeline = null;
    this._drawCompletedNormally = false;

    this.isPlaying = true;
    this.timeline = this.createDrawTimeline();
    this.timeline.play();
  }

  pause() {
    this.timeline?.pause();
    this.reverseTimeline?.pause();
    this.killIdleTweens();
    this.isPlaying = false;
  }

  resume() {
    this.timeline?.resume();
    this.reverseTimeline?.resume();
    // If at completed progress, restart idle without restarting drawing
    if (this.progress >= 1) {
      this.startIdleAnimation();
    }
    this.isPlaying = true;
  }

  reverse(duration = chartDurations.drawFast) {
    // Kill any existing draw timeline
    this.timeline?.kill();
    this.timeline = null;
    this._drawCompletedNormally = false;

    const tl = gsap.timeline({
      onComplete: () => {
        this.progress = 0;
        this.isPlaying = false;
      },
    });
    tl.to(
      [this.ring1, this.ring1Glow, this.ring2, this.ring2Glow],
      {
        strokeDashoffset: i => (i < 2 ? this.ring1Length : this.ring2Length),
        duration,
        ease: chartEasings.drawFast,
      },
      0
    );
    this.killIdleTweens();
    this.reverseTimeline = tl;
    this.isPlaying = false;
    return tl;
  }

  setProgress(progress) {
    // Clamp progress to [0, 1]
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const wasAtEnd = this.progress >= 1;
    const isAtEnd = clampedProgress >= 1;

    this.draw(clampedProgress);

    // Handle idle state transitions
    if (isAtEnd && !wasAtEnd) {
      // Transition from incomplete to complete: start idle
      this.startIdleAnimation();
      this.isPlaying = true;
    } else if (!isAtEnd && wasAtEnd) {
      // Transition from complete to incomplete: stop idle
      this.killIdleTweens();
      this.isPlaying = false;
    } else if (!isAtEnd) {
      // Staying incomplete: ensure idle is stopped
      this.killIdleTweens();
      this.isPlaying = false;
    }
    // If staying at end (isAtEnd && wasAtEnd), keep existing idle
  }

  getTimeline() {
    return this.createDrawTimeline();
  }

  // Animate rings interlocking (for special moments)
  animateInterlock() {
    const tl = gsap.timeline();

    // Rotate rings slightly in opposite directions
    tl.to(
      this.ring1,
      {
        rotation: 15,
        transformOrigin: 'center center',
        duration: 0.8,
        ease: 'power2.inOut',
      },
      0
    )
      .to(
        this.ring2,
        {
          rotation: -15,
          transformOrigin: 'center center',
          duration: 0.8,
          ease: 'power2.inOut',
        },
        0
      )
      .to(
        this.ring1,
        {
          rotation: 0,
          transformOrigin: 'center center',
          duration: 0.8,
          ease: 'elastic.out(1, 0.5)',
        },
        0.8
      )
      .to(
        this.ring2,
        {
          rotation: 0,
          transformOrigin: 'center center',
          duration: 0.8,
          ease: 'elastic.out(1, 0.5)',
        },
        0.8
      );

    // Scale pulse
    tl.to(
      this.ringGroup,
      {
        scale: 1.1,
        transformOrigin: 'center center',
        duration: 0.4,
        ease: 'power2.out',
      },
      0
    ).to(
      this.ringGroup,
      {
        scale: 1,
        transformOrigin: 'center center',
        duration: 0.6,
        ease: 'elastic.out(1, 0.5)',
      },
      0.4
    );

    return tl;
  }

  destroy() {
    this.timeline?.kill();
    this.timeline = null;
    this.reverseTimeline?.kill();
    this.reverseTimeline = null;
    this.killIdleTweens();
    // Clear all pending sparkle timeouts
    this.sparkleTimeouts.forEach(timeoutId => clearTimeout(timeoutId));
    this.sparkleTimeouts = [];
    // Kill started sparkle timelines
    this.sparkleTimelines.forEach(tl => tl.kill());
    this.sparkleTimelines = [];
    this.svg?.remove();
    this.sparkles = [];
  }
}

/* -----------------------------------------------------------------------
   Factory & Static Render
   ----------------------------------------------------------------------- */
export function createRingAnimationChart(container, options = {}) {
  return new RingAnimationChart(container, options);
}

export function renderRingAnimationStatic(container, options = {}) {
  const { svg } = createChartContainer(
    options.width || chartViewBoxes.rings.width,
    options.height || chartViewBoxes.rings.height,
    'ring-chart-static'
  );

  const cx = (options.width || chartViewBoxes.rings.width) / 2;
  const cy = (options.height || chartViewBoxes.rings.height) / 2;
  const r1 = options.ring1Radius || 70;
  const r2 = options.ring2Radius || 60;

  const defs = svg.querySelector('defs');
  addRingGradient(defs, 'ring1-gradient-static', chartColors.goldLight, chartColors.goldDark);
  addRingGradient(defs, 'ring2-gradient-static', chartColors.roseLight, chartColors.roseDark);

  const ring1 = createSVG('circle', {
    cx,
    cy,
    r: r1,
    fill: 'none',
    stroke: 'url(#ring1-gradient-static)',
    'stroke-width': chartSizes.strokeWidthBold,
    'stroke-linecap': 'round',
  });

  const ring2 = createSVG('circle', {
    cx,
    cy,
    r: r2,
    fill: 'none',
    stroke: 'url(#ring2-gradient-static)',
    'stroke-width': chartSizes.strokeWidthBold,
    'stroke-linecap': 'round',
  });

  svg.appendChild(ring1);
  svg.appendChild(ring2);
  container.appendChild(svg);
  makeResponsive(svg, container);
  applyChartTheme(svg);

  return svg;
}

export default {
  RingAnimationChart,
  createRingAnimationChart,
  renderRingAnimationStatic,
};
