/**
 * Mobile Level of Detail (LOD) System
 * Detects device capability and applies appropriate quality settings
 */

import * as THREE from 'three';

/**
 * Quality tier configurations
 */
export const QUALITY_TIERS = {
  low: {
    name: 'low',
    pixelRatio: 1,
    shadowMapSize: 512,
    enableBloom: false,
    enableContactShadows: false,
    enableHDRI: false,
    geometryDetail: 'simple',      // BoxGeometry for card, simple seal
    sealMorphFrames: 0,            // No morph targets
    flapCurveSegments: 8,
    envelopeThickness: 0.01,
    maxLights: 2,
    antialias: false,
  },
  medium: {
    name: 'medium',
    pixelRatio: 1.5,
    shadowMapSize: 768,
    enableBloom: true,
    enableContactShadows: true,
    enableHDRI: true,
    geometryDetail: 'standard',    // Rounded card, morph seal (2 frames)
    sealMorphFrames: 2,
    flapCurveSegments: 16,
    envelopeThickness: 0.012,
    maxLights: 3,
    antialias: true,
  },
  high: {
    name: 'high',
    pixelRatio: 2,
    shadowMapSize: 1024,
    enableBloom: true,
    enableContactShadows: true,
    enableHDRI: true,
    geometryDetail: 'full',        // Full geometry, 4 morph frames
    sealMorphFrames: 4,
    flapCurveSegments: 32,
    envelopeThickness: 0.012,
    maxLights: 4,
    antialias: true,
  },
};

/**
 * Detect device performance tier
 * @returns {string} 'low' | 'medium' | 'high'
 */
export function detectPerformanceTier() {
  // Check for reduced motion preference first
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return 'low';
  }

  // Device memory (if available)
  const deviceMemory = (typeof navigator !== 'undefined' ? navigator.deviceMemory : undefined) || 4;
  
  // Hardware concurrency
  const cores = (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined) || 4;
  
  // User agent checks
  const ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')?.toLowerCase() || '';
  const isMobile = /mobi|android/i.test(ua);
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isOldIOS = isIOS && /os 1[0-4]_/.test(ua);
  const isLowEndAndroid = /android.*(samsung|xiaomi|motorola|nokia|lg|htc).*mobile/i.test(ua);
  
  // GPU benchmark (rough heuristic) - only if WebGL available
  let gpuScore = 0;
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (gl) {
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
          gpuScore = estimateGPUScore(renderer);
        }
      }
    } catch {
      // WebGL not available (e.g., jsdom), use defaults
    }
  }

  // Scoring
  let score = 0;
  
  // Memory (0-3 points)
  if (deviceMemory >= 8) score += 3;
  else if (deviceMemory >= 6) score += 2;
  else if (deviceMemory >= 4) score += 1;
  
  // Cores (0-2 points)
  if (cores >= 8) score += 2;
  else if (cores >= 4) score += 1;
  
  // GPU (0-3 points)
  score += Math.min(gpuScore, 3);
  
  // Penalties
  if (isOldIOS) score -= 2;
  if (isLowEndAndroid) score -= 1;
  if (isMobile) score -= 1; // Mobile generally has thermal throttling

  // Determine tier
  if (score <= 2) return 'low';
  if (score <= 5) return 'medium';
  return 'high';
}

/**
 * Rough GPU score estimation from renderer string
 */
function estimateGPUScore(renderer) {
  const r = renderer.toLowerCase();
  
  // High-end desktop GPUs
  if (/(rtx 30|rtx 40|rx 6|rx 7|m1|m2|m3)/i.test(r)) return 3;
  if (/(rtx 20|rx 5|gtx 16|gtx 10)/i.test(r)) return 2;
  
  // Apple Silicon
  if (/apple (m1|m2|m3)/i.test(r)) return 3;
  if (/apple gpu/i.test(r)) return 2;
  
  // Adreno (Qualcomm)
  if (/adreno (7|8|9|10)/i.test(r)) return 2;
  if (/adreno (6|5)/i.test(r)) return 1;
  
  // Mali (ARM)
  if (/mali-(g7|g8|g9)/i.test(r)) return 2;
  if (/mali-(g5|g6)/i.test(r)) return 1;
  
  // PowerVR (Apple older)
  if (/powervr/i.test(r)) return 1;
  
  // Intel
  if (/iris xe|uhd 7|uhd 6/i.test(r)) return 1;
  
  return 1; // Default/unknown
}

