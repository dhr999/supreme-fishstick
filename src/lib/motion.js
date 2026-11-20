/* ==========================================================================
   Motion Utilities - Reduced Motion, MatchMedia, Shared Easings
   ========================================================================== */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/* -----------------------------------------------------------------------
   Reduced Motion Detection
   ----------------------------------------------------------------------- */
export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* -----------------------------------------------------------------------
   Breakpoint Media Queries (matching tokens.css)
   ----------------------------------------------------------------------- */
export const mediaQueries = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
  wide: '(min-width: 1280px)',
  reducedMotion: '(prefers-reduced-motion: reduce)',
  noReducedMotion: '(not (prefers-reduced-motion: reduce))',
  hover: '(hover: hover)',
  noHover: '(hover: none)',
  dark: '(prefers-color-scheme: dark)',
  light: '(prefers-color-scheme: light)',
};

/* -----------------------------------------------------------------------
   GSAP MatchMedia Helper
   Creates responsive GSAP contexts that auto-cleanup on breakpoint change
   ----------------------------------------------------------------------- */
export function createMatchMedia() {
  return gsap.matchMedia();
}

/* -----------------------------------------------------------------------
   Shared Easings (matching CSS tokens)
   ----------------------------------------------------------------------- */
export const easings = {
  linear: 'none',
  in: 'power1.in',
  out: 'power1.out',
  inOut: 'power1.inOut',

  power1: { in: 'power1.in', out: 'power1.out', inOut: 'power1.inOut' },
  power2: { in: 'power2.in', out: 'power2.out', inOut: 'power2.inOut' },
  power3: { in: 'power3.in', out: 'power3.out', inOut: 'power3.inOut' },
  power4: { in: 'power4.in', out: 'power4.out', inOut: 'power4.inOut' },

  expo: { in: 'expo.in', out: 'expo.out', inOut: 'expo.inOut' },

  back: { in: 'back.in(1.7)', out: 'back.out(1.7)', inOut: 'back.inOut(1.7)' },

  elastic: { in: 'elastic.in(1, 0.3)', out: 'elastic.out(1, 0.3)', inOut: 'elastic.inOut(1, 0.3)' },

  scrub: 'none',
  scrubSmooth: 'power1.inOut',

  entrance: 'power3.out',
  entranceSlow: 'expo.out',

  exit: 'power2.in',
  exitFast: 'power3.in',
};

/* -----------------------------------------------------------------------
   Duration Constants (ms)
   ----------------------------------------------------------------------- */
export const durations = {
  fast: 0.15,
  normal: 0.3,
  slow: 0.5,
  slower: 0.8,
  slowest: 1.2,
  entrance: 1.0,
  entranceSlow: 1.5,
};

/* -----------------------------------------------------------------------
   Reduced Motion GSAP Config (internal use only)
   ----------------------------------------------------------------------- */
function setupReducedMotion() {
  const mm = createMatchMedia();

  mm.add('(prefers-reduced-motion: reduce)', () => {
    ScrollTrigger.getAll().forEach((st) => {
      if (st.vars.scrub !== false && st.vars.scrub !== 0) {
        st.vars.scrub = 0;
        st.animation?.progress(1);
      }
    });

    ScrollTrigger.getAll().forEach((st) => {
      if (st.vars.pin) {
        st.vars.pin = false;
      }
    });

    gsap.defaults({
      duration: 0,
      ease: 'none',
    });
  });

  return mm;
}

/* -----------------------------------------------------------------------
   Initialize All Motion Systems
   ----------------------------------------------------------------------- */
export async function initMotion() {
  await waitForFonts();
  await waitForImages();

  ScrollTrigger.refresh();

  return null;
}

/* -----------------------------------------------------------------------
   Font Load Helper - Call ScrollTrigger.refresh() after fonts load
   ----------------------------------------------------------------------- */
async function waitForFonts() {
  if (!document.fonts) return;

  try {
    await document.fonts.ready;
    await new Promise((r) => requestAnimationFrame(r));
    ScrollTrigger.refresh();
  } catch (e) {
    console.warn('Font loading failed:', e);
    ScrollTrigger.refresh();
  }
}

/* -----------------------------------------------------------------------
   Image Load Helper
   ----------------------------------------------------------------------- */
async function waitForImages(selector = 'img') {
  const images = Array.from(document.querySelectorAll(selector));
  const promises = images.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise((resolve) => {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  });
  return Promise.all(promises);
}