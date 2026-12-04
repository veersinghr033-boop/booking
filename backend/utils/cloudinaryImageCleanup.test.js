import test from 'node:test';
import assert from 'node:assert/strict';
import { getManagedPublicId } from './cloudinaryImageCleanup.js';

test('extracts managed Cloudinary public IDs from uploaded image URLs', () => {
  assert.equal(
    getManagedPublicId(
      'https://res.cloudinary.com/test-cloud/image/upload/v123/hostel-booking/image-hash.webp',
      'test-cloud'
    ),
    'hostel-booking/image-hash'
  );
});

test('does not treat external image URLs as managed Cloudinary assets', () => {
  assert.equal(
    getManagedPublicId('https://images.example.com/hostel-booking/image.webp', 'test-cloud'),
    null
  );
});
