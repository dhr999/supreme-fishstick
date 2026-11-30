/**
 * Static Fallback Renderer
 * Renders a single high-quality frame to canvas for reduced-motion/no-WebGL
 * Matches the Three.js camera perspective and lighting
 */

import * as THREE from 'three';

/**
 * Render static envelope to 2D canvas
 * @param {HTMLCanvasElement} canvas
 * @param {Object} options
 * @returns {HTMLCanvasElement}
 */
export function renderStaticFallback(canvas, options = {}) {
  const {
    width = canvas.width || canvas.clientWidth || 800,
    height = canvas.height || canvas.clientHeight || 600,
    envelopeColor = '#f5efe7',
    sealColor = '#a3203e',
    paperTexture = true,
    showSeal = true,
    showFlap = true,
  } = options;

  // Set canvas size (account for device pixel ratio)
  const dpr = Math.min((typeof window !== 'undefined' ? window.devicePixelRatio : 1), 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx || typeof ctx.scale !== 'function') {
    // Canvas 2D context not available (e.g., in tests)
    return canvas;
  }
  ctx.scale(dpr, dpr);

  // Clear
  ctx.clearRect(0, 0, width, height);

  // ============================================================
  // Background gradient (matching CSS)
  // ============================================================
  const bgGrad = ctx.createRadialGradient(
    width / 2, height * 0.4, 0,
    width / 2, height * 0.4, Math.max(width, height)
  );
  bgGrad.addColorStop(0, '#fdf8f3');
  bgGrad.addColorStop(0.6, '#f5efe7');
  bgGrad.addColorStop(1, '#ebe5dc');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // ============================================================
  // Perspective projection helpers
  // ============================================================
  const focalLength = width * 1.2; // Approximate 45° FOV
  const cx = width / 2;
  const cy = height * 0.55; // Envelope center Y

  function project(x, y, z) {
    const scale = focalLength / (focalLength + z);
    return {
      x: cx + x * scale,
      y: cy - y * scale, // Y flipped for canvas
      scale,
    };
  }

  // Envelope dimensions in 3D space
  const ew = 2.6;
  const eh = 1.8;
  const ed = 0.18;
  const fh = 1.05;

  // Envelope position in 3D
  const envZ = 0;
  const envY = 0;

  // ============================================================
  // Ground shadow (soft ellipse)
  // ============================================================
  const shadowY = cy + (eh / 2) * (focalLength / (focalLength + envZ - eh/2));
  ctx.save();
  ctx.translate(cx, shadowY + 15);
  ctx.scale(1, 0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, ew * 0.6 * 100, ew * 0.3 * 100, 0, 0, Math.PI * 2);
  const shadowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, ew * 0.6 * 100);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.15)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.fill();
  ctx.restore();

  // ============================================================
  // Back panel (furthest)
  // ============================================================
  drawPanel(ctx, project, {
    x: 0, y: envY, z: envZ + ed/2,
    w: ew, h: eh,
    color: envelopeColor,
    shading: -0.05, // Slightly darker (facing away)
  });

  // ============================================================
  // Pocket panel (front)
  // ============================================================
  drawPanel(ctx, project, {
    x: 0, y: envY, z: envZ + ed/2 + 0.02,
    w: ew * 0.94, h: eh * 0.94,
    color: envelopeColor,
    shading: 0.02, // Slightly lighter (catching light)
  });

  // ============================================================
  // Flap (if shown)
  // ============================================================
  if (showFlap) {
    // Flap hinge at top of envelope
    const hingeY = envY + eh / 2;
    const hingeZ = envZ + ed/2 + 0.022;
    
    // Flap is closed (rotation.x = 0)
    // Draw as trapezoid/triangle
    drawFlap(ctx, project, {
      hingeX: 0,
      hingeY,
      hingeZ,
      width: ew * 0.96,
      height: fh,
      color: envelopeColor,
      curveRadius: 0.15,
    });
  }

  // ============================================================
  // Seams (fold lines)
  // ============================================================
  drawSeams(ctx, project, {
    centerX: 0,
    centerY: envY,
    centerZ: envZ + ed/2 + 0.025,
    width: ew,
    height: eh,
  });

  // ============================================================
  // Wax seal
  // ============================================================
  if (showSeal) {
    const sealY = envY + eh / 2 - fh / 2;
    const sealZ = envZ + ed/2 + 0.024;
    drawSeal(ctx, project, {
      x: 0, y: sealY, z: sealZ,
      radius: 0.17,
      color: sealColor,
    });
  }

  // ============================================================
  // Subtle vignette
  // ============================================================
  const vignette = ctx.createRadialGradient(
    cx, cy, 0,
    cx, cy, Math.max(width, height) * 0.7
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  return canvas;
}

/**
 * Draw a rectangular panel with perspective
 */
