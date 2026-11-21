# Wedding Invitation - Scroll-Triggered Storytelling Page

A romantic, animated wedding invitation webpage that tells a couple's story through scroll-triggered animations and transitions.

## Features

- **4 Story Sections**: Hero, Journey, Celebration, Forever
- **Smooth Animations**: GSAP + ScrollTrigger for buttery-smooth scroll animations
- **Custom Charts**: Hand-crafted SVG animations (heart drawing, timeline path, interlocking rings)
- **Responsive**: Works beautifully on mobile, tablet, and desktop
- **Accessible**: Semantic HTML, ARIA labels, reduced motion support
- **Performance**: Optimized animations, minimal dependencies

## Tech Stack

- **Build**: Vite 8
- **Animation**: GSAP 3 + ScrollTrigger
- **Language**: Vanilla JavaScript (ES Modules)
- **Styling**: CSS Custom Properties (design tokens)
- **Deployment**: GitHub Pages (static export)

## Project Structure

```
invitation/
├── index.html
├── package.json
├── vite.config.js
├── playwright.config.js
├── vitest.config.js
├── public/
│   ├── favicon.svg
│   └── og-image.jpg
├── src/
│   ├── main.js                 # Entry point
│   ├── style.css               # Main stylesheet (imports all)
│   ├── styles/
│   │   ├── tokens.css          # Design tokens
│   │   ├── base.css            # Reset, typography, layout
│   │   └── sections/           # Section-specific styles
│   ├── charts/
│   │   ├── shared/             # SVG helpers, theming
│   │   ├── heartBeat.js        # Animated heart line drawing
│   │   ├── timelinePath.js     # Curved path with milestones
│   │   └── ringAnimation.js    # Interlocking rings
│   ├── sections/
│   │   ├── hero.js             # Section 1
│   │   ├── journey.js          # Section 2
│   │   ├── celebration.js      # Section 3
│   │   └── forever.js          # Section 4
│   ├── lib/
│   │   ├── scroll.js           # ScrollTrigger setup
│   │   ├── motion.js           # Reduced motion, matchMedia
│   │   └── utils.js            # Helpers
│   └── test/
│       └── setup.js            # Vitest browser API stubs
├── tests/
│   └── invitation.spec.js      # Playwright E2E tests
├── dist/                       # Production build output
└── node_modules/
```

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run unit tests (Vitest)
npm test

# Run E2E tests (Playwright)
npm run test:e2e
```

## Test Commands

- `npm test` - Runs unit tests with Vitest (jsdom environment)
- `npm run test:e2e` - Runs end-to-end tests with Playwright

**Playwright setup**: First install browser binaries:
```bash
npx playwright install chromium
```
Then run `npm run test:e2e` (which builds first, then starts preview server, then runs tests).

**E2E scenarios** (run in single Chromium project with scenario-specific configs):
- Desktop viewport
- Mobile viewport (Pixel 5)
- Reduced motion preference
- JavaScript disabled

## Deployment to GitHub Pages

1. Update `vite.config.js` with your repository name:
   ```js
   const REPO_NAME = 'your-repo-name'
   ```

2. Build the project:
   ```bash
   npm run build
   ```

3. Deploy the `dist/` folder to GitHub Pages:
   - Push to `gh-pages` branch, OR
   - Use GitHub Actions to auto-deploy

## Customization

### Colors & Typography
Edit `src/styles/tokens.css` to customize the design system.

### Story Content
Edit `index.html` to change names, dates, milestones, venue details, etc.

### Milestones (Journey Section)
Add `data-milestones` attribute to the journey chart container:
```html
<div class="journey__chart" data-milestones='[{"label":"First Date","date":"Apr 2022","position":0.15},...]'></div>
```

## Accessibility

### Implemented & Verified
- **Reduced motion**: Respects `prefers-reduced-motion: reduce` — shows final states instantly, disables scroll animations and pinning, renders static SVG charts
- **Semantic HTML**: Proper heading hierarchy (`h1`–`h2`), landmarks (`section`, `header`, `article`), and list semantics
- **ARIA labels**: Chart containers have descriptive `aria-label` attributes; decorative elements use `aria-hidden="true"`
- **Focus styles**: Visible focus outlines via `:focus-visible` on links, buttons, and interactive elements
- **Touch targets**: Minimum 44×44px tap targets on touch devices
- **Keyboard navigation**: Native browser scrolling (Space, Page Up/Down, arrows) works without JavaScript
- **No-JS fallback**: All content remains visible and readable with JavaScript disabled

### Not Formally Audited
- **Color contrast**: Designed with WCAG AA contrast ratios in mind (not formally audited)

### Reduced Motion Behavior (Implemented)

When `prefers-reduced-motion: reduce` is enabled:
1. **All GSAP animations skipped** — entrance timelines don't run; elements appear in final state
2. **ScrollTrigger scrub disabled** — no scroll-scrubbed animations; charts render static
3. **Pinning disabled** — no pinned sections or pin-spacer elements
4. **Static chart rendering** — each chart has a `render*Static()` function that draws the complete SVG without animation
5. **CSS transitions/animations zeroed** — design tokens set durations to `0ms`; global `*` rule forces instant transitions
6. **Smooth scroll disabled** — `scroll-behavior: auto` on `html`
7. **E2E verified (when browser deps installed)** — Playwright test `reduced-motion` confirms:
   - Exactly one SVG per chart container (no duplicate animated + static)
   - Zero pin-spacer elements
   - Zero ScrollTrigger debug markers
   - All content visible and readable

## Performance

- Only animates `transform` and `opacity` where possible
- SVG paths use `stroke-dasharray` for efficient drawing
- `ScrollTrigger.refresh()` called once after font/image loads
- Single bundle (no code splitting configured)
- No lazy loading implemented — all modules loaded upfront
- Minimal dependencies: GSAP + Vite + test tooling only

## License

MIT - Feel free to use for your own wedding!