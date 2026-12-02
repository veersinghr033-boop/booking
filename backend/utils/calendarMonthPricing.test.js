import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCalendarMonthPrice,
  countCalendarNights,
} from './calendarMonthPricing.js';

test('charges exactly one monthly rate for a full calendar month', () => {
  assert.equal(calculateCalendarMonthPrice(11000, '2026-01-01', 31), 11000);
  assert.equal(calculateCalendarMonthPrice(11000, '2026-02-01', 28), 11000);
  assert.equal(calculateCalendarMonthPrice(11000, '2024-02-01', 29), 11000);
});

test('prorates each night using the length of its calendar month', () => {
  const expected = (2 * 11000) / 31 + 11000 / 28;

  assert.equal(
    calculateCalendarMonthPrice(11000, '2026-01-30', 3),
    Math.round(expected * 100) / 100
  );
});

test('counts calendar nights from date values that include timezone offsets', () => {
  assert.equal(countCalendarNights('2026-03-07T00:00:00-08:00', '2026-03-09T00:00:00-07:00'), 2);
});
