import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import dns from 'dns';

const DATABASE_NAME = 'hostel';

// Fix for Windows querySrv ECONNREFUSED with Node.js DNS resolver
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Ignore if not permitted
}

let memoryServer = null;
let cachedPromise = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const mongoUri = process.env.MONGO_URI;

  // Check if real Atlas / external URI is provided
  const isAtlasOrExternal = mongoUri && 
    !mongoUri.includes('username:password') && 
    !mongoUri.includes('admin:admin123') &&
    (mongoUri.startsWith('mongodb+srv://') || mongoUri.startsWith('mongodb://'));

  if (isAtlasOrExternal) {
    try {
      console.log('🔄 Connecting to MongoDB Atlas...');
      cachedPromise = mongoose.connect(mongoUri, {
        dbName: DATABASE_NAME,
        serverSelectionTimeoutMS: 5000,
      });
      const conn = await cachedPromise;
      console.log(`✅ MongoDB Atlas Connected: ${conn.connection.host}`);
      return conn;
    } catch (atlasError) {
      cachedPromise = null;
      console.warn(`⚠️ Could not connect to configured MongoDB Atlas (${atlasError.message}).`);
      console.log('🔄 Falling back to embedded in-memory MongoDB database for development...');
    }
  }

  // Fallback to MongoMemoryServer
  try {
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: DATABASE_NAME
      }
    });
    const memoryUri = memoryServer.getUri();
    cachedPromise = mongoose.connect(memoryUri);
    const conn = await cachedPromise;
    console.log(`✅ MongoDB In-Memory Server Connected: ${memoryUri}`);
    console.log(`💡 Note: To use MongoDB Atlas, set MONGO_URI in backend/.env with your cluster credentials.`);
    return conn;
  } catch (memError) {
    cachedPromise = null;
    console.error('❌ Failed to connect to MongoDB:', memError.message);
    process.exit(1);
  }
};

export const closeDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
  }
};
