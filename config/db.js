import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const ATLAS_DEFAULT_URI = 'mongodb+srv://sasidon2004_db_user:GMovRTtcb1ZnDwyi@cluster0.djhsqvk.mongodb.net/inventory_db?retryWrites=true&w=majority';
const MONGODB_URI = process.env.MONGODB_URI || ATLAS_DEFAULT_URI;

let connectionPromise = null;

export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    await connectionPromise;
    return mongoose.connection;
  }

  try {
    const opts = {
      bufferCommands: true,
      serverSelectionTimeoutMS: 10000
    };

    console.log('[MongoDB Atlas] Connecting to Cloud Database...');
    connectionPromise = mongoose.connect(MONGODB_URI, opts);
    await connectionPromise;
    console.log('[MongoDB Atlas] Connected successfully to Cloud Database!');
    return mongoose.connection;
  } catch (error) {
    connectionPromise = null;
    console.error('[MongoDB Atlas] Connection error:', error.message);
    throw error;
  }
}