/**
 * MobileLOD class for runtime quality management
 */
export class MobileLOD {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.tier = detectPerformanceTier();
    this.config = QUALITY_TIERS[this.tier];
    this.originalSettings = {};
  }

  /**
   * Apply LOD settings to renderer and scene
   */
  apply() {
    const cfg = this.config;
    
    // Renderer settings
    this.originalSettings.pixelRatio = this.renderer?.getPixelRatio?.() || 1;
    this.renderer?.setPixelRatio?.(Math.min(window.devicePixelRatio, cfg.pixelRatio));
    
    // Shadow map
    this.originalSettings.shadowMap = this.renderer?.shadowMap?.enabled;
    if (this.renderer) this.renderer.shadowMap.enabled = true;
    
    // Store original shadow map sizes for lights
    if (this.scene && typeof this.scene.traverse === 'function') {
      this.scene.traverse((obj) => {
        if (obj.isLight && obj.shadow) {
          obj.userData._originalShadowSize = obj.shadow.mapSize?.clone?.();
          obj.shadow.mapSize?.set?.(cfg.shadowMapSize, cfg.shadowMapSize);
        }
      });
    }

    // Anti-aliasing (requires renderer recreation, so just note it)
    this.config.antialiasApplied = this.renderer?.context?.getContextAttributes?.()?.antialias === cfg.antialias;

    console.log(`[MobileLOD] Applied ${this.tier} quality tier:`, cfg);
    
    return this.config;
  }

  /**
   * Get geometry detail level
   */
  getGeometryDetail() {
    return this.config.geometryDetail;
  }

  /**
   * Get seal morph frame count
   */
  getSealMorphFrames() {
    return this.config.sealMorphFrames;
  }

  /**
   * Check if bloom should be enabled
   */
  shouldEnableBloom() {
    return this.config.enableBloom;
  }

  /**
   * Check if contact shadows should be enabled
   */
  shouldEnableContactShadows() {
    return this.config.enableContactShadows;
  }

  /**
   * Check if HDRI should be enabled
   */
  shouldEnableHDRI() {
    return this.config.enableHDRI;
  }

  /**
   * Get max lights
   */
  getMaxLights() {
    return this.config.maxLights;
  }

  /**
   * Restore original settings
   */
  restore() {
    if (this.originalSettings.pixelRatio !== undefined) {
      this.renderer.setPixelRatio(this.originalSettings.pixelRatio);
    }
    
    this.scene.traverse((obj) => {
      if (obj.isLight && obj.shadow && obj.userData._originalShadowSize) {
        obj.shadow.mapSize.copy(obj.userData._originalShadowSize);
      }
    });
  }

  /**
   * Force tier override (for testing)
   */
  setTier(tier) {
    if (QUALITY_TIERS[tier]) {
      this.tier = tier;
      this.config = QUALITY_TIERS[tier];
    }
  }
}

/**
 * Simple geometry factory based on LOD
 * Imports at top level to avoid dynamic import issues
 */
import { createCardGeometry } from '../geometry/CardGeometry.js';
import { createWaxSealGeometry } from '../geometry/WaxSealGeometry.js';

export function createGeometryForLOD(type, lodConfig, options = {}) {
  switch (type) {
    case 'card':
      return lodConfig.geometryDetail === 'simple' 
        ? createSimpleCardGeometry(options)
        : createCardGeometry(options);
      
    case 'seal':
      return createWaxSealGeometry({
        ...options,
        morphTargets: lodConfig.sealMorphFrames > 0,
      });
      
    case 'flap':
      return createFlapGeometryForLOD(lodConfig, options);
      
    default:
      return null;
  }
}

function createSimpleCardGeometry(options) {
  return new THREE.BoxGeometry(
    options.width || 2.132,
    options.height || 1.476,
    options.depth || 0.05
  );
}

function createFlapGeometryForLOD(lodConfig, options) {
  // Flap curve segments based on quality
  const segments = lodConfig.flapCurveSegments;
  // This would need integration with EnvelopeGeometry
  return null;
}