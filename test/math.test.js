import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { clamp, smoothstep, easeOutCubic, resolveSwipe } from '../js/math.js';

describe('math', () => {
  it('clamp menjaga batas atas dan bawah', () => {
    assert.equal(clamp(9, 0, 4), 4);
    assert.equal(clamp(-2, 0, 4), 0);
    assert.equal(clamp(2.5, 0, 4), 2.5);
  });

  it('smoothstep dan easeOutCubic di ujung dan tengah', () => {
    assert.equal(smoothstep(0), 0);
    assert.equal(smoothstep(0.5), 0.5);
    assert.equal(smoothstep(1), 1);
    assert.equal(easeOutCubic(0), 0);
    assert.equal(easeOutCubic(1), 1);
    assert.ok(easeOutCubic(0.5) > 0.5);
  });

  it('resolveSwipe memilih halaman berdasar jarak, kecepatan, dan batas', () => {
    const opts = { minDistance: 0.25, minVelocity: 0.4, max: 7 };
    assert.equal(resolveSwipe({ ...opts, start: 2, moved: 0.3, velocity: 0 }), 3);
    assert.equal(resolveSwipe({ ...opts, start: 2, moved: -0.3, velocity: 0 }), 1);
    assert.equal(resolveSwipe({ ...opts, start: 2, moved: 0.05, velocity: -0.6 }), 3);
    assert.equal(resolveSwipe({ ...opts, start: 2, moved: -0.05, velocity: 0.6 }), 1);
    assert.equal(resolveSwipe({ ...opts, start: 2, moved: 0.1, velocity: -0.1 }), 2);
    assert.equal(resolveSwipe({ ...opts, start: 0, moved: -0.8, velocity: 0.9 }), 0);
    assert.equal(resolveSwipe({ ...opts, start: 7, moved: 0.8, velocity: -0.9 }), 7);
  });
});
