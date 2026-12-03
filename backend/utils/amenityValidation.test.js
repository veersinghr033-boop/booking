import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getUnlistedAmenities,
  parseAmenities,
  preserveAssignedAmenities,
} from './amenityValidation.js';

test('parses room amenities from arrays or JSON strings', () => {
  assert.deepEqual(parseAmenities([' WiFi ', 'Air Conditioning']), ['WiFi', 'Air Conditioning']);
  assert.deepEqual(parseAmenities('["WiFi"]'), ['WiFi']);
});

test('identifies room amenities not listed by the hostel', () => {
  assert.deepEqual(
    getUnlistedAmenities(['WiFi', 'Balcony'], ['wifi', 'CCTV']),
    ['Balcony']
  );
});

test('preserves room-assigned amenities when updating hostel amenities', () => {
  assert.deepEqual(
    preserveAssignedAmenities(['WiFi', 'CCTV'], ['wifi', 'Balcony', 'cctv']),
    {
      amenities: ['WiFi', 'CCTV', 'Balcony'],
      preservedAmenities: ['Balcony'],
    }
  );
});
