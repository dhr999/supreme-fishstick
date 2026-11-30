/**
 * Open Timeline - Master GSAP timeline for envelope opening sequence
 * Choreographs: seal fracture → flap open → card rise → scene fade
 */

import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

// Register CustomEase plugin (free since GSAP 3.x)
gsap.registerPlugin(CustomEase);

/**
 * Create custom eases for realistic motion
 * CustomEase is now free in GSAP 3.x
 */
export function registerCustomEases() {
  // Flap: anticipation → accelerate → overshoot → settle
  if (!CustomEase.get('flapOpen')) {
    CustomEase.create('flapOpen', 
      'M0,0 C0.08,0 0.18,0.02 0.3,0.08 0.45,0.18 0.6,0.4 0.72,0.7 0.8,0.9 0.88,1.02 0.94,1 1,1'
    );
  }

  // Card rise: friction start → accelerate → decelerate at top
  if (!CustomEase.get('cardRise')) {
    CustomEase.create('cardRise',
      'M0,0 C0.15,0 0.28,0.08 0.42,0.22 0.55,0.4 0.68,0.62 0.78,0.8 0.88,0.92 0.95,0.98 1,1'
    );
  }

  // Seal fracture: quick snap
  if (!CustomEase.get('sealSnap')) {
    CustomEase.create('sealSnap',
      'M0,0 C0.2,0 0.4,0.1 0.6,0.3 0.8,0.6 0.9,0.85 1,1'
    );
  }

  // Scene fade: smooth power2 (use built-in)
}

/**
 * Default animation durations
 */
export const DEFAULT_DURATIONS = {
  sealSplit: 0.5,
  flapOpen: 1.4,
  cardRise: 1.0,
  sceneFade: 0.6,
};

/**
 * Create the master opening timeline
 * @param {Object} objects - Three.js objects to animate
 * @param {THREE.Group} objects.envelopeGroup - Main envelope group
 * @param {THREE.Group} objects.flapGroup - Flap group (hinged)
 * @param {THREE.Mesh} objects.flapMesh - Flap mesh (for bend)
 * @param {THREE.Mesh|THREE.Group} objects.seal - Seal mesh or group
 * @param {THREE.Mesh} objects.cardMesh - Card mesh
 * @param {THREE.Camera} objects.camera - Camera
 * @param {Object} options - Animation options
 * @returns {gsap.core.Timeline}
 */
