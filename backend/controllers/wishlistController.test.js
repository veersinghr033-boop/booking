import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Hostel from '../models/Hostel.js';
import User from '../models/User.js';
import {
  addToWishlist,
  getWishlist,
  removeFromWishlist,
} from './wishlistController.js';

const createResponse = () => ({
  statusCode: 200,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('getWishlist preserves deleted and unapproved entries with availability state', async (t) => {
  const activeId = new mongoose.Types.ObjectId();
  const deletedId = new mongoose.Types.ObjectId();
  const user = { wishlist: [activeId, deletedId] };
  const activeHostel = { _id: activeId, name: 'Approved House', status: 'approved' };
  t.mock.method(User, 'findById', () => ({
    select: async () => user,
  }));
  t.mock.method(Hostel, 'find', async () => [activeHostel]);
  const response = createResponse();

  await getWishlist({ user: { _id: 'student-id' } }, response, (error) => {
    throw error;
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body.wishlist, [
    { hostelId: activeId.toString(), hostel: activeHostel, available: true },
    { hostelId: deletedId.toString(), hostel: null, available: false },
  ]);
});

test('addToWishlist ignores hostels that are not approved', async (t) => {
  let userUpdateAttempted = false;
  t.mock.method(Hostel, 'findOne', async () => null);
  t.mock.method(User, 'updateOne', async () => {
    userUpdateAttempted = true;
    return { matchedCount: 1 };
  });
  const response = createResponse();

  await addToWishlist(
    { params: { hostelId: new mongoose.Types.ObjectId().toString() }, user: { _id: 'student-id' } },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 404);
  assert.equal(userUpdateAttempted, false);
});

test('addToWishlist uses a set update to prevent duplicate hostel IDs', async (t) => {
  const hostelId = new mongoose.Types.ObjectId();
  t.mock.method(Hostel, 'findOne', async () => ({ _id: hostelId }));
  let update;
  t.mock.method(User, 'updateOne', async (_filter, updateDocument) => {
    update = updateDocument;
    return { matchedCount: 1 };
  });
  const response = createResponse();

  await addToWishlist(
    { params: { hostelId: hostelId.toString() }, user: { _id: 'student-id' } },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(update.$addToSet.wishlist, hostelId);
});

test('removeFromWishlist pulls only the requested hostel ID', async (t) => {
  const hostelId = new mongoose.Types.ObjectId();
  let update;
  t.mock.method(User, 'updateOne', async (_filter, updateDocument) => {
    update = updateDocument;
    return { matchedCount: 1 };
  });
  const response = createResponse();

  await removeFromWishlist(
    { params: { hostelId: hostelId.toString() }, user: { _id: 'student-id' } },
    response,
    (error) => {
      throw error;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(update.$pull.wishlist.toString(), hostelId.toString());
});
