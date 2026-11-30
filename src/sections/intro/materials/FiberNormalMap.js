/**
 * Procedural Fiber Normal Map Generator
 * Creates an oriented noise normal map simulating paper fibers
 * Uses anisotropic Perlin-like noise for realistic fiber direction
 */

import * as THREE from 'three';

/**
 * Generate a fiber normal map as DataTexture
 * @param {number} size - Texture size (power of 2, default 1024)
 * @param {Object} options - Generation options
 * @returns {THREE.DataTexture} Normal map texture
 */
export function createFiberNormalMap(size = 1024, options = {}) {
  const {
    fiberAngle = 0,           // Dominant fiber direction (radians)
    anisotropy = 4,           // Stretch factor along fiber direction
    scale = 0.008,            // Noise scale
    octaves = 4,              // Noise octaves
    persistence = 0.5,        // Octave amplitude decay
    lacunarity = 2.0,         // Octave frequency multiplier
    seed = 0.7362,            // Random seed
  } = options;

  const data = new Float32Array(size * size * 3); // RGB normals

  // Simple pseudo-random for noise
  function hash(x, y) {
    let h = (x * 127.1 + y * 311.7 + seed * 74.7) % 1;
    h = Math.sin(h * 43758.5453) * 0.5 + 0.5;
    return h;
  }

  function noise(x, y) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const x1 = x0 + 1;
    const y1 = y0 + 1;

    const sx = x - x0;
    const sy = y - y0;

    // Smoothstep
    const u = sx * sx * (3 - 2 * sx);
    const v = sy * sy * (3 - 2 * sy);

    const n00 = hash(x0, y0);
    const n10 = hash(x1, y0);
    const n01 = hash(x0, y1);
    const n11 = hash(x1, y1);

    const nx0 = n00 + u * (n10 - n00);
    const nx1 = n01 + u * (n11 - n01);

    return nx0 + v * (nx1 - nx0);
  }

  function fbm(x, y) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      value += amplitude * noise(x * frequency, y * frequency);
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
    }

    return value / maxValue;
  }

  // Anisotropic coordinate transform
  const cosA = Math.cos(fiberAngle);
  const sinA = Math.sin(fiberAngle);

  function anisotropicNoise(x, y) {
    // Stretch coordinates along fiber direction
    const u = x * cosA - y * sinA;
    const v = (x * sinA + y * cosA) * anisotropy;
    return fbm(u * scale, v * scale);
  }

  // Generate height map first
  const heightMap = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      heightMap[y * size + x] = anisotropicNoise(x, y);
    }
  }

  // Convert height map to normals (Sobel operator)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Sample neighbors with wrapping
      const xl = (x - 1 + size) % size;
      const xr = (x + 1) % size;
      const yu = (y - 1 + size) % size;
      const yd = (y + 1) % size;

      const hl = heightMap[y * size + xl];
      const hr = heightMap[y * size + xr];
      const hu = heightMap[yu * size + x];
      const hd = heightMap[yd * size + x];

      // Sobel derivatives
      const dX = (hr - hl) * 0.5;
      const dY = (hd - hu) * 0.5;

      // Normal vector (pointing up)
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;

      // Normalize
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      const idx = (y * size + x) * 3;
      data[idx] = (nx / len) * 0.5 + 0.5;     // Encode to [0,1]
      data[idx + 1] = (ny / len) * 0.5 + 0.5;
      data[idx + 2] = (nz / len) * 0.5 + 0.5;
    }
  }

  // Convert to Uint8 for DataTexture
  const uint8Data = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    uint8Data[i] = Math.round(data[i] * 255);
  }

  const texture = new THREE.DataTexture(uint8Data, size, size, THREE.RGBFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Create a simpler, faster fiber normal map using canvas 2D
 * Good for fallback or lower quality tiers
 */
export function createFiberNormalMapCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base paper color
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  // Generate oriented noise using canvas operations
  // This is faster but less controllable
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Simple oriented noise approximation
      const nx = (x / size) * 10;
      const ny = (y / size) * 2.5; // Anisotropic stretch

      let val = 0;
      val += Math.sin(nx * 1.3 + ny * 0.7) * 0.5;
      val += Math.sin(nx * 2.7 + ny * 1.3) * 0.25;
      val += Math.sin(nx * 5.1 + ny * 2.1) * 0.125;

      // Convert to normal-ish values
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((val * 0.5 + 0.5) * 255);     // R
      data[idx + 1] = Math.round(0.5 * 255);                // G (flat)
      data[idx + 2] = Math.round((val * 0.3 + 0.7) * 255);  // B (strong Z)
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return texture;
}

/**
 * Create paper base color texture (albedo)
 */
export function createPaperAlbedoTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base paper tone
  ctx.fillStyle = '#f5efe7';
  ctx.fillRect(0, 0, size, size);

  // Subtle fiber noise
  ctx.strokeStyle = 'rgba(140, 120, 100, 0.04)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 1200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 8 + Math.random() * 30;
    const ang = Math.random() * Math.PI * 0.3 - 0.15; // Mostly horizontal
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Very subtle grain
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 4;
    data[i] = Math.max(0, Math.min(255, data[i] + noise));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return texture;
}