import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pencilSignature } from '../dist/pencil.js';

test('each of the 4,000 weeks has a stable, subtly varied pencil signature', () => {
  const signatures = new Set();
  const textures = new Set();
  const directions = Array.from({ length: 4000 }, (_, week) => {
    const signature = pencilSignature(week);
    assert.deepEqual(signature, pencilSignature(week));
    assert(Math.abs(signature.tilt) <= 5);
    assert(signature.mask.startsWith('url("data:image/svg+xml,'));
    textures.add(signature.mask);
    signatures.add(signature.mask + signature.tilt);
    return signature.tilt;
  });
  assert.equal(signatures.size, 4000);
  assert.equal(textures.size, 48);
  assert(directions.some(tilt => tilt < 0) && directions.some(tilt => tilt > 0));
});
