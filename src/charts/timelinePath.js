/* ==========================================================================
   Timeline Path Chart - Curved path with milestone markers for Journey section
   ========================================================================== */

import { gsap } from 'gsap';
import {
  createChartContainer,
  addPathGradient,
  addGoldGradient,
  addGlowFilter,
  addDropShadowFilter,
  preparePathForDrawing,
  animatePathDraw,
  createMilestoneMarker,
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
   Default Milestones Data
   ----------------------------------------------------------------------- */
export const defaultMilestones = [
  {
    label: 'First Date',
    date: 'Spring 2022',
    position: 0.15,
    description: 'Coffee that lasted 4 hours',
  },
  {
    label: 'First Trip',
    date: 'Summer 2022',
    position: 0.35,
    description: 'Weekend getaway to the coast',
  },
  {
    label: 'Moving In',
    date: 'Winter 2023',
    position: 0.55,
    description: 'Keys to our first home together',
  },
  {
    label: 'The Proposal',
    date: 'Spring 2024',
    position: 0.8,
    description: 'Under the stars, she said yes',
  },
  { label: 'The Wedding', date: 'Fall 2024', position: 1.0, description: 'Forever starts here' },
];

/* -----------------------------------------------------------------------
   TimelinePath Chart Class
   ----------------------------------------------------------------------- */
export class TimelinePathChart {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      width: options.width || chartViewBoxes.timeline.width,
      height: options.height || chartViewBoxes.timeline.height,
      milestones: options.milestones || defaultMilestones,
      pathData: options.pathData || chartPaths.timelineCurve,
      autoPlay: options.autoPlay !== false,
      drawDuration: options.drawDuration || chartDurations.drawSlow,
      staggerDelay: options.staggerDelay || chartDurations.stagger,
      vertical: options.vertical || false,
      ...options,
    };

    this.svg = null;
    this.mainPath = null;
    this.glowPath = null;
    this.milestones = [];
    this.timeline = null;
    this.reverseTimeline = null;
    this.isPlaying = false;
    this.progress = 0;
    this._drawCompletedNormally = false;
    this._prevActiveStates = [];

    this.init();
  }

  init() {
    this.createSVG();
    this.createPaths();
    this.createMilestones();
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
      'timeline-chart'
    );

    addPathGradient(defs, 'timeline-gradient');
    addGoldGradient(defs, 'milestone-gradient');
    addGlowFilter(defs, 'timeline-glow', 3, chartColors.primary[500]);
    addDropShadowFilter(defs, 'timeline-shadow', 0, 2, 6, 0.1);

    this.container.appendChild(svg);
    this.svg = svg;
    this.defs = defs;
  }

  createPaths() {
    // Main timeline path
    this.mainPath = createSVG('path', {
      d: this.options.pathData,
      fill: 'none',
      stroke: 'url(#timeline-gradient)',
      'stroke-width': this.options.strokeWidth || chartSizes.strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      class: 'timeline-main-path',
    });

    // Glow path
    this.glowPath = createSVG('path', {
      d: this.options.pathData,
      fill: 'none',
      stroke: chartColors.primary[300],
      'stroke-width': (this.options.strokeWidth || chartSizes.strokeWidth) + 4,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0.2,
      filter: 'url(#timeline-glow)',
      class: 'timeline-glow-path',
    });

    // Shadow path
    this.shadowPath = createSVG('path', {
      d: this.options.pathData,
      fill: 'none',
      stroke: chartColors.secondary[900],
      'stroke-width': this.options.strokeWidth || chartSizes.strokeWidth,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      opacity: 0.06,
      transform: 'translate(1, 2)',
      filter: 'url(#timeline-shadow)',
      class: 'timeline-shadow-path',
    });

    // Prepare for drawing
    this.pathLength = preparePathForDrawing(this.mainPath);
    preparePathForDrawing(this.glowPath);
    preparePathForDrawing(this.shadowPath);

    // Group
    const pathGroup = createSVG('g', { class: 'timeline-paths' });
    pathGroup.appendChild(this.shadowPath);
    pathGroup.appendChild(this.glowPath);
    pathGroup.appendChild(this.mainPath);
    this.svg.appendChild(pathGroup);
    this.pathGroup = pathGroup;
  }

  createMilestones() {
    const milestoneGroup = createSVG('g', { class: 'timeline-milestones' });

    this.options.milestones.forEach((data, index) => {
      const point = this.getPointAtProgress(data.position);
      if (!point) return;

      const marker = createMilestoneMarker(point.x, point.y, index, data);
      this.milestones.push(marker);
      milestoneGroup.appendChild(marker.element);
    });

    this.svg.appendChild(milestoneGroup);
    this.milestoneGroup = milestoneGroup;
  }

  getPointAtProgress(progress) {
    if (!this.mainPath) return null;
    const len = this.pathLength;
    const point = this.mainPath.getPointAtLength(len * progress);
    return { x: point.x, y: point.y };
  }

  setupResponsive() {
    makeResponsive(this.svg, this.container);
  }

  /* -----------------------------------------------------------------------
     Animation Methods
     ----------------------------------------------------------------------- */

  draw(progress) {
    const clampedProgress = Math.max(0, Math.min(1, progress));
    this.progress = clampedProgress;
    animatePathDraw(this.mainPath, clampedProgress, this.pathLength);
    animatePathDraw(this.glowPath, clampedProgress, this.pathLength);
    animatePathDraw(this.shadowPath, clampedProgress, this.pathLength);

    // Animate milestones as path draws - use clampedProgress for thresholds
    this.milestones.forEach((marker, index) => {
      const milestoneProgress = this.options.milestones[index]?.position || 0;
      const isReached = clampedProgress >= milestoneProgress;

      // Forward: animate in when reaching milestone
      if (isReached && !marker.animated) {
        marker.animated = true;
        marker.animateIn(index * this.options.staggerDelay);
      }
      // Reverse: reset animated flag when leaving milestone so re-entry works
      else if (!isReached && marker.animated) {
        marker.animated = false;
        marker.animateOut();
      }

      // Highlight active milestone - only call setActive if state changed
      const wasActive = this._prevActiveStates[index] ?? false;
      if (isReached !== wasActive) {
        marker.setActive(isReached);
        this._prevActiveStates[index] = isReached;
      }
    });
  }

  createDrawTimeline() {
    const tl = gsap.timeline({
      onUpdate: () => {
        this.draw(tl.progress());
      },
      onComplete: () => {
        this._drawCompletedNormally = true;
      },
      onKill: () => {
        this._drawCompletedNormally = false;
      },
    });

    tl.to({}, { duration: this.options.drawDuration, ease: chartEasings.drawSlow });

    return tl;
  }

  play() {
    // Kill any existing draw or reverse timeline
    this.timeline?.kill();
    this.reverseTimeline?.kill();
    this.reverseTimeline = null;
    this._drawCompletedNormally = false;
    this._prevActiveStates = [];

    this.isPlaying = true;
    this.timeline = this.createDrawTimeline();
    this.timeline.play();
  }

  pause() {
    this.timeline?.pause();
    this.isPlaying = false;
  }

  resume() {
    this.timeline?.resume();
    this.isPlaying = true;
  }

  reverse(duration = chartDurations.drawFast) {
    // Kill any existing draw timeline
    this.timeline?.kill();
    this.timeline = null;
    this._drawCompletedNormally = false;
    this._prevActiveStates = [];

    const tl = gsap.timeline({
      onComplete: () => {
        this.progress = 0;
        this.isPlaying = false;
      },
    });
    tl.to(
      [this.mainPath, this.glowPath, this.shadowPath],
      {
        strokeDashoffset: this.pathLength,
        duration,
        ease: chartEasings.drawFast,
      },
      0
    );
    this.milestones.forEach(marker => {
      marker.animated = false;
      marker.animateOut();
    });
    this.reverseTimeline = tl;
    this.isPlaying = false;
    return tl;
  }

  setProgress(progress) {
    const clampedProgress = this.clampProgress(progress);
    this.draw(clampedProgress);
  }

  // Clamp progress to [0, 1] for external use
  clampProgress(progress) {
    return Math.max(0, Math.min(1, progress));
  }

  getTimeline() {
    return this.createDrawTimeline();
  }

  // Jump to specific milestone
  goToMilestone(index) {
    const milestone = this.options.milestones[index];
    if (milestone) {
      this.setProgress(milestone.position);
    }
  }

  destroy() {
    this.timeline?.kill();
    this.timeline = null;
    this.reverseTimeline?.kill();
    this.reverseTimeline = null;
    this.milestones.forEach(marker => marker.cleanup?.());
    this.svg?.remove();
    this.milestones = [];
    this._prevActiveStates = [];
  }
}

/* -----------------------------------------------------------------------
   Factory & Static Render
   ----------------------------------------------------------------------- */
export function createTimelinePathChart(container, options = {}) {
  return new TimelinePathChart(container, options);
}

export function renderTimelinePathStatic(container, options = {}) {
  const { svg } = createChartContainer(
    options.width || chartViewBoxes.timeline.width,
    options.height || chartViewBoxes.timeline.height,
    'timeline-chart-static'
  );

  const path = createSVG('path', {
    d: options.pathData || chartPaths.timelineCurve,
    fill: 'none',
    stroke: 'var(--color-secondary-300)',
    'stroke-width': options.strokeWidth || chartSizes.strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });

  const defs = svg.querySelector('defs');
  addPathGradient(defs, 'timeline-gradient-static');
  path.setAttribute('stroke', 'url(#timeline-gradient-static)');

  svg.appendChild(path);
  container.appendChild(svg);
  makeResponsive(svg, container);
  applyChartTheme(svg);

  return svg;
}

export default {
  TimelinePathChart,
  createTimelinePathChart,
  renderTimelinePathStatic,
  defaultMilestones,
};
