/* ==========================================================================
   Heart Beat Chart - Animated heart line drawing for Hero section
   ========================================================================== */

import { gsap } from 'gsap';
import {
  createChartContainer,
  addHeartGradient,
  addGlowFilter,
  addDropShadowFilter,
  preparePathForDrawing,
  animatePathDraw,
  createDrawTimeline,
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
   HeartBeat Chart Class
   ----------------------------------------------------------------------- */
export class HeartBeatChart {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      width: options.width || chartViewBoxes.heart.width,
      height: options.height || chartViewBoxes.heart.height,
      autoPlay: options.autoPlay !== false,
      loop: options.loop !== false,
      drawDuration: options.drawDuration || chartDurations.draw,
      pulseInterval: options.pulseInterval || 2000,
      ...options,
    };

    this.svg = null;
    this.heartPath = null;
    this.sparkles = [];
    this.sparkleTimeouts = [];
    this.sparkleTimelines = [];
    this.timeline = null;
    this.reverseTimeline = null;
    this.pulseTimeline = null;
    this.isPlaying = false;
    this.progress = 0;
    this._drawCompletedNormally = false;

    this.init();
  }

  init() {
    this.createSVG();
    this.createHeartPath();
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
      'heartbeat-chart'
    );

    // Add gradients
    addHeartGradient(defs, 'heart-gradient');
    addGlowFilter(defs, 'heart-glow', 4, chartColors.primary[500]);
    addDropShadowFilter(defs, 'heart-shadow', 0, 4, 8, 0.15);

    this.container.appendChild(svg);
    this.svg = svg;
    this.defs = defs;
  }

  createHeartPath() {
    // Main heart path
    this.heartPath = createSVG('path', {
      d: chartPaths.heart,
      fill: 'none',
      stroke: 'url(#heart-gradient)',
      'stroke-width': this.options.strokeWidth || chartSizes.strokeWidthBold,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      filter: 'url(#heart-glow)',
      class: 'heart-main-path',
    });

    // Glow path (wider, more transparent)
    this.glowPath = createSVG('path', {
      d: chartPaths.heart,
      fill: 'none',
      stroke: chartColors.primary[300],
      'stroke-width': (this.options.strokeWidth || chartSizes.strokeWidthBold) + 4,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0.3,
      filter: 'url(#heart-glow)',
      class: 'heart-glow-path',
    });

    // Shadow path (for depth)
    this.shadowPath = createSVG('path', {
      d: chartPaths.heart,
      fill: 'none',
      stroke: chartColors.secondary[900],
      'stroke-width': this.options.strokeWidth || chartSizes.strokeWidthBold,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0.08,
      transform: 'translate(2, 2)',
      filter: 'url(#heart-shadow)',
      class: 'heart-shadow-path',
    });

    // Prepare all paths for drawing
    this.heartLength = preparePathForDrawing(this.heartPath);
    preparePathForDrawing(this.glowPath);
    preparePathForDrawing(this.shadowPath);

    // Group paths
    const pathGroup = createSVG('g', { class: 'heart-paths' });
    pathGroup.appendChild(this.shadowPath);
    pathGroup.appendChild(this.glowPath);
    pathGroup.appendChild(this.heartPath);
    this.svg.appendChild(pathGroup);

    // Store reference for animation
    this.pathGroup = pathGroup;
  }

  createSparkles() {
    // Create sparkle particles around the heart
    const heartCenterX = this.options.width / 2;
    const heartCenterY = this.options.height / 2 - 20;

    const sparklePositions = [
      { x: heartCenterX - 60, y: heartCenterY - 40 },
      { x: heartCenterX + 70, y: heartCenterY - 30 },
      { x: heartCenterX - 50, y: heartCenterY + 50 },
      { x: heartCenterX + 60, y: heartCenterY + 40 },
      { x: heartCenterX, y: heartCenterY - 80 },
      { x: heartCenterX, y: heartCenterY + 85 },
    ];

    const sparkleGroup = createSVG('g', { class: 'heart-sparkles' });

    sparklePositions.forEach((pos, i) => {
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
     Public Animation Methods
     ----------------------------------------------------------------------- */

  // Draw the heart (0 to 1 progress)
  draw(progress) {
    // Clamp progress to [0, 1]
    const clampedProgress = Math.max(0, Math.min(1, progress));
    this.progress = clampedProgress;
    animatePathDraw(this.heartPath, clampedProgress, this.heartLength);
    animatePathDraw(this.glowPath, clampedProgress, this.heartLength);
    animatePathDraw(this.shadowPath, clampedProgress, this.heartLength);

    // Trigger sparkles at certain progress points
    if (clampedProgress > 0.3 && clampedProgress < 0.35 && !this.sparklesTriggered) {
      this.triggerSparkles();
      this.sparklesTriggered = true;
    }
    if (clampedProgress >= 1) {
      this.sparklesTriggered = false;
    }
  }

  // GSAP timeline for drawing
  createDrawTimeline() {
    const tl = gsap.timeline({
      onUpdate: () => {
        this.draw(tl.progress());
      },
      onComplete: () => {
        this._drawCompletedNormally = true;
        this.startPulseLoop();
      },
      onKill: () => {
        this._drawCompletedNormally = false;
      },
    });

    tl.to({}, { duration: this.options.drawDuration, ease: chartEasings.draw });

    return tl;
  }

  // Start the pulsing animation loop
  startPulseLoop() {
    if (this.pulseTimeline) {
      this.pulseTimeline.kill();
    }

    this.pulseTimeline = gsap.timeline({
      repeat: -1,
      repeatDelay: this.options.pulseInterval / 1000,
    });

    // Scale pulse
    this.pulseTimeline
      .to(this.pathGroup, {
        scale: 1.05,
        transformOrigin: 'center center',
        duration: 0.4,
        ease: 'power1.out',
      })
      .to(this.pathGroup, {
        scale: 1,
        transformOrigin: 'center center',
        duration: 0.6,
        ease: 'elastic.out(1, 0.5)',
      });

    // Glow pulse
    this.pulseTimeline
      .to(
        this.glowPath,
        {
          opacity: 0.6,
          strokeWidth: (this.options.strokeWidth || chartSizes.strokeWidthBold) + 8,
          duration: 0.4,
          ease: 'power1.out',
        },
        0
      )
      .to(
        this.glowPath,
        {
          opacity: 0.3,
          strokeWidth: (this.options.strokeWidth || chartSizes.strokeWidthBold) + 4,
          duration: 0.6,
          ease: 'elastic.out(1, 0.5)',
        },
        0
      );
  }

  // Trigger sparkle burst
  triggerSparkles() {
    this.sparkles.forEach((sparkle, i) => {
      const timeoutId = setTimeout(() => {
        // Remove this timeout ID from tracking
        this.sparkleTimeouts = this.sparkleTimeouts.filter(id => id !== timeoutId);
        const tl = animateSparkle(sparkle, 0);
        this.sparkleTimelines.push(tl);
        // Clean up completed sparkle timeline
        tl.eventCallback('onComplete', () => {
          this.sparkleTimelines = this.sparkleTimelines.filter(t => t !== tl);
        });
      }, i * 100);
      this.sparkleTimeouts.push(timeoutId);
    });
  }

  // Main play method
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

  // Pause animation
  pause() {
    this.timeline?.pause();
    this.pulseTimeline?.pause();
    this.isPlaying = false;
  }

  // Resume animation
  resume() {
    this.timeline?.resume();
    this.pulseTimeline?.resume();
    this.isPlaying = true;
  }

  // Reverse (undraw)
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
    tl.to(this.pathGroup, {
      scale: 1,
      transformOrigin: 'center center',
      duration: 0.2,
    }).to(
      [this.heartPath, this.glowPath, this.shadowPath],
      {
        strokeDashoffset: this.heartLength,
        duration,
        ease: chartEasings.drawFast,
      },
      0
    );
    this.pulseTimeline?.kill();
    this.pulseTimeline = null;
    this.reverseTimeline = tl;
    this.isPlaying = false;
    return tl;
  }

  // Set progress directly (for scroll scrubbing)
  setProgress(progress) {
    // Clamp progress to [0, 1]
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const wasAtEnd = this.progress >= 1;
    const isAtEnd = clampedProgress >= 1;

    this.draw(clampedProgress);

    // Handle pulse state transitions
    if (isAtEnd && !wasAtEnd) {
      // Transition from incomplete to complete: start pulse
      this.startPulseLoop();
      this.isPlaying = true;
    } else if (!isAtEnd && wasAtEnd) {
      // Transition from complete to incomplete: stop pulse
      this.pulseTimeline?.kill();
      this.pulseTimeline = null;
      this.isPlaying = false;
    } else if (!isAtEnd) {
      // Staying incomplete: ensure pulse is stopped
      this.pulseTimeline?.pause();
      this.isPlaying = false;
    }
    // If staying at end (isAtEnd && wasAtEnd), keep existing pulse
  }

  // Get GSAP timeline for ScrollTrigger integration
  getTimeline() {
    return this.createDrawTimeline();
  }

  // Cleanup
  destroy() {
    this.timeline?.kill();
    this.timeline = null;
    this.reverseTimeline?.kill();
    this.reverseTimeline = null;
    this.pulseTimeline?.kill();
    this.pulseTimeline = null;
    // Clear pending timeouts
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
   Factory Function
   ----------------------------------------------------------------------- */
export function createHeartBeatChart(container, options = {}) {
  return new HeartBeatChart(container, options);
}

/* -----------------------------------------------------------------------
   Render Function (for static rendering without animation)
   ----------------------------------------------------------------------- */
export function renderHeartBeatStatic(container, options = {}) {
  const { svg } = createChartContainer(
    options.width || chartViewBoxes.heart.width,
    options.height || chartViewBoxes.heart.height,
    'heartbeat-chart-static'
  );

  const path = createSVG('path', {
    d: chartPaths.heart,
    fill: 'none',
    stroke: 'var(--color-primary-500)',
    'stroke-width': options.strokeWidth || chartSizes.strokeWidthBold,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    class: 'heart-static-path',
  });

  const defs = svg.querySelector('defs');
  addHeartGradient(defs, 'heart-gradient-static');
  path.setAttribute('stroke', 'url(#heart-gradient-static)');

  svg.appendChild(path);
  container.appendChild(svg);
  makeResponsive(svg, container);
  applyChartTheme(svg);

  return svg;
}

export default {
  HeartBeatChart,
  createHeartBeatChart,
  renderHeartBeatStatic,
};
