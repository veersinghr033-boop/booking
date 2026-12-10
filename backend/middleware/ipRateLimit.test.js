import test from 'node:test';
import assert from 'node:assert/strict';
import { createIpRateLimit } from './ipRateLimit.js';

const createResponse = () => ({
  statusCode: 200,
  headers: {},
  body: null,
  set(name, value) {
    this.headers[name] = value;
    return this;
  },
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('IP rate limiter allows five requests and rejects the sixth within the window', () => {
  const rateLimit = createIpRateLimit({ limit: 5, windowMs: 15 * 60 * 1000 });
  let allowedRequests = 0;

  for (let requestNumber = 1; requestNumber <= 6; requestNumber += 1) {
    const response = createResponse();
    let nextCalled = false;
    rateLimit({ ip: '192.0.2.10' }, response, () => {
      nextCalled = true;
      allowedRequests += 1;
    });

    if (requestNumber <= 5) {
      assert.equal(nextCalled, true);
    } else {
      assert.equal(nextCalled, false);
      assert.equal(response.statusCode, 429);
      assert.ok(Number(response.headers['Retry-After']) > 0);
    }
  }

  assert.equal(allowedRequests, 5);
});
