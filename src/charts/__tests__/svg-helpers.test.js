/* ==========================================================================
   SVG Helpers Tests - Gradient Append Verification
   ========================================================================== */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  addHeartGradient,
  addRingGradient,
  addGoldGradient,
  addRoseGradient,
  addPathGradient,
} from '../shared/svg-helpers.js';
import { createDefs } from '../../lib/utils.js';

describe('SVG Gradient Helpers', () => {
  let defs;

  beforeEach(() => {
    defs = createDefs();
  });

  describe('addHeartGradient', () => {
    it('appends gradient to defs with default ID', () => {
      const gradient = addHeartGradient(defs);
      
      expect(gradient).toBeDefined();
      expect(gradient.id).toBe('heart-gradient');
      expect(gradient.tagName).toBe('linearGradient');
      expect(defs.contains(gradient)).toBe(true);
      expect(defs.querySelector('#heart-gradient')).toBe(gradient);
    });

    it('appends gradient to defs with custom ID', () => {
      const gradient = addHeartGradient(defs, 'custom-heart-gradient');
      
      expect(gradient.id).toBe('custom-heart-gradient');
      expect(defs.contains(gradient)).toBe(true);
      expect(defs.querySelector('#custom-heart-gradient')).toBe(gradient);
    });

    it('creates gradient with correct stop colors', () => {
      const gradient = addHeartGradient(defs);
      const stops = gradient.querySelectorAll('stop');
      
      expect(stops).toHaveLength(3);
      expect(stops[0].getAttribute('offset')).toBe('0%');
      expect(stops[0].getAttribute('stop-color')).toBe('var(--color-primary-400)');
      expect(stops[1].getAttribute('offset')).toBe('50%');
      expect(stops[1].getAttribute('stop-color')).toBe('var(--color-primary-500)');
      expect(stops[2].getAttribute('offset')).toBe('100%');
      expect(stops[2].getAttribute('stop-color')).toBe('var(--color-primary-600)');
    });
  });

  describe('addRingGradient', () => {
    it('appends gradient to defs with provided ID', () => {
      const gradient = addRingGradient(defs, 'ring-gradient-1', '#ff0000', '#00ff00');
      
      expect(gradient).toBeDefined();
      expect(gradient.id).toBe('ring-gradient-1');
      expect(gradient.tagName).toBe('linearGradient');
      expect(defs.contains(gradient)).toBe(true);
      expect(defs.querySelector('#ring-gradient-1')).toBe(gradient);
    });

    it('creates gradient with correct custom colors', () => {
      const gradient = addRingGradient(defs, 'test-ring', '#abc123', '#def456');
      const stops = gradient.querySelectorAll('stop');
      
      expect(stops).toHaveLength(2);
      expect(stops[0].getAttribute('stop-color')).toBe('#abc123');
      expect(stops[1].getAttribute('stop-color')).toBe('#def456');
    });
  });

  describe('addGoldGradient', () => {
    it('appends gradient to defs with default ID', () => {
      const gradient = addGoldGradient(defs);
      
      expect(gradient).toBeDefined();
      expect(gradient.id).toBe('gold-gradient');
      expect(gradient.tagName).toBe('linearGradient');
      expect(defs.contains(gradient)).toBe(true);
      expect(defs.querySelector('#gold-gradient')).toBe(gradient);
    });

    it('appends gradient to defs with custom ID', () => {
      const gradient = addGoldGradient(defs, 'my-gold-gradient');
      
      expect(gradient.id).toBe('my-gold-gradient');
      expect(defs.contains(gradient)).toBe(true);
    });

    it('creates gradient with correct gold stop colors', () => {
      const gradient = addGoldGradient(defs);
      const stops = gradient.querySelectorAll('stop');
      
      expect(stops).toHaveLength(3);
      expect(stops[0].getAttribute('stop-color')).toBe('#f5d742');
      expect(stops[1].getAttribute('stop-color')).toBe('#d4af37');
      expect(stops[2].getAttribute('stop-color')).toBe('#c9a84c');
    });
  });

  describe('addRoseGradient', () => {
    it('appends gradient to defs with default ID', () => {
      const gradient = addRoseGradient(defs);
      
      expect(gradient).toBeDefined();
      expect(gradient.id).toBe('rose-gradient');
      expect(gradient.tagName).toBe('linearGradient');
      expect(defs.contains(gradient)).toBe(true);
      expect(defs.querySelector('#rose-gradient')).toBe(gradient);
    });

    it('appends gradient to defs with custom ID', () => {
      const gradient = addRoseGradient(defs, 'custom-rose');
      
      expect(gradient.id).toBe('custom-rose');
      expect(defs.contains(gradient)).toBe(true);
    });

    it('creates gradient with correct rose stop colors', () => {
      const gradient = addRoseGradient(defs);
      const stops = gradient.querySelectorAll('stop');
      
      expect(stops).toHaveLength(3);
      expect(stops[0].getAttribute('stop-color')).toBe('#f8c8cc');
      expect(stops[1].getAttribute('stop-color')).toBe('#e8b4b8');
      expect(stops[2].getAttribute('stop-color')).toBe('#d89aa0');
    });
  });

  describe('addPathGradient', () => {
    it('appends gradient to defs with default ID', () => {
      const gradient = addPathGradient(defs);
      
      expect(gradient).toBeDefined();
      expect(gradient.id).toBe('path-gradient');
      expect(gradient.tagName).toBe('linearGradient');
      expect(defs.contains(gradient)).toBe(true);
      expect(defs.querySelector('#path-gradient')).toBe(gradient);
    });

    it('appends gradient to defs with custom ID', () => {
      const gradient = addPathGradient(defs, 'my-path-gradient');
      
      expect(gradient.id).toBe('my-path-gradient');
      expect(defs.contains(gradient)).toBe(true);
    });

    it('creates gradient with correct path stop colors and opacity', () => {
      const gradient = addPathGradient(defs);
      const stops = gradient.querySelectorAll('stop');
      
      expect(stops).toHaveLength(3);
      expect(stops[0].getAttribute('stop-color')).toBe('var(--color-secondary-300)');
      expect(stops[0].getAttribute('stop-opacity')).toBe('0.5');
      expect(stops[1].getAttribute('stop-color')).toBe('var(--color-primary-400)');
      expect(stops[1].getAttribute('stop-opacity')).toBe('0.8');
      expect(stops[2].getAttribute('stop-color')).toBe('var(--color-primary-500)');
      expect(stops[2].getAttribute('stop-opacity')).toBe('1');
    });
  });

  describe('Gradient isolation', () => {
    it('each gradient call creates a separate gradient element', () => {
      const g1 = addHeartGradient(defs, 'gradient-1');
      const g2 = addHeartGradient(defs, 'gradient-2');
      const g3 = addRingGradient(defs, 'gradient-3', '#fff', '#000');
      
      expect(defs.querySelectorAll('linearGradient')).toHaveLength(3);
      expect(g1).not.toBe(g2);
      expect(g2).not.toBe(g3);
      expect(g1).not.toBe(g3);
    });

    it('gradients are direct children of defs', () => {
      const gradient = addHeartGradient(defs);
      
      expect(gradient.parentElement).toBe(defs);
    });
  });
});