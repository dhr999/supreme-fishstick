/* ==========================================================================
   Chart Theme - Centralized theming for all charts
   ========================================================================== */

/* -----------------------------------------------------------------------
   Chart Color Tokens (mirror CSS tokens)
   ----------------------------------------------------------------------- */
export const chartColors = {
  // Primary brand colors
  primary: {
    50: '#fdf2f5',
    100: '#fce4ec',
    200: '#f8bdc9',
    300: '#f08aa8',
    400: '#e65c7d',
    500: '#d63a5e',
    600: '#c22a4d',
    700: '#a3203e',
    800: '#881e36',
    900: '#721b30',
  },

  // Secondary (text/dark)
  secondary: {
    50: '#f5f5f4',
    100: '#e7e5e4',
    200: '#d6d3d1',
    300: '#a8a29e',
    400: '#78716c',
    500: '#57534e',
    600: '#44403c',
    700: '#3d3935',
    800: '#292524',
    900: '#1c1917',
  },

  // Accent (gold/champagne)
  accent: {
    50: '#fefce8',
    100: '#fef9c3',
    200: '#fef08a',
    300: '#fde047',
    400: '#facc15',
    500: '#eab308',
    600: '#ca8a04',
    700: '#a16207',
    800: '#854d0e',
    900: '#713f12',
  },

  // Sage/green
  sage: {
    50: '#f6fef9',
    100: '#e8fdf2',
    200: '#d1fadf',
    300: '#a8f4c5',
    400: '#6ee8a7',
    500: '#34d399',
    600: '#10b981',
    700: '#059669',
    800: '#047857',
    900: '#065f46',
  },

  // Semantic chart colors
  stroke: '#d6d3d1',
  strokeActive: '#d63a5e',
  fill: '#d63a5e',
  gold: '#d4af37',
  rose: '#e8b4b8',
  goldLight: '#f5d742',
  goldDark: '#c9a84c',
  roseLight: '#f8c8cc',
  roseDark: '#d89aa0',

  // Background
  bgPrimary: '#fafaf9',
  bgCard: '#ffffff',
  bgDark: '#1c1917',

  // Text
  textPrimary: '#1c1917',
  textSecondary: '#57534e',
  textMuted: '#a8a29e',
  textInverse: '#ffffff',
};

/* -----------------------------------------------------------------------
   Chart Sizing Tokens
   ----------------------------------------------------------------------- */
export const chartSizes = {
  strokeWidth: 2.5,
  strokeWidthBold: 4,
  strokeWidthHairline: 1,
  markerSize: 8,
  markerSizeSm: 5,
  markerSizeLg: 12,
  markerSizeXl: 16,
  milestoneOuter: 14,
  milestoneInner: 6,
  pulseStart: 14,
  pulseEnd: 28,
  particleSize: 4,
  particleSizeLg: 6,
  sparkleSize: 8,
  sparkleSizeLg: 12,
};

/* -----------------------------------------------------------------------
   Chart Animation Durations
   ----------------------------------------------------------------------- */
export const chartDurations = {
  fast: 0.3,
  normal: 0.6,
  slow: 1.0,
  slower: 1.5,
  slowest: 2.0,
  draw: 1.5,
  drawFast: 0.8,
  drawSlow: 2.5,
  pulse: 1.5,
  stagger: 0.08,
  staggerSlow: 0.15,
};

/* -----------------------------------------------------------------------
   Chart Easings
   ----------------------------------------------------------------------- */
export const chartEasings = {
  draw: 'power2.inOut',
  drawFast: 'power1.inOut',
  drawSlow: 'power3.inOut',
  entrance: 'back.out(1.7)',
  entranceSoft: 'power3.out',
  exit: 'power2.in',
  pulse: 'power1.out',
  elastic: 'elastic.out(1, 0.5)',
  bounce: 'bounce.out',
};

/* -----------------------------------------------------------------------
   Chart ViewBox Presets
   ----------------------------------------------------------------------- */
export const chartViewBoxes = {
  heart: { width: 200, height: 180 },
  timeline: { width: 800, height: 200 },
  timelineVertical: { width: 200, height: 800 },
  rings: { width: 300, height: 300 },
  hero: { width: 400, height: 300 },
};

/* -----------------------------------------------------------------------
   Path Definitions
   ----------------------------------------------------------------------- */