export function createOpenTimeline(objects, options = {}) {
  const {
    durations = DEFAULT_DURATIONS,
    onComplete,
    sealType = 'morph', // 'morph' | 'pieces' | 'simple'
  } = options;

  const { envelopeGroup, flapGroup, flapMesh, seal, cardMesh, camera } = objects;

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    onComplete,
  });

  // ============================================================
  // 1. SEAL FRACTURE
  // ============================================================
  if (sealType === 'morph' && seal.morphTargetInfluences) {
    // Morph target animation (organic fracture)
    tl.to(seal.morphTargetInfluences, {
      0: 0,  // Basis
      1: 1,  // First crack
      duration: durations.sealSplit * 0.6,
      ease: 'sealSnap',
    }, 0);

    tl.to(seal.morphTargetInfluences, {
      1: 0,
      2: 1,  // Visible crack
      duration: durations.sealSplit * 0.4,
      ease: 'power2.in',
    }, durations.sealSplit * 0.5);

    tl.to(seal.morphTargetInfluences, {
      2: 0,
      3: 1,  // Fully broken
      duration: durations.sealSplit * 0.3,
      ease: 'power2.in',
    }, durations.sealSplit * 0.85);

  } else if (sealType === 'pieces' && seal.userData?.pieces) {
    // Pre-fractured pieces falling
    const pieces = seal.userData.pieces;
    pieces.forEach((piece, i) => {
      const angle = (i / pieces.length) * Math.PI * 2;
      const distance = 0.4 + Math.random() * 0.2;
      const rotZ = (Math.random() - 0.5) * 2;

      tl.to(piece.position, {
        x: Math.cos(angle) * distance,
        y: -0.5 - Math.random() * 0.3,
        z: 0.3 + Math.random() * 0.3,
        rotationZ: rotZ,
        duration: durations.sealSplit,
        ease: 'power2.in',
      }, 0);

      // Add subtle rotation on other axes
      tl.to(piece.rotation, {
        x: (Math.random() - 0.5) * 1.5,
        y: (Math.random() - 0.5) * 0.5,
        duration: durations.sealSplit,
        ease: 'power2.in',
      }, 0);
    });

  } else {
    // Simple fallback: two halves separating (original approach)
    if (seal.sealHalfL && seal.sealHalfR) {
      const halfL = seal.sealHalfL;
      const halfR = seal.sealHalfR;
      
      // Reparent to envelope group so they fall straight down
      envelopeGroup.attach(halfL);
      envelopeGroup.attach(halfR);

      tl.to(halfL.position, {
        x: -0.55, y: -0.55, z: 0.6, rotationZ: -1.2,
        duration: durations.sealSplit, ease: 'power2.in',
      }, 0);

      tl.to(halfR.position, {
        x: 0.55, y: -0.55, z: 0.6, rotationZ: 1.2,
        duration: durations.sealSplit, ease: 'power2.in',
      }, 0);
    }
  }

  // ============================================================
  // 2. FLAP OPENS (with secondary bend motion)
  // ============================================================
  const flapStartDelay = durations.sealSplit * 0.4;

  // Main flap rotation
  tl.to(flapGroup.rotation, {
    x: -Math.PI,  // Swing fully open (toward back)
    duration: durations.flapOpen,
    ease: 'flapOpen', // Anticipation → accelerate → overshoot → settle
  }, flapStartDelay);

  // Secondary motion: flap bends slightly as it swings
  if (flapMesh) {
    tl.to(flapMesh.scale, {
      y: 0.97,  // Compress slightly
      duration: durations.flapOpen * 0.4,
      yoyo: true,
      repeat: 1,
      ease: 'power1.inOut',
    }, flapStartDelay + durations.flapOpen * 0.1);

    // Slight twist
    tl.to(flapMesh.rotation, {
      z: 0.02,
      duration: durations.flapOpen * 0.3,
      yoyo: true,
      repeat: 1,
      ease: 'power1.inOut',
    }, flapStartDelay + durations.flapOpen * 0.15);
  }

  // ============================================================
  // 3. CARD RISES (with physics curve + micro-wobble)
  // ============================================================
  const cardStartDelay = durations.sealSplit * 0.75;

  // Main rise
  tl.to(cardMesh.position, {
    y: 0.55,  // Rise above envelope
    z: 0.25,  // Forward slightly
    duration: durations.cardRise,
    ease: 'cardRise', // Friction start → accelerate → decelerate at top
  }, cardStartDelay);

  // Micro-wobble (paper-on-paper friction)
  tl.to(cardMesh.rotation, {
    x: 0.015,
    z: -0.01,
    duration: durations.cardRise * 0.25,
    yoyo: true,
    repeat: 3,
    ease: 'power1.inOut',
  }, cardStartDelay + durations.cardRise * 0.1);

  tl.to(cardMesh.rotation, {
    x: -0.01,
    z: 0.008,
    duration: durations.cardRise * 0.2,
    yoyo: true,
    repeat: 2,
    ease: 'power1.inOut',
  }, cardStartDelay + durations.cardRise * 0.35);

  // ============================================================
  // 4. SCENE FADE OUT (scale down + move down + camera pull back)
  // ============================================================
  const fadeStartDelay = durations.sealSplit + durations.flapOpen * 0.5;

  tl.to(envelopeGroup.scale, {
    x: 0.55, y: 0.55, z: 0.55,
    duration: durations.sceneFade,
    ease: 'power2.inOut',
  }, fadeStartDelay);

  tl.to(envelopeGroup.position, {
    y: -0.7,
    duration: durations.sceneFade,
    ease: 'power2.inOut',
  }, fadeStartDelay);

  tl.to(camera.position, {
    z: 6.8,
    duration: durations.sceneFade,
    ease: 'power2.inOut',
  }, fadeStartDelay);

  // Fade out card too
  tl.to(cardMesh.material, {
    opacity: 0,
    duration: durations.sceneFade * 0.5,
    ease: 'power2.in',
  }, fadeStartDelay + durations.sceneFade * 0.5);

  return tl;
}

/**
 * Create idle animation timeline (floating + breathing)
 * @param {Object} objects
 * @returns {gsap.core.Timeline}
 */
export function createIdleTimeline(objects) {
  const { envelopeGroup } = objects;

  const tl = gsap.timeline({ repeat: -1, yoyo: true });

  // Gentle floating
  tl.to(envelopeGroup.position, {
    y: 0.035,
    duration: 2.5,
    ease: 'sine.inOut',
  });

  // Subtle rotation
  tl.to(envelopeGroup.rotation, {
    z: 0.015,
    duration: 3,
    ease: 'sine.inOut',
  }, 0);

  // Breathing scale
  tl.to(envelopeGroup.scale, {
    x: 1.005, y: 1.005, z: 1.005,
    duration: 4,
    ease: 'sine.inOut',
  }, 0);

  return tl;
}