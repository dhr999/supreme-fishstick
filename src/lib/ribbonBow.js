/* ==========================================================================
   Ribbon Bow - White Satin Ribbon Bow as Inline SVG
   Premium white satin bow with sculpted loops, compact knot, flowing tails.
   Crosses envelope horizontally and vertically through center (500, 350).
   Exports: createRibbonBow() -> { element, parts, dispose }
   No Three.js, no GSAP dependencies.
   ========================================================================== */

/**
 * Creates the SVG ribbon bow element with all animatable parts.
 * @returns {{ element: SVGSVGElement, parts: Object, dispose: Function }}
 */
export function createRibbonBow() {
  const svgNS = 'http://www.w3.org/2000/svg';

  // Create main SVG element
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 700');
  svg.setAttribute('class', 'intro__ribbon');
  svg.setAttribute('width', '1000');
  svg.setAttribute('height', '700');
  svg.style.position = 'absolute';
  svg.style.top = '0';
  svg.style.left = '0';
  svg.style.pointerEvents = 'none';
  svg.style.overflow = 'visible';

  // Define gradients for white satin look
  const defs = document.createElementNS(svgNS, 'defs');

  // Main ribbon gradient - white satin with pearl highlights
  const ribbonGrad = document.createElementNS(svgNS, 'linearGradient');
  ribbonGrad.setAttribute('id', 'ribbonGrad');
  ribbonGrad.setAttribute('x1', '0%');
  ribbonGrad.setAttribute('y1', '0%');
  ribbonGrad.setAttribute('x2', '100%');
  ribbonGrad.setAttribute('y2', '100%');
  ribbonGrad.innerHTML = `
    <stop offset="0%" stop-color="#ffffff"/>
    <stop offset="20%" stop-color="#f8f8ff"/>
    <stop offset="40%" stop-color="#e8e8f0"/>
    <stop offset="50%" stop-color="#f0f0f8"/>
    <stop offset="60%" stop-color="#e8e8f0"/>
    <stop offset="80%" stop-color="#f8f8ff"/>
    <stop offset="100%" stop-color="#ffffff"/>
  `;
  defs.appendChild(ribbonGrad);

  // Highlight gradient for loop tops
  const highlightGrad = document.createElementNS(svgNS, 'linearGradient');
  highlightGrad.setAttribute('id', 'highlightGrad');
  highlightGrad.setAttribute('x1', '0%');
  highlightGrad.setAttribute('y1', '0%');
  highlightGrad.setAttribute('x2', '0%');
  highlightGrad.setAttribute('y2', '100%');
  highlightGrad.innerHTML = `
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
    <stop offset="30%" stop-color="#f0f0f8" stop-opacity="0.7"/>
    <stop offset="60%" stop-color="#e0e0f0" stop-opacity="0.5"/>
    <stop offset="100%" stop-color="#d0d0e8" stop-opacity="0.3"/>
  `;
  defs.appendChild(highlightGrad);

  // Shadow gradient for depth
  const shadowGrad = document.createElementNS(svgNS, 'linearGradient');
  shadowGrad.setAttribute('id', 'shadowGrad');
  shadowGrad.setAttribute('x1', '0%');
  shadowGrad.setAttribute('y1', '0%');
  shadowGrad.setAttribute('x2', '0%');
  shadowGrad.setAttribute('y2', '100%');
  shadowGrad.innerHTML = `
    <stop offset="0%" stop-color="#c8c8d8" stop-opacity="0.25"/>
    <stop offset="50%" stop-color="#b0b0c8" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="#9898b0" stop-opacity="0.45"/>
  `;
  defs.appendChild(shadowGrad);

  // Knot gradient - more dimensional
  const knotGrad = document.createElementNS(svgNS, 'radialGradient');
  knotGrad.setAttribute('id', 'knotGrad');
  knotGrad.setAttribute('cx', '50%');
  knotGrad.setAttribute('cy', '35%');
  knotGrad.setAttribute('r', '60%');
  knotGrad.innerHTML = `
    <stop offset="0%" stop-color="#ffffff"/>
    <stop offset="30%" stop-color="#f0f0f8"/>
    <stop offset="60%" stop-color="#e0e0f0"/>
    <stop offset="100%" stop-color="#c8c8d8"/>
  `;
  defs.appendChild(knotGrad);

  // Tail gradient - fading
  const tailGrad = document.createElementNS(svgNS, 'linearGradient');
  tailGrad.setAttribute('id', 'tailGrad');
  tailGrad.setAttribute('x1', '0%');
  tailGrad.setAttribute('y1', '0%');
  tailGrad.setAttribute('x2', '0%');
  tailGrad.setAttribute('y2', '100%');
  tailGrad.innerHTML = `
    <stop offset="0%" stop-color="#f0f0f8"/>
    <stop offset="40%" stop-color="#e8e8f0"/>
    <stop offset="70%" stop-color="#d8d8e8"/>
    <stop offset="100%" stop-color="#c8c8d8"/>
  `;
  defs.appendChild(tailGrad);

  // Subtle drop shadow filter
  const filter = document.createElementNS(svgNS, 'filter');
  filter.setAttribute('id', 'ribbonShadow');
  filter.setAttribute('x', '-20%');
  filter.setAttribute('y', '-20%');
  filter.setAttribute('width', '140%');
  filter.setAttribute('height', '140%');
  filter.innerHTML = `
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.5" result="blur"/>
    <feOffset dx="1" dy="2" result="offsetBlur"/>
    <feComponentTransfer>
      <feFuncA type="linear" slope="0.25"/>
    </feComponentTransfer>
    <feMerge>
      <feMergeNode in="offsetBlur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  `;
  defs.appendChild(filter);

  // Soft shadow for loops (deeper)
  const loopShadowFilter = document.createElementNS(svgNS, 'filter');
  loopShadowFilter.setAttribute('id', 'loopShadow');
  loopShadowFilter.setAttribute('x', '-30%');
  loopShadowFilter.setAttribute('y', '-30%');
  loopShadowFilter.setAttribute('width', '160%');
  loopShadowFilter.setAttribute('height', '160%');
  loopShadowFilter.innerHTML = `
    <feGaussianBlur in="SourceAlpha" stdDeviation="4" result="blur"/>
    <feOffset dx="2" dy="4" result="offsetBlur"/>
    <feComponentTransfer>
      <feFuncA type="linear" slope="0.3"/>
    </feComponentTransfer>
    <feMerge>
      <feMergeNode in="offsetBlur"/>
      <feMergeNode in="SourceGraphic"/>
    </feMerge>
  `;
  defs.appendChild(loopShadowFilter);

  svg.appendChild(defs);

  // Center point where ribbon crosses
  const CX = 500;
  const CY = 350;

  // Ribbon dimensions
  const RIBBON_WIDTH = 56; // Width of the ribbon band
  const LOOP_WIDTH = 180;  // Width of each loop
  const LOOP_HEIGHT = 140; // Height of loops from center
  const KNOT_RADIUS = 48;  // Knot size
  const TAIL_LENGTH = 280; // Tail length from knot
  const TAIL_WIDTH = 52;   // Tail width at knot

  // Helper to create a path element with standard attributes
  function createPath(d, fill, filterId = 'ribbonShadow', transformOrigin = 'center center') {
    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', fill);
    path.setAttribute('filter', `url(#${filterId})`);
    path.style.transformOrigin = transformOrigin;
    path.style.transformBox = 'fill-box';
    return path;
  }

  // Helper to create a group with transform origin
  function createGroup(transformOrigin = 'center center') {
    const g = document.createElementNS(svgNS, 'g');
    g.style.transformOrigin = transformOrigin;
    g.style.transformBox = 'fill-box';
    return g;
  }

  /* ============================================================
     HORIZONTAL BAND - crosses full width through center
     ============================================================ */
  const horizontalBand = createPath(
    `M ${CX - 500} ${CY}
     Q ${CX - 400} ${CY - 8} ${CX - 200} ${CY - 4}
     Q ${CX - 100} ${CY} ${CX} ${CY + 2}
     Q ${CX + 100} ${CY + 4} ${CX + 200} ${CY + 2}
     Q ${CX + 300} ${CY} ${CX + 400} ${CY - 4}
     Q ${CX + 500} ${CY - 8} ${CX + 500} ${CY}
     L ${CX + 500} ${CY + RIBBON_WIDTH}
     Q ${CX + 400} ${CY + RIBBON_WIDTH + 8} ${CX + 200} ${CY + RIBBON_WIDTH + 4}
     Q ${CX + 100} ${CY + RIBBON_WIDTH} ${CX} ${CY + RIBBON_WIDTH - 2}
     Q ${CX - 100} ${CY + RIBBON_WIDTH - 4} ${CX - 200} ${CY + RIBBON_WIDTH - 2}
     Q ${CX - 300} ${CY + RIBBON_WIDTH} ${CX - 400} ${CY + RIBBON_WIDTH + 4}
     Q ${CX - 500} ${CY + RIBBON_WIDTH + 8} ${CX - 500} ${CY + RIBBON_WIDTH}
     Z`,
    'url(#ribbonGrad)'
  );
  svg.appendChild(horizontalBand);

  /* ============================================================
     VERTICAL BAND - crosses full height through center
     ============================================================ */
  const verticalBand = createPath(
    `M ${CX} ${CY - 350}
     Q ${CX + 6} ${CY - 250} ${CX + 4} ${CY - 150}
     Q ${CX + 2} ${CY - 80} ${CX} ${CY - 40}
     Q ${CX - 2} ${CY} ${CX} ${CY + 40}
     Q ${CX - 4} ${CY + 80} ${CX - 2} ${CY + 150}
     Q ${CX - 6} ${CY + 250} ${CX - 4} ${CY + 350}
     L ${CX + RIBBON_WIDTH} ${CY + 350}
     Q ${CX + RIBBON_WIDTH - 6} ${CY + 250} ${CX + RIBBON_WIDTH - 4} ${CY + 150}
     Q ${CX + RIBBON_WIDTH - 2} ${CY + 80} ${CX + RIBBON_WIDTH} ${CY + 40}
     Q ${CX + RIBBON_WIDTH + 2} ${CY} ${CX + RIBBON_WIDTH} ${CY - 40}
     Q ${CX + RIBBON_WIDTH + 4} ${CY - 80} ${CX + RIBBON_WIDTH + 2} ${CY - 150}
     Q ${CX + RIBBON_WIDTH + 6} ${CY - 250} ${CX + RIBBON_WIDTH + 4} ${CY - 350}
     Z`,
    'url(#ribbonGrad)'
  );
  svg.appendChild(verticalBand);

  /* ============================================================
     LEFT LOOP - broad sculpted loop arching up-left
     ============================================================ */
  const leftLoopGroup = createGroup(`${CX - KNOT_RADIUS * 1.2}px ${CY - LOOP_HEIGHT * 0.3}px`);
  // Main loop shape
  const leftLoop = createPath(
    `M ${CX - KNOT_RADIUS * 0.9} ${CY + 8}
     Q ${CX - LOOP_WIDTH * 0.4} ${CY - LOOP_HEIGHT * 0.2} ${CX - LOOP_WIDTH * 0.7} ${CY - LOOP_HEIGHT * 0.5}
     Q ${CX - LOOP_WIDTH} ${CY - LOOP_HEIGHT * 0.7} ${CX - LOOP_WIDTH * 0.9} ${CY - LOOP_HEIGHT}
     Q ${CX - LOOP_WIDTH * 0.6} ${CY - LOOP_HEIGHT * 1.1} ${CX - LOOP_WIDTH * 0.2} ${CY - LOOP_HEIGHT * 0.8}
     Q ${CX - KNOT_RADIUS * 0.5} ${CY - LOOP_HEIGHT * 0.4} ${CX - KNOT_RADIUS * 0.3} ${CY + 2}
     Q ${CX - KNOT_RADIUS * 0.6} ${CY - LOOP_HEIGHT * 0.1} ${CX - KNOT_RADIUS * 0.9} ${CY + 8}
     Z`,
    'url(#ribbonGrad)',
    'loopShadow'
  );
  // Highlight on top of loop
  const leftLoopHighlight = createPath(
    `M ${CX - KNOT_RADIUS * 0.9} ${CY + 4}
     Q ${CX - LOOP_WIDTH * 0.4} ${CY - LOOP_HEIGHT * 0.25} ${CX - LOOP_WIDTH * 0.7} ${CY - LOOP_HEIGHT * 0.55}
     Q ${CX - LOOP_WIDTH} ${CY - LOOP_HEIGHT * 0.75} ${CX - LOOP_WIDTH * 0.9} ${CY - LOOP_HEIGHT}
     Q ${CX - LOOP_WIDTH * 0.75} ${CY - LOOP_HEIGHT * 0.95} ${CX - LOOP_WIDTH * 0.4} ${CY - LOOP_HEIGHT * 0.65}
     Q ${CX - KNOT_RADIUS * 0.5} ${CY - LOOP_HEIGHT * 0.4} ${CX - KNOT_RADIUS * 0.3} ${CY}
     Z`,
    'url(#highlightGrad)',
    'none'
  );
  leftLoopGroup.appendChild(leftLoop);
  leftLoopGroup.appendChild(leftLoopHighlight);
  svg.appendChild(leftLoopGroup);

  /* ============================================================
     RIGHT LOOP - broad sculpted loop arching up-right
     ============================================================ */
  const rightLoopGroup = createGroup(`${CX + KNOT_RADIUS * 1.2}px ${CY - LOOP_HEIGHT * 0.3}px`);
  const rightLoop = createPath(
    `M ${CX + KNOT_RADIUS * 0.9} ${CY + 8}
     Q ${CX + LOOP_WIDTH * 0.4} ${CY - LOOP_HEIGHT * 0.2} ${CX + LOOP_WIDTH * 0.7} ${CY - LOOP_HEIGHT * 0.5}
     Q ${CX + LOOP_WIDTH} ${CY - LOOP_HEIGHT * 0.7} ${CX + LOOP_WIDTH * 0.9} ${CY - LOOP_HEIGHT}
     Q ${CX + LOOP_WIDTH * 0.6} ${CY - LOOP_HEIGHT * 1.1} ${CX + LOOP_WIDTH * 0.2} ${CY - LOOP_HEIGHT * 0.8}
     Q ${CX + KNOT_RADIUS * 0.5} ${CY - LOOP_HEIGHT * 0.4} ${CX + KNOT_RADIUS * 0.3} ${CY + 2}
     Q ${CX + KNOT_RADIUS * 0.6} ${CY - LOOP_HEIGHT * 0.1} ${CX + KNOT_RADIUS * 0.9} ${CY + 8}
     Z`,
    'url(#ribbonGrad)',
    'loopShadow'
  );
  const rightLoopHighlight = createPath(
    `M ${CX + KNOT_RADIUS * 0.9} ${CY + 4}
     Q ${CX + LOOP_WIDTH * 0.4} ${CY - LOOP_HEIGHT * 0.25} ${CX + LOOP_WIDTH * 0.7} ${CY - LOOP_HEIGHT * 0.55}
     Q ${CX + LOOP_WIDTH} ${CY - LOOP_HEIGHT * 0.75} ${CX + LOOP_WIDTH * 0.9} ${CY - LOOP_HEIGHT}
     Q ${CX + LOOP_WIDTH * 0.75} ${CY - LOOP_HEIGHT * 0.95} ${CX + LOOP_WIDTH * 0.4} ${CY - LOOP_HEIGHT * 0.65}
     Q ${CX + KNOT_RADIUS * 0.5} ${CY - LOOP_HEIGHT * 0.4} ${CX + KNOT_RADIUS * 0.3} ${CY}
     Z`,
    'url(#highlightGrad)',
    'none'
  );
  rightLoopGroup.appendChild(rightLoop);
  rightLoopGroup.appendChild(rightLoopHighlight);
  svg.appendChild(rightLoopGroup);

  /* ============================================================
     KNOT - compact dimensional center
     ============================================================ */
  const knotGroup = createGroup(`${CX}px ${CY}px`);
  // Main knot shape - bunched ribbon
  const knot = createPath(
    `M ${CX - KNOT_RADIUS * 0.85} ${CY - KNOT_RADIUS * 0.3}
     Q ${CX - KNOT_RADIUS * 0.5} ${CY - KNOT_RADIUS * 0.8} ${CX} ${CY - KNOT_RADIUS * 0.9}
     Q ${CX + KNOT_RADIUS * 0.5} ${CY - KNOT_RADIUS * 0.8} ${CX + KNOT_RADIUS * 0.85} ${CY - KNOT_RADIUS * 0.3}
     Q ${CX + KNOT_RADIUS * 0.9} ${CY + KNOT_RADIUS * 0.1} ${CX + KNOT_RADIUS * 0.6} ${CY + KNOT_RADIUS * 0.5}
     Q ${CX} ${CY + KNOT_RADIUS * 0.7} ${CX - KNOT_RADIUS * 0.6} ${CY + KNOT_RADIUS * 0.5}
     Q ${CX - KNOT_RADIUS * 0.9} ${CY + KNOT_RADIUS * 0.1} ${CX - KNOT_RADIUS * 0.85} ${CY - KNOT_RADIUS * 0.3}
     Z`,
    'url(#knotGrad)',
    'loopShadow'
  );
  // Knot highlight
  const knotHighlight = createPath(
    `M ${CX - KNOT_RADIUS * 0.5} ${CY - KNOT_RADIUS * 0.2}
     Q ${CX - KNOT_RADIUS * 0.2} ${CY - KNOT_RADIUS * 0.6} ${CX} ${CY - KNOT_RADIUS * 0.65}
     Q ${CX + KNOT_RADIUS * 0.2} ${CY - KNOT_RADIUS * 0.6} ${CX + KNOT_RADIUS * 0.5} ${CY - KNOT_RADIUS * 0.2}
     Q ${CX + KNOT_RADIUS * 0.4} ${CY - KNOT_RADIUS * 0.1} ${CX} ${CY - KNOT_RADIUS * 0.3}
     Q ${CX - KNOT_RADIUS * 0.4} ${CY - KNOT_RADIUS * 0.1} ${CX - KNOT_RADIUS * 0.5} ${CY - KNOT_RADIUS * 0.2}
     Z`,
    'url(#highlightGrad)',
    'none'
  );
  knotGroup.appendChild(knot);
  knotGroup.appendChild(knotHighlight);
  svg.appendChild(knotGroup);

  /* ============================================================
     LEFT TAIL - flowing down from left side of knot
     ============================================================ */
  const leftTailGroup = createGroup(`${CX - KNOT_RADIUS * 1.1}px ${CY + KNOT_RADIUS * 0.4}px`);
  const leftTail = createPath(
    `M ${CX - KNOT_RADIUS * 1.1} ${CY + KNOT_RADIUS * 0.4}
     Q ${CX - KNOT_RADIUS * 1.5} ${CY + TAIL_LENGTH * 0.15} ${CX - KNOT_RADIUS * 1.8} ${CY + TAIL_LENGTH * 0.35}
     Q ${CX - KNOT_RADIUS * 2.0} ${CY + TAIL_LENGTH * 0.55} ${CX - KNOT_RADIUS * 1.7} ${CY + TAIL_LENGTH * 0.75}
     Q ${CX - KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH * 0.9} ${CX - KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH}
     L ${CX - KNOT_RADIUS * 0.3} ${CY + TAIL_LENGTH}
     Q ${CX - KNOT_RADIUS * 0.6} ${CY + TAIL_LENGTH * 0.9} ${CX - KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.75}
     Q ${CX - KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH * 0.55} ${CX - KNOT_RADIUS * 1.1} ${CY + TAIL_LENGTH * 0.35}
     Q ${CX - KNOT_RADIUS * 0.9} ${CY + TAIL_LENGTH * 0.15} ${CX - KNOT_RADIUS * 1.1} ${CY + KNOT_RADIUS * 0.4}
     Z`,
    'url(#tailGrad)',
    'ribbonShadow'
  );
  // Tail highlight (center line)
  const leftTailHighlight = createPath(
    `M ${CX - KNOT_RADIUS * 0.8} ${CY + KNOT_RADIUS * 0.5}
     Q ${CX - KNOT_RADIUS * 1.1} ${CY + TAIL_LENGTH * 0.2} ${CX - KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH * 0.4}
     Q ${CX - KNOT_RADIUS * 1.2} ${CY + TAIL_LENGTH * 0.6} ${CX - KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.8}
     Q ${CX - KNOT_RADIUS * 0.8} ${CY + TAIL_LENGTH * 0.95} ${CX - KNOT_RADIUS * 0.7} ${CY + TAIL_LENGTH * 0.98}
     L ${CX - KNOT_RADIUS * 0.6} ${CY + TAIL_LENGTH * 0.98}
     Q ${CX - KNOT_RADIUS * 0.8} ${CY + TAIL_LENGTH * 0.9} ${CX - KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.7}
     Q ${CX - KNOT_RADIUS * 1.1} ${CY + TAIL_LENGTH * 0.5} ${CX - KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.3}
     Q ${CX - KNOT_RADIUS * 0.9} ${CY + TAIL_LENGTH * 0.15} ${CX - KNOT_RADIUS * 0.8} ${CY + KNOT_RADIUS * 0.5}
     Z`,
    'url(#highlightGrad)',
    'none'
  );
  // Tail end cut (angled)
  const leftTailEnd = createPath(
    `M ${CX - KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH}
     L ${CX - KNOT_RADIUS * 0.3} ${CY + TAIL_LENGTH}
     L ${CX - KNOT_RADIUS * 0.6} ${CY + TAIL_LENGTH + 12}
     L ${CX - KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH + 12}
     Z`,
    'url(#tailGrad)',
    'ribbonShadow'
  );
  leftTailGroup.appendChild(leftTail);
  leftTailGroup.appendChild(leftTailHighlight);
  leftTailGroup.appendChild(leftTailEnd);
  svg.appendChild(leftTailGroup);

  /* ============================================================
     RIGHT TAIL - flowing down from right side of knot
     ============================================================ */
  const rightTailGroup = createGroup(`${CX + KNOT_RADIUS * 1.1}px ${CY + KNOT_RADIUS * 0.4}px`);
  const rightTail = createPath(
    `M ${CX + KNOT_RADIUS * 1.1} ${CY + KNOT_RADIUS * 0.4}
     Q ${CX + KNOT_RADIUS * 1.5} ${CY + TAIL_LENGTH * 0.15} ${CX + KNOT_RADIUS * 1.8} ${CY + TAIL_LENGTH * 0.35}
     Q ${CX + KNOT_RADIUS * 2.0} ${CY + TAIL_LENGTH * 0.55} ${CX + KNOT_RADIUS * 1.7} ${CY + TAIL_LENGTH * 0.75}
     Q ${CX + KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH * 0.9} ${CX + KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH}
     L ${CX + KNOT_RADIUS * 0.3} ${CY + TAIL_LENGTH}
     Q ${CX + KNOT_RADIUS * 0.6} ${CY + TAIL_LENGTH * 0.9} ${CX + KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.75}
     Q ${CX + KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH * 0.55} ${CX + KNOT_RADIUS * 1.1} ${CY + TAIL_LENGTH * 0.35}
     Q ${CX + KNOT_RADIUS * 0.9} ${CY + TAIL_LENGTH * 0.15} ${CX + KNOT_RADIUS * 1.1} ${CY + KNOT_RADIUS * 0.4}
     Z`,
    'url(#tailGrad)',
    'ribbonShadow'
  );
  const rightTailHighlight = createPath(
    `M ${CX + KNOT_RADIUS * 0.8} ${CY + KNOT_RADIUS * 0.5}
     Q ${CX + KNOT_RADIUS * 1.1} ${CY + TAIL_LENGTH * 0.2} ${CX + KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH * 0.4}
     Q ${CX + KNOT_RADIUS * 1.2} ${CY + TAIL_LENGTH * 0.6} ${CX + KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.8}
     Q ${CX + KNOT_RADIUS * 0.8} ${CY + TAIL_LENGTH * 0.95} ${CX + KNOT_RADIUS * 0.7} ${CY + TAIL_LENGTH * 0.98}
     L ${CX + KNOT_RADIUS * 0.6} ${CY + TAIL_LENGTH * 0.98}
     Q ${CX + KNOT_RADIUS * 0.8} ${CY + TAIL_LENGTH * 0.9} ${CX + KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.7}
     Q ${CX + KNOT_RADIUS * 1.1} ${CY + TAIL_LENGTH * 0.5} ${CX + KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH * 0.3}
     Q ${CX + KNOT_RADIUS * 0.9} ${CY + TAIL_LENGTH * 0.15} ${CX + KNOT_RADIUS * 0.8} ${CY + KNOT_RADIUS * 0.5}
     Z`,
    'url(#highlightGrad)',
    'none'
  );
  const rightTailEnd = createPath(
    `M ${CX + KNOT_RADIUS * 1.0} ${CY + TAIL_LENGTH}
     L ${CX + KNOT_RADIUS * 0.3} ${CY + TAIL_LENGTH}
     L ${CX + KNOT_RADIUS * 0.6} ${CY + TAIL_LENGTH + 12}
     L ${CX + KNOT_RADIUS * 1.3} ${CY + TAIL_LENGTH + 12}
     Z`,
    'url(#tailGrad)',
    'ribbonShadow'
  );
  rightTailGroup.appendChild(rightTail);
  rightTailGroup.appendChild(rightTailHighlight);
  rightTailGroup.appendChild(rightTailEnd);
  svg.appendChild(rightTailGroup);

  /* ============================================================
     Parts object for GSAP animation - each is a transformable element
     ============================================================ */
  const parts = {
    leftLoop: leftLoopGroup,
    rightLoop: rightLoopGroup,
    knot: knotGroup,
    leftTail: leftTailGroup,
    rightTail: rightTailGroup,
    horizontalBand,
    verticalBand,
  };

  /* ============================================================
     Dispose function
     ============================================================ */
  function dispose() {
    if (svg.parentNode) {
      svg.parentNode.removeChild(svg);
    }
    // Null out references
    parts.leftLoop = null;
    parts.rightLoop = null;
    parts.knot = null;
    parts.leftTail = null;
    parts.rightTail = null;
    parts.horizontalBand = null;
    parts.verticalBand = null;
  }

  return { element: svg, parts, dispose };
}