export const chartPaths = {
  // Heart shape path (centered in 200x180 viewBox)
  heart: 'M100,150 C100,150 50,100 50,60 C50,30 75,10 100,40 C125,10 150,30 150,60 C150,100 100,150 100,150 Z',

  // Alternative simpler heart
  heartSimple: 'M100,160 C100,160 40,120 40,70 C40,35 65,10 100,45 C135,10 160,35 160,70 C160,120 100,160 100,160 Z',

  // Small heart for particles
  heartTiny: 'M10,15 C10,15 5,10 5,6 C5,3 7.5,1 10,4 C12.5,1 15,3 15,6 C15,10 10,15 10,15 Z',

  // Ring paths (for two interlocking rings)
  ring1: 'M150,150 m-80,0 a80,80 0 1,0 160,0 a80,80 0 1,0 -160,0',
  ring2: 'M150,150 m-70,0 a70,70 0 1,0 140,0 a70,70 0 1,0 -140,0',

  // Wave path for decorative elements
  wave: 'M0,100 Q50,80 100,100 T200,100 T300,100 T400,100',

  // Curved timeline path (S-curve)
  timelineCurve: 'M50,100 C200,50 400,150 550,100 C700,50 750,100 750,100',
};

/* -----------------------------------------------------------------------
   Milestone Data Structure
   ----------------------------------------------------------------------- */
export const milestoneTemplate = {
  label: '',
  date: '',
  description: '',
  position: 0, // 0-1 along path
  icon: null, // Optional SVG element
  color: null, // Override color
};

/* -----------------------------------------------------------------------
   Theme Variants
   ----------------------------------------------------------------------- */
export const chartThemes = {
  default: {
    stroke: chartColors.stroke,
    strokeActive: chartColors.strokeActive,
    fill: chartColors.fill,
    gold: chartColors.gold,
    rose: chartColors.rose,
    text: chartColors.textPrimary,
    textMuted: chartColors.textMuted,
    bg: chartColors.bgPrimary,
  },

  dark: {
    stroke: chartColors.secondary[700],
    strokeActive: chartColors.primary[300],
    fill: chartColors.primary[400],
    gold: chartColors.accent[300],
    rose: chartColors.primary[200],
    text: chartColors.secondary[50],
    textMuted: chartColors.secondary[400],
    bg: chartColors.bgDark,
  },

  minimal: {
    stroke: chartColors.secondary[200],
    strokeActive: chartColors.secondary[600],
    fill: chartColors.secondary[600],
    gold: chartColors.accent[500],
    rose: chartColors.primary[300],
    text: chartColors.textPrimary,
    textMuted: chartColors.textMuted,
    bg: 'transparent',
  },
};

/* -----------------------------------------------------------------------
   Get CSS Variable Value (for JS calculations)
   ----------------------------------------------------------------------- */
export function getCSSVar(name, fallback = '') {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

export function getChartColor(name) {
  return getCSSVar(`--color-${name}`) || chartColors[name] || '';
}

/* -----------------------------------------------------------------------
   Responsive Chart Config
   ----------------------------------------------------------------------- */
export function getResponsiveChartConfig(baseConfig) {
  const isMobile = window.innerWidth < 768;
  const isTablet = window.innerWidth >= 768 && window.innerWidth < 1024;

  if (isMobile) {
    return {
      ...baseConfig,
      viewBox: baseConfig.mobileViewBox || baseConfig.viewBox,
      strokeWidth: (baseConfig.strokeWidth || chartSizes.strokeWidth) * 0.8,
      markerSize: (baseConfig.markerSize || chartSizes.markerSize) * 0.8,
      fontSize: '10px',
    };
  }

  if (isTablet) {
    return {
      ...baseConfig,
      strokeWidth: (baseConfig.strokeWidth || chartSizes.strokeWidth) * 0.9,
      markerSize: (baseConfig.markerSize || chartSizes.markerSize) * 0.9,
      fontSize: '11px',
    };
  }

  return {
    ...baseConfig,
    strokeWidth: baseConfig.strokeWidth || chartSizes.strokeWidth,
    markerSize: baseConfig.markerSize || chartSizes.markerSize,
    fontSize: '12px',
  };
}

export default {
  chartColors,
  chartSizes,
  chartDurations,
  chartEasings,
  chartViewBoxes,
  chartPaths,
  milestoneTemplate,
  chartThemes,
  getCSSVar,
  getChartColor,
  getResponsiveChartConfig,
};
