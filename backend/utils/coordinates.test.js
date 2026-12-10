import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCoordinates } from './coordinates.js';

test('parseCoordinates accepts valid numeric coordinate pairs', () => {
  assert.deepEqual(parseCoordinates('47.6205', '-122.3493'), {
    latitude: 47.6205,
    longitude: -122.3493,
  });
});

test('parseCoordinates permits an unset location but rejects partial and out-of-range values', () => {
  assert.deepEqual(parseCoordinates(undefined, undefined), {
    latitude: null,
    longitude: null,
  });
  assert.equal(parseCoordinates(47.6, null), null);
  assert.equal(parseCoordinates(91, 10), null);
  assert.equal(parseCoordinates(47, 181), null);
});
