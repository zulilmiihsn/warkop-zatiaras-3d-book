import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BOOK, IMAGE_FILES, IMAGE_INDEX, ZOOM, PHYSICS, CAMERA, FLAT } from '../js/config.js';

describe('config', () => {
  it('4 daun, dimensi terkunci', () => {
    assert.equal(BOOK.LEAF_COUNT, 4);
    assert.equal(BOOK.PAGE_WIDTH, 2.83);
    assert.equal(BOOK.PAGE_HEIGHT, 4);
    assert.equal(BOOK.SEGMENTS, 40);
  });

  it('8 gambar, urutan fullscreen 7 halaman tanpa halaman logo penutup', () => {
    assert.equal(IMAGE_FILES.length, 8);
    assert.equal(IMAGE_INDEX.COVER_FRONT, 5);
    assert.equal(IMAGE_INDEX.COVER_BACK, 6);
    assert.ok(IMAGE_FILES.every((f) => f.startsWith('assets/img-')));
    assert.equal(FLAT.ORDER.length, IMAGE_FILES.length - 1);
    assert.equal(new Set(FLAT.ORDER).size, FLAT.ORDER.length);
    assert.equal(FLAT.ORDER[0], IMAGE_INDEX.COVER_FRONT);
    assert.equal(FLAT.ORDER.at(-1), IMAGE_INDEX.COVER_BACK);
    assert.ok(!FLAT.ORDER.includes(IMAGE_INDEX.INNER_LAST));
    assert.equal(FLAT.COVER_FIT[IMAGE_INDEX.COVER_FRONT], undefined);
    assert.ok(FLAT.COVER_FIT[IMAGE_INDEX.COVER_BACK].shiftPct > 0);
  });

  it('zoom, fisika, kamera, dan mode datar valid', () => {
    assert.ok(ZOOM.MIN >= 1 && ZOOM.MAX > 1);
    assert.ok(PHYSICS.SPRING > 0 && PHYSICS.DAMPING > 0);
    assert.equal(CAMERA.FOV, 35);
    assert.ok(FLAT.MAX_ROTATION_DEG > 90 && FLAT.FADE_START > 0 && FLAT.FADE_START < 1);
  });
});
