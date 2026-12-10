import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createState, goPage, setZoom, clampPan, zoomBy, resetView } from '../js/controls.js';
import { BOOK, ZOOM } from '../js/config.js';

describe('controls', () => {
  it('pindah halaman bingkai ulang, mentok tidak reset', () => {
    const s = createState();
    setZoom(s, 2);
    s.panTargetX = 1;
    goPage(s, 1);
    assert.equal(s.target, 1);
    assert.equal(s.zoomTarget, 1);
    assert.equal(s.panTargetX, 0);
    setZoom(s, 2);
    goPage(s, 99);
    assert.equal(s.target, BOOK.LEAF_COUNT);
    assert.equal(s.zoomTarget, 1);
    setZoom(s, 2);
    goPage(s, 1);
    assert.equal(s.target, BOOK.LEAF_COUNT);
    assert.equal(s.zoomTarget, 2);
  });

  it('zoom kejepit, zoomBy ikut jepit pan, reset pulang', () => {
    const s = createState();
    setZoom(s, 99);
    assert.equal(s.zoomTarget, ZOOM.MAX);
    s.panTargetX = 99;
    clampPan(s);
    assert.ok(Number.isFinite(s.panTargetX) && s.panTargetX < 99);
    zoomBy(s, 0.01);
    assert.equal(s.zoomTarget, ZOOM.MIN);
    assert.equal(s.panTargetX, 0);
    resetView(s);
    assert.equal(s.zoomTarget, 1);
    assert.equal(s.panTargetZ, 0);
  });
});
