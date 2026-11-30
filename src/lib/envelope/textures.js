/* ==========================================================================
   Procedural textures for the 3D envelope
   Everything is generated at runtime on a canvas: no image/font downloads,
   no extra network payload. Colour maps are sRGB; data maps stay linear.
   ========================================================================== */

import * as THREE from 'three';

const PAPER_BASE = '#f3eadc';
const PAPER_WARM = '#e9dccb';
const PAPER_FIBRE = 'rgba(126, 104, 78, 0.055)';
const CARD_CREAM = '#fbf6ed';
const GOLD = '#b08a4a';
const INK = '#6e1d30';
const WAX = '#9d2238';

/* -----------------------------------------------------------------------
   Small utilities
   ----------------------------------------------------------------------- */
function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function seededRandom(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function finishTexture(canvas, options = {}) {
  const {
    srgb = true,
    repeat = null,
    wrap = THREE.RepeatWrapping,
    anisotropy = 1,
  } = options;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.wrapS = wrap;
  texture.wrapT = wrap;
  texture.anisotropy = anisotropy;
  texture.flipY = true;
  if (repeat) texture.repeat.set(repeat[0], repeat[1]);
  texture.needsUpdate = true;
  return texture;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawSpacedText(ctx, text, centerX, y, spacing = 0) {
  const chars = Array.from(text);
  const widths = chars.map((char) => ctx.measureText(char).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (chars.length - 1);
  let x = centerX - total / 2;
  ctx.textAlign = 'left';
  chars.forEach((char, index) => {
    ctx.fillText(char, x, y);
    x += widths[index] + spacing;
  });
}

/* -----------------------------------------------------------------------
   Paper: colour mottling, fibre bump and roughness variation
   ----------------------------------------------------------------------- */
export function createPaperTextures(anisotropy = 1) {
  const size = 512;
  const rand = seededRandom(20241012);

  /* --- Colour ------------------------------------------------------- */
  const colourCanvas = makeCanvas(size, size);
  const colour = colourCanvas.getContext('2d');
  colour.fillStyle = PAPER_BASE;
  colour.fillRect(0, 0, size, size);

  // Large, very soft warm/cool blotches (pulp variation)
  for (let i = 0; i < 34; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 150;
    const gradient = colour.createRadialGradient(x, y, 0, x, y, r);
    const warm = rand() > 0.45;
    gradient.addColorStop(0, warm ? 'rgba(214, 188, 154, 0.055)' : 'rgba(255, 251, 243, 0.07)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    colour.fillStyle = gradient;
    colour.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Long, faint paper fibres
  colour.strokeStyle = PAPER_FIBRE;
  colour.lineWidth = 0.7;
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const length = 4 + rand() * 26;
    const angle = rand() * Math.PI;
    colour.beginPath();
    colour.moveTo(x, y);
    colour.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    colour.stroke();
  }

  // Fine tooth
  for (let i = 0; i < 9000; i++) {
    const v = 226 + Math.floor(rand() * 22);
    colour.fillStyle = `rgba(${v}, ${v - 6}, ${v - 14}, ${0.05 + rand() * 0.06})`;
    colour.fillRect(rand() * size, rand() * size, 1, 1);
  }

  /* --- Bump --------------------------------------------------------- */
  const bumpCanvas = makeCanvas(size, size);
  const bump = bumpCanvas.getContext('2d');
  bump.fillStyle = '#808080';
  bump.fillRect(0, 0, size, size);

  // Fibres sit proud of the surface
  for (let i = 0; i < 2200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const length = 4 + rand() * 30;
    const angle = rand() * Math.PI;
    bump.strokeStyle = rand() > 0.5 ? 'rgba(255, 255, 255, 0.11)' : 'rgba(0, 0, 0, 0.08)';
    bump.lineWidth = 0.6 + rand() * 0.8;
    bump.beginPath();
    bump.moveTo(x, y);
    bump.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    bump.stroke();
  }

  // Grain
  for (let i = 0; i < 14000; i++) {
    const light = rand() > 0.5;
    bump.fillStyle = light ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)';
    bump.fillRect(rand() * size, rand() * size, 1, 1);
  }

  /* --- Roughness ---------------------------------------------------- */
  const roughCanvas = makeCanvas(size, size);
  const rough = roughCanvas.getContext('2d');
  rough.fillStyle = '#d9d9d9';
  rough.fillRect(0, 0, size, size);
  for (let i = 0; i < 12000; i++) {
    const v = 195 + Math.floor(rand() * 55);
    rough.fillStyle = `rgba(${v}, ${v}, ${v}, 0.22)`;
    rough.fillRect(rand() * size, rand() * size, 1, 1);
  }

  // Mirror the tile so the non-seamless grain never shows a hard repeat line.
  const wrap = THREE.MirroredRepeatWrapping;
  return {
    map: finishTexture(colourCanvas, { wrap, repeat: [2.4, 2.4], anisotropy }),
    bumpMap: finishTexture(bumpCanvas, {
      srgb: false,
      wrap,
      repeat: [2.4, 2.4],
      anisotropy,
    }),
    roughnessMap: finishTexture(roughCanvas, {
      srgb: false,
      wrap,
      repeat: [2.4, 2.4],
      anisotropy,
    }),
  };
}

/* -----------------------------------------------------------------------
   Blush lining for the inside of the envelope / top flap
   ----------------------------------------------------------------------- */
export function createLiningTexture(anisotropy = 1) {
  const size = 512;
  const rand = seededRandom(7719);
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#efd9d2');
  gradient.addColorStop(0.5, '#e8ccc7');
  gradient.addColorStop(1, '#dfbdb9');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // Fine diagonal satin lines
  ctx.strokeStyle = 'rgba(255, 250, 246, 0.1)';
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Sparse tiny sprigs
  ctx.strokeStyle = 'rgba(160, 92, 96, 0.16)';
  ctx.fillStyle = 'rgba(160, 92, 96, 0.12)';
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 2 + rand() * 4;
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * 0.45, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishTexture(canvas, { anisotropy });
}

/* -----------------------------------------------------------------------
   Invitation card: colour + letterpress bump
   ----------------------------------------------------------------------- */
function drawCardArt(ctx, width, height, bumpOnly) {
  const rand = seededRandom(1204);

  if (bumpOnly) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#fdfaf4');
    bg.addColorStop(0.55, CARD_CREAM);
    bg.addColorStop(1, '#f4ecdf');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Very subtle paper tooth
    for (let i = 0; i < 5000; i++) {
      const v = 232 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgba(${v}, ${v - 5}, ${v - 12}, 0.06)`;
      ctx.fillRect(rand() * width, rand() * height, 1, 1);
    }
  }

  const ink = bumpOnly ? '#ffffff' : INK;
  const gold = bumpOnly ? '#ffffff' : GOLD;
  const body = bumpOnly ? '#ffffff' : '#4b4037';

  // Double rule
  ctx.strokeStyle = gold;
  ctx.lineWidth = bumpOnly ? 4 : 2.5;
  roundRectPath(ctx, 54, 54, width - 108, height - 108, 10);
  ctx.stroke();

  ctx.lineWidth = bumpOnly ? 2 : 1;
  ctx.globalAlpha = bumpOnly ? 1 : 0.7;
  roundRectPath(ctx, 72, 72, width - 144, height - 144, 6);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Corner sprigs
  const sprig = (cx, cy, flip) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(flip, 1);
    ctx.strokeStyle = gold;
    ctx.lineWidth = bumpOnly ? 4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(34, -18, 70, -8);
    ctx.stroke();
    ctx.fillStyle = gold;
    for (let i = 0; i < 4; i++) {
      const t = 0.2 + i * 0.2;
      const x = 70 * t;
      const y = -14 * Math.sin(t * Math.PI);
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 3.2, -0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  sprig(110, 150, 1);
  sprig(width - 110, 150, -1);
  sprig(110, height - 150, 1);
  sprig(width - 110, height - 150, -1);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Eyebrow
  ctx.fillStyle = body;
  ctx.font = '500 22px "DM Sans", sans-serif';
  drawSpacedText(ctx, 'TOGETHER WITH THEIR FAMILIES', width / 2, height * 0.175, 5);

  // Script headline
  ctx.fillStyle = ink;
  ctx.font = '400 118px "Great Vibes", cursive';
  ctx.fillText("You're invited", width / 2, height * 0.33);

  // Names
  ctx.fillStyle = ink;
  ctx.font = '500 68px "Playfair Display", serif';
  ctx.fillText('Emma & James', width / 2, height * 0.5);

  // Divider
  ctx.strokeStyle = gold;
  ctx.lineWidth = bumpOnly ? 3 : 1.5;
  ctx.beginPath();
  ctx.moveTo(width * 0.34, height * 0.575);
  ctx.lineTo(width * 0.66, height * 0.575);
  ctx.stroke();

  // Date
  ctx.fillStyle = body;
  ctx.font = '500 30px "DM Sans", sans-serif';
  drawSpacedText(ctx, 'OCTOBER 12, 2024', width / 2, height * 0.65, 4);

  // Venue
  ctx.fillStyle = body;
  ctx.font = '400 24px "DM Sans", sans-serif';
  ctx.fillText('Rosewood Gardens  ·  Springfield', width / 2, height * 0.725);

  // Time
  ctx.font = '400 21px "DM Sans", sans-serif';
  ctx.fillText('Four o’clock in the afternoon', width / 2, height * 0.775);

  // Small monogram
  ctx.fillStyle = gold;
  ctx.font = '400 30px "Great Vibes", cursive';
  ctx.fillText('E  &  J', width / 2, height * 0.875);
}

export function createCardTextures(anisotropy = 1) {
  const width = 1400;
  const height = 900;

  const colourCanvas = makeCanvas(width, height);
  drawCardArt(colourCanvas.getContext('2d'), width, height, false);

  const bumpCanvas = makeCanvas(width, height);
  drawCardArt(bumpCanvas.getContext('2d'), width, height, true);

  return {
    map: finishTexture(colourCanvas, {
      wrap: THREE.ClampToEdgeWrapping,
      anisotropy,
    }),
    bumpMap: finishTexture(bumpCanvas, {
      srgb: false,
      wrap: THREE.ClampToEdgeWrapping,
      anisotropy,
    }),
  };
}

/* -----------------------------------------------------------------------
   Wax seal: mottled colour + embossed monogram bump
   The seal geometry uses world-space UVs, so the caller maps this texture
   across the seal bounds with repeat/offset.
   ----------------------------------------------------------------------- */
export function createSealTextures(anisotropy = 1) {
  const size = 512;
  const centre = size / 2;
  const rand = seededRandom(4242);

  const colourCanvas = makeCanvas(size, size);
  const colour = colourCanvas.getContext('2d');
  const bg = colour.createRadialGradient(centre * 0.8, centre * 0.7, 10, centre, centre, centre);
  bg.addColorStop(0, '#b6374f');
  bg.addColorStop(0.55, WAX);
  bg.addColorStop(1, '#76152a');
  colour.fillStyle = bg;
  colour.fillRect(0, 0, size, size);

  // Mottling
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 26;
    colour.fillStyle = rand() > 0.5 ? 'rgba(255, 180, 190, 0.035)' : 'rgba(60, 5, 18, 0.05)';
    colour.beginPath();
    colour.arc(x, y, r, 0, Math.PI * 2);
    colour.fill();
  }

  // Outer pressed rings
  colour.strokeStyle = 'rgba(64, 4, 18, 0.7)';
  colour.lineWidth = 12;
  colour.beginPath();
  colour.arc(centre, centre, 226, 0, Math.PI * 2);
  colour.stroke();

  colour.strokeStyle = 'rgba(255, 196, 204, 0.4)';
  colour.lineWidth = 4;
  colour.beginPath();
  colour.arc(centre, centre, 207, 0, Math.PI * 2);
  colour.stroke();

  // Embossed monogram: dark offset, wax-coloured face, light top edge.
  colour.textAlign = 'center';
  colour.textBaseline = 'middle';
  colour.font = '400 190px "Great Vibes", cursive';
  colour.fillStyle = 'rgba(52, 2, 14, 0.9)';
  colour.fillText('E&J', centre + 4, centre + 7);
  colour.fillStyle = '#b23b50';
  colour.fillText('E&J', centre, centre);
  colour.fillStyle = 'rgba(255, 214, 220, 0.42)';
  colour.fillText('E&J', centre - 2, centre - 3);

  // Fine wax grain
  for (let i = 0; i < 7000; i++) {
    const light = rand() > 0.5;
    colour.fillStyle = light ? 'rgba(255, 200, 206, 0.05)' : 'rgba(55, 4, 16, 0.06)';
    colour.fillRect(rand() * size, rand() * size, 1, 1);
  }

  // Bump map
  const bumpCanvas = makeCanvas(size, size);
  const bump = bumpCanvas.getContext('2d');
  bump.fillStyle = '#000000';
  bump.fillRect(0, 0, size, size);
  bump.textAlign = 'center';
  bump.textBaseline = 'middle';
  bump.strokeStyle = '#ffffff';
  bump.lineWidth = 12;
  bump.beginPath();
  bump.arc(centre, centre, 222, 0, Math.PI * 2);
  bump.stroke();
  bump.lineWidth = 4;
  bump.beginPath();
  bump.arc(centre, centre, 206, 0, Math.PI * 2);
  bump.stroke();
  bump.font = '400 190px "Great Vibes", cursive';
  bump.fillStyle = '#ffffff';
  bump.fillText('E&J', centre, centre);

  // Small wax bumps around the rim
  for (let i = 0; i < 40; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 214 + rand() * 10;
    const x = centre + Math.cos(angle) * radius;
    const y = centre + Math.sin(angle) * radius;
    const r = 2 + rand() * 5;
    bump.fillStyle = 'rgba(255, 255, 255, 0.55)';
    bump.beginPath();
    bump.arc(x, y, r, 0, Math.PI * 2);
    bump.fill();
  }

  return {
    map: finishTexture(colourCanvas, { wrap: THREE.ClampToEdgeWrapping, anisotropy }),
    bumpMap: finishTexture(bumpCanvas, {
      srgb: false,
      wrap: THREE.ClampToEdgeWrapping,
      anisotropy,
    }),
  };
}

/* -----------------------------------------------------------------------
   Soft studio environment for PMREM (no addon import)
   ----------------------------------------------------------------------- */
export function createEnvironmentTexture(renderer) {
  const width = 1024;
  const height = 512;
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#fffaf3');
  sky.addColorStop(0.38, '#f6eee3');
  sky.addColorStop(0.62, '#e6d7c6');
  sky.addColorStop(1, '#c9b6a2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Large softbox highlights
  const blob = (x, y, rx, ry, alpha) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
    gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
    gradient.addColorStop(0.55, `rgba(255, 248, 236, ${alpha * 0.35})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    ctx.translate(-x, -y);
    ctx.fillStyle = gradient;
    ctx.fillRect(x - rx, y - rx, rx * 2, rx * 2);
    ctx.restore();
  };

  blob(width * 0.28, height * 0.22, 260, 150, 0.9);
  blob(width * 0.78, height * 0.18, 190, 110, 0.55);
  blob(width * 0.55, height * 0.75, 340, 120, 0.18);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const target = pmrem.fromEquirectangular(texture);
  pmrem.dispose();
  texture.dispose();

  return {
    texture: target.texture,
    dispose: () => target.dispose(),
  };
}

/* -----------------------------------------------------------------------
   Contact shadow (soft AO blob under the envelope)
   ----------------------------------------------------------------------- */
export function createContactShadowTexture() {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.5
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  gradient.addColorStop(0.35, 'rgba(0, 0, 0, 0.28)');
  gradient.addColorStop(0.7, 'rgba(0, 0, 0, 0.07)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  return finishTexture(canvas, {
    srgb: false,
    wrap: THREE.ClampToEdgeWrapping,
  });
}
