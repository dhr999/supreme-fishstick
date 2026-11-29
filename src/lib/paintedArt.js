/* ==========================================================================
   Painted Art - Canvas-generated textures for the envelope & card
   Envelope front: Amalfi/Italian coast scene (sky, sea, cliffs, village, flowers)
   Card: Painted invitation text ("You're invited", names, date)
   Back/seams: keep existing paper texture from intro.js
   ========================================================================== */

const TEXTURE_SIZE = 1024; // High-res for crisp painted look

/* -----------------------------------------------------------------------
   Color Palette - Amalfi Coast Inspired
   ----------------------------------------------------------------------- */
const PALETTE = {
  // Sky gradients
  skyTop: '#4a90d9',      // deep Mediterranean blue
  skyMid: '#7ec0ee',      // bright sky blue
  skyHorizon: '#a8d0e6',  // pale horizon blue

  // Sea
  seaDeep: '#1a5c7a',     // deep water
  seaMid: '#2a8ab8',      // mid water
  seaShallow: '#4ecdc4',  // turquoise shallows
  seaFoam: '#e8f6f3',     // white foam

  // Cliffs / land
  cliffDark: '#3d4a3f',    // dark cliff shadow
  cliffMid: '#5d7350',     // mid cliff
  cliffLight: '#8fae7a',   // sunlit cliff
  cliffHighlight: '#b8d4a8',

  // Village buildings
  buildingWhite: '#fefef8',
  buildingWarm: '#fdf6e3',
  buildingTerracotta: '#c96a4a',
  buildingTerracottaLight: '#d9886a',
  windowBlue: '#3a7abd',
  doorBrown: '#4a3728',

  // Flowers / vegetation
  bougainvilleaPink: '#e85d75',
  bougainvilleaDeep: '#c0394f',
  bougainvilleaLight: '#f4a8b8',
  jasmineWhite: '#fffef7',
  greenLeaf: '#3d5a30',
  greenLeafLight: '#6b8e5a',

  // Accents
  sunGold: '#ffd54f',
  sunGlow: '#fff3b0',
};

/* -----------------------------------------------------------------------
   Utility: Seeded random for consistent textures
   ----------------------------------------------------------------------- */
function createSeededRandom(seed = 12345) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/* -----------------------------------------------------------------------
   Envelope Front Texture - Painted Amalfi Coast Scene
   Portrait orientation (wider than tall to match envelope proportions)
   ----------------------------------------------------------------------- */
