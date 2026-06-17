import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.development' });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || 'eventtriage';
const staffsCollectionName = process.env.MONGODB_STAFFS_COLLECTION || 'staffs';

async function initializeAdmin() {
  if (!uri) {
    console.error('MONGODB_URI is not set in environment variables');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db(dbName);
    const staffs = db.collection(staffsCollectionName);

    // Check if admin already exists
    const existingAdmin = await staffs.findOne({ username: 'admin' });
    if (existingAdmin) {
      console.log('Admin user already exists');
      return;
    }

    // Create admin user
    const passwordHash = await bcrypt.hash('admin123', 12);
    await staffs.insertOne({
      username: 'admin',
      passwordHash,
      role: 'admin',
      isActive: true,
      createdAt: new Date()
    });

    console.log('Admin user created successfully');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

// Run the initialization
initializeAdmin();