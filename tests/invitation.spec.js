/* ==========================================================================
   Wedding Invitation - Playwright Smoke Tests
   Four scenarios: Desktop, Mobile, Reduced Motion, JavaScript Disabled
   ========================================================================== */

import { test, expect } from '@playwright/test';

/* -----------------------------------------------------------------------
   Test Helpers
   ----------------------------------------------------------------------- */

const PAGE_URL = '/wedding-invitation/';

// Collect console errors during test
function collectPageErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  page.on('pageerror', (error) => {
    errors.push(error.message);
  });
  return errors;
}

// Check for horizontal overflow
async function checkNoHorizontalOverflow(page) {
  const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  expect(bodyWidth).toBeLessThanOrEqual(viewportWidth + 1); // Allow 1px rounding
}

// Check essential headings are visible
async function checkEssentialHeadings(page) {
  await expect(page.locator('h1#hero-title')).toBeVisible();
  await expect(page.locator('h2#journey-title')).toBeVisible();
  await expect(page.locator('h2#celebration-title')).toBeVisible();
  await expect(page.locator('h2#forever-title')).toBeVisible();
}

// Check essential details are visible
async function checkEssentialDetails(page) {
  // Hero section
  await expect(page.locator('.hero__subtitle')).toBeVisible();
  await expect(page.locator('.hero__date-text')).toBeVisible();

  // Journey section
  await expect(page.locator('.journey__subtitle')).toBeVisible();
  await expect(page.locator('.journey__card').first()).toBeVisible();

  // Celebration section
  await expect(page.locator('.celebration__subtitle')).toBeVisible();
  await expect(page.locator('.celebration__detail').first()).toBeVisible();

  // Forever section
  await expect(page.locator('.forever__message')).toBeVisible();
  await expect(page.locator('.forever__date')).toBeVisible();
}

// Check RSVP button/link is visible
async function checkRSVPVisible(page) {
  await expect(page.locator('.celebration__rsvp, .btn-primary')).toBeVisible();
}

// Check reduced motion mode: exactly one SVG per chart, no pin spacers
async function checkReducedMotionCharts(page) {
  // Hero chart - should have exactly one SVG (static render)
  const heroCharts = page.locator('.hero__chart svg');
  await expect(heroCharts).toHaveCount(1);

  // Journey chart - should have exactly one SVG (static render)
  const journeyCharts = page.locator('.journey__chart svg');
  await expect(journeyCharts).toHaveCount(1);

  // Celebration chart - should have exactly one SVG (static render)
  const celebrationCharts = page.locator('.celebration__chart svg');
  await expect(celebrationCharts).toHaveCount(1);

  // No pin spacers (ScrollTrigger pin-spacer elements)
  const pinSpacers = page.locator('[data-pin-spacer], .pin-spacer, [style*="pin-spacer"]');
  await expect(pinSpacers).toHaveCount(0);

  // ScrollTrigger markers should not exist
  const stMarkers = page.locator('[data-scrolltrigger-marker], .gsap-marker');
  await expect(stMarkers).toHaveCount(0);
}

// Check required gradient IDs exist in SVG defs (JS-enabled scenarios only)
async function checkGradientIds(page) {
  const requiredGradients = [
    'heart-gradient',
    'timeline-gradient',
    'milestone-gradient',
    'ring1-gradient',
    'ring2-gradient',
    'sparkle-gradient',
  ];

  for (const gradientId of requiredGradients) {
    const gradient = page.locator(`svg defs #${gradientId}, svg defs linearGradient[id="${gradientId}"]`);
    await expect(gradient).toHaveCount(1);
  }
}

