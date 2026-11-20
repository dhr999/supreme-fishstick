# Wedding Invitation - Scroll-Triggered Storytelling Page

A romantic, animated wedding invitation webpage that tells a couple's story through scroll-triggered animations and transitions.

## Features

- **4 Story Sections**: Hero, Journey, Celebration, Forever
- **Smooth Animations**: GSAP + ScrollTrigger for buttery-smooth scroll animations
- **Custom Charts**: Hand-crafted SVG animations (heart drawing, timeline path, interlocking rings)
- **Responsive**: Works beautifully on mobile, tablet, and desktop
- **Accessible**: Semantic HTML, ARIA labels, reduced motion support, keyboard navigation
- **Performance**: Optimized animations, lazy loading, minimal dependencies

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
├── public/
│   ├── favicon.svg
│   ├── og-image.jpg
│   └── fonts/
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
│   └── lib/
│       ├── scroll.js           # ScrollTrigger setup
│       ├── motion.js           # Reduced motion, matchMedia
│       └── utils.js            # Helpers
└── dist/                       # Production build output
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
```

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

- Respects `prefers-reduced-motion` - shows final states instantly
- Semantic HTML5 elements with proper ARIA labels
- Focus visible states for keyboard navigation
- Color contrast meets WCAG AA standards
- Screen reader friendly content structure

## Performance

- Only animates `transform` and `opacity` where possible
- SVG paths use `stroke-dasharray` for efficient drawing
- `ScrollTrigger.refresh()` called after font/image loads
- Code-split by Vite for optimal loading

## License

MIT - Feel free to use for your own wedding!
