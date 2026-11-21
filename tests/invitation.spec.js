/* ==========================================================================
   Wedding Invitation - Playwright Smoke Tests
   Four scenarios: Desktop, Mobile, Reduced Motion, JavaScript Disabled
   ========================================================================== */

import { test, expect } from '@playwright/test';

/* -----------------------------------------------------------------------
   Test Helpers
   ----------------------------------------------------------------------- */

const PAGE_URL = '/wedding-invitation/';

// Collect console errors during test - listeners attached before navigation
function setupErrorCollection(page) {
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

// Check required gradient IDs exist in SVG defs (animated IDs for normal, static IDs for reduced)
async function checkGradientIds(page, isReducedMotion = false) {
  const animatedGradients = [
    'heart-gradient',
    'timeline-gradient',
    'milestone-gradient',
    'ring1-gradient',
    'ring2-gradient',
    'sparkle-gradient',
  ];

  const staticGradients = [
    'heart-gradient-static',
    'timeline-gradient-static',
    'ring1-gradient-static',
    'ring2-gradient-static',
  ];

  const gradientsToCheck = isReducedMotion ? staticGradients : animatedGradients;

  for (const gradientId of gradientsToCheck) {
    const gradient = page.locator(`svg defs #${gradientId}, svg defs linearGradient[id="${gradientId}"]`);
    await expect(gradient).toHaveCount(1);
  }
}

// Check ring dash lengths are nonzero (animated rings only)
async function checkRingDashLengths(page) {
  // Check that animated ring paths have stroke-dasharray set (non-zero)
  // In reduced motion, rings are static so we skip this check
  const ring1 = page.locator('.celebration__chart .ring-1, .celebration__chart .ring.ring-1');
  const ring2 = page.locator('.celebration__chart .ring-2, .celebration__chart .ring.ring-2');

  for (const ring of [ring1, ring2]) {
    if (await ring.count() > 0) {
      const style = await ring.first().getAttribute('style');
      expect(style).toMatch(/stroke-dasharray:\s*[\d.]+/);
      const dashValue = style?.match(/stroke-dasharray:\s*([\d.]+)/);
      if (dashValue) {
        expect(parseFloat(dashValue[1])).toBeGreaterThan(0);
      }
    }
  }
}

// Check space key still scrolls the page
async function checkSpaceScrolls(page) {
  const initialScrollY = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Space');
  // Use web-first assertion instead of fixed timeout
  await expect.poll(async () => {
    return await page.evaluate(() => window.scrollY);
  }, { timeout: 1000 }).toBeGreaterThan(initialScrollY);
}

// Wait for page to be fully ready
async function waitForPageReady(page) {
  await page.waitForLoadState('domcontentloaded');
  // Wait for any async work to settle
  await page.waitForFunction(() => document.readyState === 'complete');
}

/* -----------------------------------------------------------------------
   Intro Envelope Helper
   ----------------------------------------------------------------------- */
// Opens the 3D envelope intro if present. Tolerates absence (reduced motion /
// JS-disabled scenarios where the intro is skipped). Waits for the overlay to
// be hidden/detached before resolving.
async function openEnvelope(page) {
  const intro = page.locator('.intro');
  const openButton = page.locator('.intro__open');

  // If intro isn't present at all, nothing to open (e.g. JS disabled)
  if ((await intro.count()) === 0) return;

  // Wait for the open button to be ready, then click it
  if ((await openButton.count()) > 0) {
    await openButton.first().waitFor({ state: 'visible', timeout: 5000 });
    await openButton.first().click();
  }

  // Wait for overlay to be hidden / detached (with a timeout guard)
  try {
    await intro.first().waitFor({ state: 'hidden', timeout: 10000 });
  } catch {
    // Fallback: wait for detached
    await intro.first().waitFor({ state: 'detached', timeout: 5000 });
  }

  // Give the page a moment to reveal content & play hero entrance
  await page.waitForTimeout(500);
}

/* -----------------------------------------------------------------------
   Common Test Setup - Error collection attached before navigation
   ----------------------------------------------------------------------- */

test.beforeEach(async ({ page }) => {
  const errors = setupErrorCollection(page);
  // Store errors on page for test access
  page.testErrors = errors;
  await page.goto(PAGE_URL, { waitUntil: 'domcontentloaded' });
  await waitForPageReady(page);
});

/* -----------------------------------------------------------------------
   Scenario 1: Desktop
   ----------------------------------------------------------------------- */

test.describe('Desktop viewport', () => {
  test.use({ viewport: { width: 1280, height: 720 } });

  test('loads without errors, no horizontal overflow, essential content visible', async ({ page }) => {
    // Intro overlay visible on load
    await expect(page.locator('.intro')).toBeVisible();

    // Open the envelope intro
    await openEnvelope(page);

    // Intro gone after click
    await expect(page.locator('.intro')).toBeHidden();

    // No uncaught page errors
    expect(page.testErrors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings visible
    await checkEssentialHeadings(page);

    // Essential details visible
    await checkEssentialDetails(page);

    // RSVP visible
    await checkRSVPVisible(page);

    // Gradient IDs exist (animated versions)
    await checkGradientIds(page, false);

    // Ring dash lengths are nonzero (animated rings)
    await checkRingDashLengths(page);

    // Space scrolls
    await checkSpaceScrolls(page);
  });

  test('keyboard: Enter on the focused open button opens the envelope', async ({ page }) => {
    // Intro overlay visible on load
    await expect(page.locator('.intro')).toBeVisible();

    // Focus the body, then Tab to the open button and press Enter
    await page.focus('body');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    // Intro should be hidden after opening
    await expect(page.locator('.intro')).toBeHidden({ timeout: 10000 });

    // Essential content still visible
    await checkEssentialHeadings(page);
  });
});

/* -----------------------------------------------------------------------
   Scenario 2: Mobile
   ----------------------------------------------------------------------- */

test.describe('Mobile viewport', () => {
  test.use({ viewport: { width: 375, height: 667 }, isMobile: true });

  test('loads without errors, no horizontal overflow, essential content visible', async ({ page }) => {
    // Intro overlay visible on load
    await expect(page.locator('.intro')).toBeVisible();

    // Open the envelope intro
    await openEnvelope(page);

    // Intro gone after click
    await expect(page.locator('.intro')).toBeHidden();

    // No uncaught page errors
    expect(page.testErrors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

    // No horizontal overflow
    await checkNoHorizontalOverflow(page);

    // Essential headings visible
    await checkEssentialHeadings(page);

    // Essential details visible
    await checkEssentialDetails(page);

    // RSVP visible
    await checkRSVPVisible(page);

    // Gradient IDs exist (animated versions)
    await checkGradientIds(page, false);

    // Ring dash lengths are nonzero (animated rings)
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

  test('static charts only, no pin spacers, no animations, intro skipped', async ({ page }) => {
    // Intro should NOT be visible (skipped under reduced motion)
    await expect(page.locator('.intro')).not.toBeVisible();

    // No uncaught page errors
    expect(page.testErrors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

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
    await checkGradientIds(page, true);

    // Space scrolls
    await checkSpaceScrolls(page);
  });
});

/* -----------------------------------------------------------------------
   Scenario 4: JavaScript Disabled
   ----------------------------------------------------------------------- */

test.describe('JavaScript disabled', () => {
  test.use({ viewport: { width: 1280, height: 720 }, javaScriptEnabled: false });

  test('content still accessible, no horizontal overflow, no intro overlay', async ({ page }) => {
    // No intro overlay should be present/visible without JavaScript
    await expect(page.locator('.intro')).not.toBeVisible();

    // No uncaught page errors (JS disabled so fewer errors expected)
    expect(page.testErrors.filter(e => !e.includes('favicon') && !e.includes('preload'))).toHaveLength(0);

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