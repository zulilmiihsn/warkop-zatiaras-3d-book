import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sheetStyle } from '../js/flat.js';
import { FLAT } from '../js/config.js';

describe('flat', () => {
  it('halaman diam tanpa rotasi dan tanpa bayangan', () => {
    const s = sheetStyle(0, 0);
    assert.equal(s.hidden, false);
    assert.equal(s.rotation, 0);
    assert.equal(s.opacity, 1);
    assert.equal(s.shade, 0);
  });

  it('halaman setengah balik miring negatif dan berbayang', () => {
    const s = sheetStyle(0.5, 0);
    assert.equal(s.hidden, false);
    assert.equal(s.rotation, -FLAT.MAX_ROTATION_DEG * 0.5);
    assert.equal(s.opacity, 1);
    assert.equal(s.shade, FLAT.MAX_SHADE * 0.5);
  });

  it('halaman mendekati selesai mulai memudar lalu tersembunyi', () => {
    const midFade = FLAT.FADE_START + (1 - FLAT.FADE_START) / 2;
    const fading = sheetStyle(midFade, 0);
    assert.equal(fading.hidden, false);
    assert.ok(Math.abs(fading.opacity - 0.5) < 1e-9);

    const done = sheetStyle(1, 0);
    assert.equal(done.hidden, true);
  });

  it('halaman di belakang tetap utuh menunggu giliran', () => {
    const next = sheetStyle(0.5, 1);
    assert.equal(next.hidden, false);
    assert.equal(next.rotation, 0);
    assert.equal(next.opacity, 1);
    assert.equal(next.shade, 0);
  });
});
