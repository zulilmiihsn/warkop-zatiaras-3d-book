import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

describe('mirror', () => {
  it('belakang mirror true, depan false', () => {
    const src = readFileSync('js/book.js', 'utf8');
    assert.ok(src.includes('THREE.BackSide'));
    assert.ok(src.includes('THREE.FrontSide'));
    assert.match(src, /setTexture\(leaf\.front,\s*toTexture\(renderer,\s*frontPainter,\s*false\)\)/);
    assert.match(src, /setTexture\(leaf\.back,\s*toTexture\(renderer,\s*backPainter,\s*true\)\)/);
  });
});
