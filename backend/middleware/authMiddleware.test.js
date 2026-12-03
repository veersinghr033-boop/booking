import test from 'node:test';
import assert from 'node:assert/strict';
import Hostel from '../models/Hostel.js';
import { ensureHostelAdminCanWrite } from './authMiddleware.js';

const createResponse = () => ({
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('blocks writes by hostel admins whose hostel was rejected', async (t) => {
  t.mock.method(Hostel, 'findOne', () => ({
    select: async () => ({ status: 'rejected', rejectionReason: 'Missing documents' }),
  }));
  const response = createResponse();
  let nextCalled = false;

  await ensureHostelAdminCanWrite(
    { user: { _id: 'admin-id', role: 'hosteladmin' } },
    response,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(response.statusCode, 403);
  assert.equal(response.body.rejectionReason, 'Missing documents');
  assert.equal(nextCalled, false);
});

test('allows writes for hostel admins whose hostel is not rejected', async (t) => {
  t.mock.method(Hostel, 'findOne', () => ({
    select: async () => ({ status: 'approved' }),
  }));
  const response = createResponse();
  let nextCalled = false;

  await ensureHostelAdminCanWrite(
    { user: { _id: 'admin-id', role: 'hosteladmin' } },
    response,
    () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
  assert.equal(response.statusCode, 200);
});

test('does not restrict super admins', async (t) => {
  t.mock.method(Hostel, 'findOne', () => {
    throw new Error('Super admins should not need a hostel lookup');
  });
  let nextCalled = false;

  await ensureHostelAdminCanWrite(
    { user: { _id: 'super-admin-id', role: 'superadmin' } },
    createResponse(),
    () => {
      nextCalled = true;
    }
  );

  assert.equal(nextCalled, true);
});