// Check ring dash lengths are nonzero (animated rings only, JS-enabled)
async function checkRingDashLengths(page) {
  // Check that ring paths have stroke-dasharray set (non-zero)
  const ring1 = page.locator('.ring-1, .ring.ring-1');
  const ring2 = page.locator('.ring-2, .ring.ring-2');

  if (await ring1.count() > 0) {
    const dashArray = await ring1.first().getAttribute('style');
    expect(dashArray).toMatch(/stroke-dasharray:\s*[\d.]+/);
    const dashValue = dashArray?.match(/stroke-dasharray:\s*([\d.]+)/);
    if (dashValue) {
      expect(parseFloat(dashValue[1])).toBeGreaterThan(0);
    }
  }

  if (await ring2.count() > 0) {
    const dashArray = await ring2.first().getAttribute('style');
    expect(dashArray).toMatch(/stroke-dasharray:\s*[\d.]+/);
    const dashValue = dashArray?.match(/stroke-dasharray:\s*([\d.]+)/);
    if (dashValue) {
      expect(parseFloat(dashValue[1])).toBeGreaterThan(0);
    }
  }
}

// Check space key still scrolls the page
async function checkSpaceScrolls(page) {
  const initialScrollY = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Space');
  await page.waitForTimeout(100); // Allow scroll to happen
  const afterScrollY = await page.evaluate(() => window.scrollY);

  // Space should scroll down (or at least attempt to)
  const maxScroll = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (initialScrollY < maxScroll - 10) {
    expect(afterScrollY).toBeGreaterThan(initialScrollY);
  }
}

/* -----------------------------------------------------------------------
   Common Test Setup
   ----------------------------------------------------------------------- */

test.beforeEach(async ({ page }) => {
  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
});

/* -----------------------------------------------------------------------
   Scenario 1: Desktop
   ----------------------------------------------------------------------- */

test.describe('Desktop viewport', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('loads without errors, no horizontal overflow, essential content visible', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForTimeout(500); // Allow animations to settle

    // No uncaught page errors
    expect(errors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings visible
    await checkEssentialHeadings(page);

    // Essential details visible
    await checkEssentialDetails(page);

    // RSVP visible
    await checkRSVPVisible(page);

    // Gradient IDs exist
    await checkGradientIds(page);

    // Ring dash lengths are nonzero
    await checkRingDashLengths(page);

    // Space scrolls
    await checkSpaceScrolls(page);
  });
});

/* -----------------------------------------------------------------------
   Scenario 2: Mobile
   ----------------------------------------------------------------------- */

test.describe('Mobile viewport', () => {
  test.use({ viewport: { width: 375, height: 667 }, isMobile: true });

  test('loads without errors, no horizontal overflow, essential content visible', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForTimeout(500);

    // No uncaught page errors
    expect(errors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings visible
    await checkEssentialHeadings(page);

    // Essential details visible
    await checkEssentialDetails(page);

    // RSVP visible
    await checkRSVPVisible(page);

    // Gradient IDs exist
    await checkGradientIds(page);

    // Ring dash lengths are nonzero
    await checkRingDashLengths(page);

    // Space scrolls
    await checkSpaceScrolls(page);
  });
});

/* -----------------------------------------------------------------------
   Scenario 3: Reduced Motion
   ----------------------------------------------------------------------- */

test.describe('Reduced motion', () => {
  test.use({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });

  test('static charts only, no pin spacers, no animations', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForTimeout(500);

    // No uncaught page errors
    expect(errors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings visible
    await checkEssentialHeadings(page);

    // Essential details visible
    await checkEssentialDetails(page);

    // RSVP visible
    await checkRSVPVisible(page);

    // Reduced motion specific checks
    await checkReducedMotionCharts(page);

    // Space scrolls
    await checkSpaceScrolls(page);
  });
});

/* -----------------------------------------------------------------------
   Scenario 4: JavaScript Disabled
   ----------------------------------------------------------------------- */

test.describe('JavaScript disabled', () => {
  test.use({ viewport: { width: 1280, height: 720 }, javaScriptEnabled: false });

  test('content still accessible, no horizontal overflow', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForTimeout(500);

    // No uncaught page errors (JS disabled so fewer errors expected)
    expect(errors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings should still be in DOM (server-rendered)
    await checkEssentialHeadings(page);

    // Essential details should be visible (no JS animations to hide them)
    await checkEssentialDetails(page);

    // RSVP link should be accessible
    await checkRSVPVisible(page);

    // Space scrolls (native browser behavior)
    await checkSpaceScrolls(page);
  });
});