function drawPanel(ctx, project, { x, y, z, w, h, color, shading = 0 }) {
  const hw = w / 2;
  const hh = h / 2;

  // Four corners
  const corners = [
    project(x - hw, y + hh, z),
    project(x + hw, y + hh, z),
    project(x + hw, y - hh, z),
    project(x - hw, y - hh, z),
  ];

  // Apply shading
  const shadedColor = shadeColor(color, shading);

  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 4; i++) {
    ctx.lineTo(corners[i].x, corners[i].y);
  }
  ctx.closePath();

  // Gradient for paper texture feel
  const grad = ctx.createLinearGradient(
    corners[0].x, corners[0].y,
    corners[2].x, corners[2].y
  );
  grad.addColorStop(0, shadeColor(shadedColor, -0.03));
  grad.addColorStop(0.5, shadedColor);
  grad.addColorStop(1, shadeColor(shadedColor, 0.03));
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle edge highlight
  ctx.strokeStyle = shadeColor(shadedColor, -0.08);
  ctx.lineWidth = 0.5;
  ctx.stroke();
}

/**
 * Draw envelope flap (triangle with curved tip)
 */
function drawFlap(ctx, project, { hingeX, hingeY, hingeZ, width, height, color, curveRadius }) {
  const hw = width / 2;
  const r = Math.min(curveRadius, hw * 0.8);

  // Flap points (in local space, hinge at origin)
  const points = [
    { x: -hw, y: 0 },           // Bottom left
    { x: hw, y: 0 },            // Bottom right (hinge)
    { x: hw, y: -height + r },  // Right side up
    { x: hw - r, y: -height },  // Curved tip right
    { x: -hw + r, y: -height }, // Curved tip left
    { x: -hw, y: -height + r }, // Left side up
  ];

  // Project all points
  const projected = points.map(p => 
    project(hingeX + p.x, hingeY + p.y, hingeZ)
  );

  ctx.beginPath();
  ctx.moveTo(projected[0].x, projected[0].y);
  ctx.lineTo(projected[1].x, projected[1].y);
  ctx.lineTo(projected[2].x, projected[2].y);
  ctx.quadraticCurveTo(
    project(hingeX + hw, hingeY - height, hingeZ).x,
    project(hingeX + hw, hingeY - height, hingeZ).y,
    projected[3].x, projected[3].y
  );
  ctx.lineTo(projected[4].x, projected[4].y);
  ctx.quadraticCurveTo(
    project(hingeX - hw, hingeY - height, hingeZ).x,
    project(hingeX - hw, hingeY - height, hingeZ).y,
    projected[5].x, projected[5].y
  );
  ctx.closePath();

  // Fill with gradient
  const grad = ctx.createLinearGradient(
    projected[0].x, projected[0].y,
    projected[3].x, projected[3].y
  );
  grad.addColorStop(0, shadeColor(color, 0.02));
  grad.addColorStop(1, shadeColor(color, -0.05));
  ctx.fillStyle = grad;
  ctx.fill();

  // Fold shadow at hinge
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(projected[0].x, projected[0].y);
  ctx.lineTo(projected[1].x, projected[1].y);
  ctx.stroke();
}

/**
 * Draw seam lines
 */
function drawSeams(ctx, project, { centerX, centerY, centerZ, width, height }) {
  const hw = width / 2;
  const hh = height / 2;

  // Left seam
  const p1 = project(centerX - hw, centerY + hh, centerZ);
  const p2 = project(centerX, centerY, centerZ);
  
  // Right seam
  const p3 = project(centerX + hw, centerY + hh, centerZ);
  
  // Bottom seam
  const p4 = project(centerX - hw * 0.9, centerY - hh/2, centerZ);
  const p5 = project(centerX + hw * 0.9, centerY - hh/2, centerZ);

  ctx.strokeStyle = 'rgba(62, 46, 38, 0.3)';
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.moveTo(p3.x, p3.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(p4.x, p4.y);
  ctx.lineTo(p5.x, p5.y);
  ctx.stroke();
}

/**
 * Draw wax seal
 */
function drawSeal(ctx, project, { x, y, z, radius, color }) {
  const proj = project(x, y, z);
  const r = radius * proj.scale * 100; // Scale to pixels

  // Seal body with gradient (clearcoat effect)
  const grad = ctx.createRadialGradient(
    proj.x, proj.y, 0,
    proj.x, proj.y, r
  );
  grad.addColorStop(0, shadeColor(color, 0.3));  // Highlight
  grad.addColorStop(0.3, color);
  grad.addColorStop(0.7, shadeColor(color, -0.2));
  grad.addColorStop(1, shadeColor(color, -0.4)); // Shadow edge

  ctx.beginPath();
  ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Embossed "E&J" text
  ctx.fillStyle = shadeColor(color, 0.5);
  ctx.font = `bold ${r * 0.9}px "Great Vibes", "Dancing Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E&J', proj.x, proj.y + r * 0.05);

  // Outer ring
  ctx.strokeStyle = shadeColor(color, -0.1);
  ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, r * 1.02, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * Shade a hex color
 */
function shadeColor(color, percent) {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent * 100);
  const R = Math.max(0, Math.min(255, (num >> 16) + amt));
  const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00FF) + amt));
  const B = Math.max(0, Math.min(255, (num & 0x0000FF) + amt));
  return `#${(0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1)}`;
}

/**
 * Create a static fallback image data URL (for CSS background)
 * @param {Object} options
 * @returns {string} Data URL
 */
export function createStaticFallbackDataURL(options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = options.width || 800;
  canvas.height = options.height || 600;
  renderStaticFallback(canvas, options);
  return canvas.toDataURL('image/png', 0.9);
}