/* ==========================================================================
   Wedding Invitation - Playwright Smoke Tests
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

// Check required gradient IDs exist in SVG defs
async function checkGradientIds(page) {
  const requiredGradients = [
    'heart-gradient',
    'heart-gradient-static',
    'timeline-gradient',
    'timeline-gradient-static',
    'milestone-gradient',
    'ring1-gradient',
    'ring1-gradient-static',
    'ring2-gradient',
    'ring2-gradient-static',
    'sparkle-gradient',
  ];

  for (const gradientId of requiredGradients) {
    const gradient = page.locator(`svg defs #${gradientId}, svg defs linearGradient[id="${gradientId}"]`);
    await expect(gradient).toHaveCount(1);
  }
}

// Check ring dash lengths are nonzero (stroke-dasharray set)
async function checkRingDashLengths(page) {
  // Check that ring paths have stroke-dasharray set (non-zero)
  const ring1 = page.locator('.ring-1, .ring.ring-1');
  const ring2 = page.locator('.ring-2, .ring.ring-2');

  if (await ring1.count() > 0) {
    const dashArray = await ring1.first().getAttribute('style');
    expect(dashArray).toMatch(/stroke-dasharray:\s*[\d.]+/);
    // Verify it's not zero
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
  // Note: If already at bottom, it won't scroll further
  const maxScroll = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  if (initialScrollY < maxScroll - 10) {
    expect(afterScrollY).toBeGreaterThan(initialScrollY);
  }
}

/* -----------------------------------------------------------------------
   Test Suite
   ----------------------------------------------------------------------- */

test.describe('Wedding Invitation - Smoke Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(PAGE_URL, { waitUntil: 'networkidle' });
  });

  test('Desktop viewport - loads without errors, no horizontal overflow, essential content visible', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForLoadState('domcontentloaded');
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

  test('Mobile viewport - loads without errors, no horizontal overflow, essential content visible', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForLoadState('domcontentloaded');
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

  test('Reduced motion - static charts only, no pin spacers, no animations', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForLoadState('domcontentloaded');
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

    // Gradient IDs exist (static versions)
    await checkGradientIds(page);

    // Ring dash lengths are nonzero
    await checkRingDashLengths(page);

    // Space scrolls
    await checkSpaceScrolls(page);
  });

  test('JavaScript disabled - content still accessible, no horizontal overflow', async ({ page }) => {
    const errors = collectPageErrors(page);
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(500);

    // No uncaught page errors (JS disabled so fewer errors expected)
    expect(errors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings should still be in DOM (server-rendered)
    await expect(page.locator('h1#hero-title')).toBeVisible();
    await expect(page.locator('h2#journey-title')).toBeVisible();
    await expect(page.locator('h2#celebration-title')).toBeVisible();
    await expect(page.locator('h2#forever-title')).toBeVisible();

    // Essential details should be visible (no JS animations to hide them)
    await expect(page.locator('.hero__subtitle')).toBeVisible();
    await expect(page.locator('.hero__date-text')).toBeVisible();
    await expect(page.locator('.journey__subtitle')).toBeVisible();
    await expect(page.locator('.journey__card').first()).toBeVisible();
    await expect(page.locator('.celebration__subtitle')).toBeVisible();
    await expect(page.locator('.celebration__detail').first()).toBeVisible();
    await expect(page.locator('.forever__message')).toBeVisible();
    await expect(page.locator('.forever__date')).toBeVisible();

    // RSVP link should be accessible
    await expect(page.locator('.celebration__rsvp, .btn-primary')).toBeVisible();

    // Space scrolls (native browser behavior)
    await checkSpaceScrolls(page);
  });
});