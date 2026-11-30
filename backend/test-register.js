import dotenv from 'dotenv';
dotenv.config();

import { connectDB, closeDB } from './config/db.js';
import User from './models/User.js';
import bcrypt from 'bcryptjs';

async function testRegister() {
  await connectDB();
  const testEmail = `testuser_${Date.now()}@example.com`;
  const user = await User.create({
    name: 'New Registered User',
    email: testEmail,
    password: 'Password@123',
    role: 'student',
    phone: '+91 99999 88888',
    college: 'Test University',
  });
  console.log('✅ Registration successful! Created user:', user.name, user.email, user._id);
  
  // Clean up
  await User.findByIdAndDelete(user._id);
  console.log('✅ Cleaned up test user.');
  await closeDB();
}

testRegister().catch(err => {
  console.error('❌ Registration test error:', err);
  process.exit(1);
});
