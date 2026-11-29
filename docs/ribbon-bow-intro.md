# Plan: Ribbon-Bow Envelope Intro (matches reference reel)

Branch: `feature/ribbon-bow-intro` (worktree `ribbon-bow-intro`)

## Reference behavior (from the Instagram reel screenshot)

The reel shows a hand holding a phone displaying a painted Italian-coast
invitation envelope tied with a **white satin ribbon bow**. The sequence:

1. **Page loads → envelope shown with a nicely tied bow** (idle, gentle bob).
2. **The bow unties** — the two loops pull in and off, and the **two ribbon
   tails part: one sweeps UP, the other sweeps DOWN**, then drift away/fade.
3. **The envelope flap opens** (hinge at the top edge).
4. **The card rises out**, the scene fades/scales away, the overlay is
   removed, and the current page (hero) is revealed.

The sequence should **auto-play on load** (it's an intro, not a click-gate),
with a skip affordance (click / Enter / Space anywhere on the overlay, plus a
visible "Skip" hint) and the existing reduced-motion / no-WebGL fallback that
shows the page immediately.

## Current state

`src/sections/intro.js` builds a Three.js envelope with a **wax seal** that
splits on click, then flap opens on click. We replace the wax seal with a
ribbon bow and make the whole thing auto-play in the order above.

## Target sequence & timings (GSAP timeline over three.js objects)

| # | Phase | Approx duration | Notes |
|---|-------|-----------------|-------|
| 0 | Idle: tied bow, bob + mouse parallax | ~1.0 s | existing idle loop |
| 1 | Bow unties: loops collapse into knot & vanish | ~0.5 s | power2.in |
| 2 | Tails part: left tail up, right tail down (slight flutter) | ~0.9 s | elastic/back out |
| 3 | Tails fade/drift off | ~0.4 s | |
| 4 | Flap opens (hinge top, rotates back past 90°) | ~1.2 s | back.out(1.2) |
| 5 | Card rises out of envelope | ~1.0 s | back.out(1.4) |
| 6 | Scene scales down + fades, overlay removed | ~0.7 s | then `onOpened()` |

Total ≈ 5.5 s. `finish()` keeps current behavior: hide overlay, unlock
scroll, dispose three.js, focus `#hero-title`, call `options.onOpened()`
(main.js plays the hero entrance).

## Contract (must stay stable)

- `src/sections/intro.js` exports `initIntroSection(container, options)` →
  section object with `init()` (via factory), `open()` (= skip to end),
  `kill()`, `skipIntro()`, `finish()`, `notifyOpened()`, `dispose()`.
- `options.onOpened` callback fires exactly once when the intro completes
  (auto or skipped) or when skipped via reduced motion.
- Markup in `index.html` keeps `.intro`, `.intro__canvas`, `.intro__open`
  (full-area invisible button, now acts as **skip**), `.intro__hint`.
- Scroll lock classes `intro-locked` on `html`/`body` while overlay is up.
- Reduced motion (`prefers-reduced-motion`) or WebGL failure → overlay hidden
  immediately, page visible, `onOpened()` fired.

## Task briefs (dispatched to Nvidia Nemotron 3 Ultra agents)

### Task A — Core scene & sequence (`src/sections/intro.js` + new lib files only)
Owns: `src/sections/intro.js`, and may create NEW files under `src/lib/`
(e.g. `src/lib/ribbonBow.js`, `src/lib/paintedArt.js`). Do NOT touch
`index.html`, `src/main.js`, `src/styles/**`, or any test files.

- Remove the wax seal; build a **white satin ribbon bow** on the envelope
  front: two loops, a knot, two tails, plus a ribbon band wrapping the
  envelope (as in the reference). Tube/ribbon geometry with a soft white
  physical material (clearcoat sheen). Bow centered on the flap.
- Painted look: canvas-generated textures — envelope front/pocket painted
  like an Italian (Amalfi) coast scene with floral border; card shows the
  painted invitation ("You're invited", names, date). Keep existing paper
  texture for back/seams.
- Re-timed auto-play timeline per the table above: idle → untie (loops in,
  tails left-UP / right-DOWN with flutter) → flap open → card rise → fade →
  `finish()`. Start automatically ~0.9 s after init unless reduced motion.
- `open()` = skip: jump timeline to end / call `finish()` safely (idempotent
  via `this.opened`). Keep keyboard activation on `.intro__open`.
- Keep mouse parallax, resize handling, dispose/kill, focus management.
- Must keep exporting `initIntroSection` with the same signature and section
  API listed above so `src/main.js` and tests keep working.

### Task B — Markup, styles, wiring (`index.html`, `src/styles/sections/intro.css`, `src/main.js` only)
Owns: `index.html` (intro block only), `src/styles/sections/intro.css`,
`src/main.js`. Do NOT touch `src/sections/intro.js` or test files.

- Intro block: keep `.intro > .intro__canvas + .intro__open + .intro__hint`.
  Update copy/ARIA for auto-play + skip: `aria-label` on dialog e.g.
  "Your invitation", open button `aria-label="Skip the intro"`, hint text
  like "Tap anywhere to skip". Update the `role="dialog"` label accordingly.
- `intro.css`: style the hint as a subtle "Skip intro" pill (bottom center),
  keep pulse, keep scroll-lock, reduced-motion and print rules.
- `main.js`: no behavioral change needed if defaults auto-play; just pass/
  document the option (e.g. `initIntroSection(introEl, { onOpened })` stays),
  keep hero entrance on `onOpened`.

### Task C — Tests & verification (after A+B are merged)
Owns: `src/sections/__tests__/intro.test.js`, `tests/invitation.spec.js`.

- Update vitest mocks/tests for the new sequence: auto-play starts timeline
  on load; `open()`/skip completes and calls `onOpened` once; reduced motion
  skips; scroll lock + focus behavior; bow/ribbon objects exist in scene.
- Update Playwright `openEnvelope` helper: intro auto-opens, so just wait for
  `.intro` to be hidden (skip click still allowed); keep reduced-motion and
  no-JS scenarios green.
- Run `npm run test` (vitest) and `npm run build`; run Playwright if browsers
  are available; capture screenshots at phases (tied bow / untie / open) for
  visual check.

## Definition of done

- `npm run build` passes; `npm run test` passes; Playwright suite passes.
- Manual/visual check: load page → tied bow idle → bow unties (tails up &
  down) → flap opens → card rises → hero page shown. Reduced-motion users
  see the page immediately.