export function createEnvelopePaintedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(42);

  const W = TEXTURE_SIZE;
  const H = TEXTURE_SIZE;

  // ---- 1. Sky Gradient (top 45%) ----
  const skyGradient = ctx.createLinearGradient(0, 0, 0, H * 0.45);
  skyGradient.addColorStop(0, PALETTE.skyTop);
  skyGradient.addColorStop(0.4, PALETTE.skyMid);
  skyGradient.addColorStop(1, PALETTE.skyHorizon);
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, W, H * 0.45);

  // Sun (subtle glow, upper right)
  const sunX = W * 0.82;
  const sunY = H * 0.18;
  const sunRadius = W * 0.08;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunRadius);
  sunGlow.addColorStop(0, PALETTE.sunGlow);
  sunGlow.addColorStop(0.5, PALETTE.sunGold + '80');
  sunGlow.addColorStop(1, 'transparent');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2);
  ctx.fill();

  // ---- 2. Distant Sea (horizon line at ~45%) ----
  const horizonY = H * 0.45;
  const seaGradient = ctx.createLinearGradient(0, horizonY, 0, H * 0.72);
  seaGradient.addColorStop(0, PALETTE.seaMid);
  seaGradient.addColorStop(0.5, PALETTE.seaShallow);
  seaGradient.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = seaGradient;
  ctx.fillRect(0, horizonY, W, H * 0.27);

  // Sea highlights / waves (subtle)
  ctx.fillStyle = PALETTE.seaFoam + '40';
  for (let i = 0; i < 12; i++) {
    const y = horizonY + H * 0.03 + rand() * H * 0.2;
    const waveWidth = W * (0.3 + rand() * 0.4);
    const x = rand() * (W - waveWidth);
    ctx.beginPath();
    ctx.ellipse(x + waveWidth / 2, y, waveWidth / 2, H * 0.003, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- 3. Cliffside (left and right, framing the scene) ----
  // Left cliff (larger, more detailed)
  drawCliff(ctx, W, H, 'left', rand);
  // Right cliff (smaller)
  drawCliff(ctx, W, H, 'right', rand);

  // ---- 4. Village on Cliffs (white buildings with terracotta roofs) ----
  drawVillage(ctx, W, H, rand);

  // ---- 5. Foreground Flowers (bougainvillea cascading along bottom edge) ----
  drawFlowers(ctx, W, H, rand);

  // ---- 6. Subtle paper texture overlay (like the existing paper) ----
  addPaperGrain(ctx, W, H, rand);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  return texture;
}

function drawCliff(ctx, W, H, side, rand) {
  const isLeft = side === 'left';
  const baseX = isLeft ? 0 : W * 0.65;
  const cliffWidth = W * 0.38;
  const cliffTopY = H * 0.3;
  const cliffBottomY = H * 0.95;

  // Cliff silhouette path
  ctx.beginPath();
  if (isLeft) {
    ctx.moveTo(0, H);
    ctx.lineTo(0, cliffBottomY);
    // Jagged cliff edge
    let x = 0;
    let y = cliffBottomY;
    while (y > cliffTopY) {
      const stepY = -(H * 0.03 + rand() * H * 0.04);
      const stepX = rand() * cliffWidth * 0.3;
      x += stepX;
      y += stepY;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(cliffWidth * 0.8, cliffTopY);
    ctx.lineTo(cliffWidth * 0.8, H);
  } else {
    ctx.moveTo(W, H);
    ctx.lineTo(W, cliffBottomY);
    let x = W;
    let y = cliffBottomY;
    while (y > cliffTopY) {
      const stepY = -(H * 0.03 + rand() * H * 0.04);
      const stepX = -(rand() * cliffWidth * 0.3);
      x += stepX;
      y += stepY;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W - cliffWidth * 0.8, cliffTopY);
    ctx.lineTo(W - cliffWidth * 0.8, H);
  }
  ctx.closePath();

  // Cliff gradient fill
  const cliffGrad = ctx.createLinearGradient(
    isLeft ? 0 : W - cliffWidth,
    cliffTopY,
    isLeft ? cliffWidth : W,
    cliffBottomY
  );
  cliffGrad.addColorStop(0, PALETTE.cliffLight);
  cliffGrad.addColorStop(0.4, PALETTE.cliffMid);
  cliffGrad.addColorStop(1, PALETTE.cliffDark);
  ctx.fillStyle = cliffGrad;
  ctx.fill();

  // Cliff highlights (sunlit edges)
  ctx.strokeStyle = PALETTE.cliffHighlight + '60';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (isLeft) {
    ctx.moveTo(cliffWidth * 0.1, H);
    ctx.lineTo(cliffWidth * 0.6, cliffTopY + H * 0.05);
  } else {
    ctx.moveTo(W - cliffWidth * 0.1, H);
    ctx.lineTo(W - cliffWidth * 0.6, cliffTopY + H * 0.05);
  }
  ctx.stroke();
}

function drawVillage(ctx, W, H, rand) {
  // Buildings clustered on cliff terraces
  const buildingCount = 18;
  const leftClusterX = W * 0.05;
  const rightClusterX = W * 0.68;

  for (let i = 0; i < buildingCount; i++) {
    const isLeft = i < buildingCount / 2;
    const baseX = isLeft ? leftClusterX : rightClusterX;
    const clusterWidth = W * 0.28;

    const x = baseX + rand() * clusterWidth;
    const terraceY = H * (0.38 + (i % 4) * 0.1 + rand() * 0.03);
    const width = W * (0.035 + rand() * 0.025);
    const height = H * (0.045 + rand() * 0.035);

    // Building body (white/cream)
    const wallShade = rand() > 0.5 ? PALETTE.buildingWhite : PALETTE.buildingWarm;
    ctx.fillStyle = wallShade;
    ctx.fillRect(x, terraceY - height, width, height);

    // Roof (terracotta)
    const roofHeight = height * 0.25;
    ctx.fillStyle = rand() > 0.3 ? PALETTE.buildingTerracotta : PALETTE.buildingTerracottaLight;
    ctx.beginPath();
    ctx.moveTo(x - width * 0.1, terraceY - height);
    ctx.lineTo(x + width * 0.5, terraceY - height - roofHeight);
    ctx.lineTo(x + width * 1.1, terraceY - height);
    ctx.closePath();
    ctx.fill();

    // Window/door (occasionally)
    if (rand() > 0.6) {
      ctx.fillStyle = PALETTE.windowBlue + '90';
      const wx = x + width * 0.15;
      const wy = terraceY - height * 0.7;
      const ww = width * 0.35;
      const wh = height * 0.35;
      ctx.fillRect(wx, wy, ww, wh);
      // Window cross
      ctx.strokeStyle = PALETTE.buildingWhite + '80';
      ctx.lineWidth = Math.max(1, width * 0.08);
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh / 2);
      ctx.lineTo(wx + ww, wy + wh / 2);
      ctx.stroke();
    }
  }
}

function drawFlowers(ctx, W, H, rand) {
  // Bougainvillea cascading along bottom edge (y > 0.75H)
  const flowerCount = 120;
  const startY = H * 0.72;

  for (let i = 0; i < flowerCount; i++) {
    const x = rand() * W;
    const y = startY + rand() * (H - startY) * 0.9;

    // Cluster of 3-5 petals
    const petalCount = 3 + Math.floor(rand() * 3);
    const clusterRadius = W * (0.008 + rand() * 0.006);
    const hue = rand();

    for (let p = 0; p < petalCount; p++) {
      const angle = (p / petalCount) * Math.PI * 2 + rand() * 0.5;
      const px = x + Math.cos(angle) * clusterRadius * 0.6;
      const py = y + Math.sin(angle) * clusterRadius * 0.6;

      // Color variation: deep pink to light pink
      let color;
      if (hue < 0.33) color = PALETTE.bougainvilleaDeep;
      else if (hue < 0.66) color = PALETTE.bougainvilleaPink;
      else color = PALETTE.bougainvilleaLight;

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px, py, clusterRadius, clusterRadius * 0.5, angle, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny center
    ctx.fillStyle = '#fff8';
    ctx.beginPath();
    ctx.arc(x, y, clusterRadius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Some jasmine white flowers mixed in
  for (let i = 0; i < 30; i++) {
    const x = rand() * W;
    const y = startY + rand() * (H - startY) * 0.9;
    const r = W * (0.006 + rand() * 0.004);

    ctx.fillStyle = PALETTE.jasmineWhite + 'e0';
    ctx.beginPath();
    for (let p = 0; p < 5; p++) {
      const angle = (p / 5) * Math.PI * 2;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (p === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Green leaves peeking through
  ctx.fillStyle = PALETTE.greenLeaf + '80';
  for (let i = 0; i < 40; i++) {
    const x = rand() * W;
    const y = startY + rand() * (H - startY) * 0.9;
    const leafLen = W * (0.012 + rand() * 0.008);
    const angle = rand() * Math.PI * 2;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(angle) * leafLen * 0.5,
      y + Math.sin(angle) * leafLen * 0.5,
      x + Math.cos(angle) * leafLen,
      y + Math.sin(angle) * leafLen
    );
    ctx.quadraticCurveTo(
      x + Math.cos(angle + 0.3) * leafLen * 0.5,
      y + Math.sin(angle + 0.3) * leafLen * 0.5,
      x, y
    );
    ctx.fill();
  }
}

function addPaperGrain(ctx, W, H, rand) {
  // Subtle paper fiber overlay (multiply blend simulated)
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#faf8f5';
  ctx.fillRect(0, 0, W, H);

  // Fine noise
  ctx.globalCompositeOperation = 'overlay';
  for (let i = 0; i < 3000; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const opacity = (rand() - 0.5) * 0.04;
    ctx.fillStyle = `rgba(120,100,80,${opacity})`;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* -----------------------------------------------------------------------
   Card Texture - Painted Invitation
   ----------------------------------------------------------------------- */
export function createCardPaintedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');

  const W = TEXTURE_SIZE;
  const H = TEXTURE_SIZE;

  // Base: warm off-white paper
  const paperGrad = ctx.createLinearGradient(0, 0, W, H);
  paperGrad.addColorStop(0, '#fdfbf7');
  paperGrad.addColorStop(1, '#f5efe7');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle paper texture
  addPaperGrain(ctx, W, H, createSeededRandom(999));

  // Decorative border (hand-painted feel)
  const margin = W * 0.06;
  ctx.strokeStyle = PALETTE.bougainvilleaPink + '60';
  ctx.lineWidth = 3;
  ctx.setLineDash([W * 0.015, W * 0.01]);
  ctx.strokeRect(margin, margin, W - 2 * margin, H - 2 * margin);
  ctx.setLineDash([]);

  // Corner floral accents
  drawCornerFloral(ctx, margin, margin, W, H, false, false, createSeededRandom(111)); // top-left
  drawCornerFloral(ctx, W - margin, margin, W, H, true, false, createSeededRandom(222)); // top-right
  drawCornerFloral(ctx, margin, H - margin, W, H, false, true, createSeededRandom(333)); // bottom-left
  drawCornerFloral(ctx, W - margin, H - margin, W, H, true, true, createSeededRandom(444)); // bottom-right

  // ---- Text: "You're invited" (script) ----
  ctx.fillStyle = PALETTE.bougainvilleaDeep;
  ctx.font = `bold ${W * 0.11}px "Great Vibes", "Dancing Script", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText("You're invited", W / 2, H * 0.35);

  // Subtle text shadow for depth
  ctx.fillStyle = PALETTE.bougainvilleaPink + '40';
  ctx.fillText("You're invited", W / 2 + 2, H * 0.35 + 2);

  // ---- Names: "Emma & James" ----
  ctx.fillStyle = PALETTE.cliffDark;
  ctx.font = `500 ${W * 0.055}px "DM Sans", "Playfair Display", serif`;
  ctx.fillText('Emma & James', W / 2, H * 0.55);

  // ---- Date: "October 12, 2024" ----
  ctx.font = `400 ${W * 0.042}px "DM Sans", sans-serif`;
  ctx.fillStyle = PALETTE.cliffMid;
  ctx.fillText('October 12, 2024', W / 2, H * 0.65);

  // Decorative line under date
  ctx.strokeStyle = PALETTE.bougainvilleaPink + '50';
  ctx.lineWidth = 1.5;
  const lineW = W * 0.25;
  ctx.beginPath();
  ctx.moveTo(W / 2 - lineW / 2, H * 0.7);
  ctx.lineTo(W / 2 + lineW / 2, H * 0.7);
  ctx.stroke();

  // Small floral accent at line center
  drawTinyFloral(ctx, W / 2, H * 0.7, W * 0.015, createSeededRandom(555));

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  return texture;
}

function drawCornerFloral(ctx, cx, cy, W, H, flipX, flipY, rand) {
  const scale = W * 0.035;
  const petalCount = 5;
  const colors = [
    PALETTE.bougainvilleaDeep,
    PALETTE.bougainvilleaPink,
    PALETTE.bougainvilleaLight,
  ];

  ctx.save();
  ctx.translate(cx, cy);
  if (flipX) ctx.scale(-1, 1);
  if (flipY) ctx.scale(1, -1);

  // Leaves
  ctx.fillStyle = PALETTE.greenLeaf + '90';
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 0.8 - Math.PI * 0.4;
    const len = scale * 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(
      Math.cos(angle) * len * 0.5,
      Math.sin(angle) * len * 0.5,
      Math.cos(angle) * len,
      Math.sin(angle) * len
    );
    ctx.quadraticCurveTo(
      Math.cos(angle + 0.2) * len * 0.5,
      Math.sin(angle + 0.2) * len * 0.5,
      0, 0
    );
    ctx.fill();
  }

  // Petals
  for (let p = 0; p < petalCount; p++) {
    const angle = (p / petalCount) * Math.PI * 2;
    const r = scale * 0.7;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    ctx.fillStyle = colors[p % colors.length];
    ctx.beginPath();
    ctx.ellipse(px, py, scale * 0.5, scale * 0.25, angle, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center
  ctx.fillStyle = PALETTE.sunGold;
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawTinyFloral(ctx, cx, cy, scale, rand) {
  ctx.fillStyle = PALETTE.bougainvilleaPink + '80';
  for (let p = 0; p < 5; p++) {
    const angle = (p / 5) * Math.PI * 2;
    const r = scale * 0.7;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(angle) * r,
      cy + Math.sin(angle) * r,
      scale * 0.4,
      scale * 0.18,
      angle,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.sunGold;
  ctx.beginPath();
  ctx.arc(cx, cy, scale * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

/* -----------------------------------------------------------------------
   Paper Texture (for envelope back, seams, flap back) - matches existing
   ----------------------------------------------------------------------- */
export function createPaperTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = createSeededRandom(777);

  ctx.fillStyle = '#f5efe7';
  ctx.fillRect(0, 0, size, size);

  // Fibre noise
  ctx.strokeStyle = 'rgba(140, 120, 100, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 20;
    const ang = rand() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* -----------------------------------------------------------------------
   Seal Bump Texture (kept for compatibility, though not used now)
   ----------------------------------------------------------------------- */
export function createSealBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 140px "Great Vibes", "Dancing Script", cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('E&J', size / 2, size * 0.52);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}