// server/db.js
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

// Load environment variables in correct order
dotenv.config({ path: process.env.NODE_ENV === 'development' ? '.env.development' : '.env' });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || 'eventtriage';
const submissionsCollectionName = process.env.MONGODB_SUBMISSIONS_COLLECTION || 'submissions';
const staffsCollectionName = process.env.MONGODB_STAFFS_COLLECTION || 'staffs';

// Validate MongoDB connection string
if (!uri || !uri.includes('mongodb://')) {
  throw new Error('Invalid MONGODB_URI configuration. Please check your .env file.');
}

if (!uri) {
  throw new Error('MONGODB_URI is not set in environment variables');
}

// MongoDB connection options for Azure Cosmos DB with MongoDB API
const mongoOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 15000,
  socketTimeoutMS: 60000,
  connectTimeoutMS: 15000,
  retryWrites: false,
  retryReads: false,
  ssl: true,
  tlsAllowInvalidCertificates: true,
  directConnection: true
};

let client;
let db;
let submissions;
let staffs;
let isConnected = false;

async function setupIndexes() {
  try {
    const existing = await submissions.indexes();
    const hasAnyUniqueIdIndex = existing.some(ix =>
      Array.isArray(ix.key) ? ix.key.some(k => k[0] === 'uniqueId') : ix.key?.uniqueId
    );

    if (!hasAnyUniqueIdIndex) {
      try {
        await submissions.createIndex(
          { uniqueId: 1 },
          { name: 'ux_uniqueId', unique: true }
        );
      } catch (e) {
        if (e?.code === 67 || e?.codeName === 'CannotCreateIndex') {
          await submissions.createIndex({ uniqueId: 1 }, { name: 'ix_uniqueId' });
        } else if (e?.code !== 85 && e?.codeName !== 'IndexOptionsConflict') {
          throw e;
        }
      }
    }

    // Helpful secondary indexes
    await Promise.all([
      safeCreateIndex(submissions, { email: 1 }, 'ix_email'),
      safeCreateIndex(submissions, { name: 1 }, 'ix_name'),
      safeCreateIndex(submissions, { createdAt: -1 }, 'ix_createdAt_desc'),
      safeCreateIndex(submissions, { 'visits.booth': 1 }, 'ix_visits_booth'),
      safeCreateIndex(submissions, { 'notes.booth': 1, createdAt: -1 }, 'ix_notes_booth_created')
    ]);
  } catch (error) {
    // Continue even if index creation fails
  }
}

export async function connectMongo() {
  try {
    // Close existing client if it exists
    if (client) {
      try {
        await client.close();
      } catch (closeError) {
        // Ignore close errors and continue
      }
      client = null;
      db = null;
      submissions = null;
      staffs = null;
      isConnected = false;
    }

    client = new MongoClient(uri, mongoOptions);
    
    // Connect with timeout
    const connectPromise = client.connect();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Connection timeout')), 15000)
    );
    
    await Promise.race([connectPromise, timeoutPromise]);
    
    // Initialize database and verify connection
    db = client.db(dbName);
    
    // Test database connection with a simple command
    await db.command({ ping: 1 });

    // Initialize collections
    submissions = db.collection(submissionsCollectionName);
    staffs = db.collection(staffsCollectionName);

    // Verify collections exist
    const collections = await db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
    if (!collectionNames.includes(submissionsCollectionName)) {
      await db.createCollection(submissionsCollectionName);
    }
    
    if (!collectionNames.includes(staffsCollectionName)) {
      await db.createCollection(staffsCollectionName);
    }

    // Set up connection monitoring
    client.on('close', () => {
      isConnected = false;
    });

    client.on('error', () => {
      isConnected = false;
    });

    // Set up indexes in the background
    await setupIndexes();

    isConnected = true;
    return { client, db, submissions, staffs };
  } catch (error) {
    isConnected = false;
    throw new Error('Database connection failed: ' + error.message);
  }
}

async function safeCreateIndex(coll, key, name, options = {}) {
  try {
    await coll.createIndex(key, { name, ...options });
  } catch (e) {
    if (e?.code === 85 || e?.codeName === 'IndexOptionsConflict') {
      // Index exists with different options - continue
    } else {
      // Failed to create index - continue
    }
  }
}

export function getCollections() {
  if (!isConnected || !db) {
    throw new Error('Database is not connected');
  }
  return { db, submissions, staffs };
}

export function checkConnection() {
  return isConnected && db !== null;
}