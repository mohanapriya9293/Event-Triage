import { MongoClient } from 'mongodb';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();
dotenv.config({ path: '.env.development' });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || 'eventtriage';
const staffsCollectionName = process.env.MONGODB_STAFFS_COLLECTION || 'staffs';
const adminUsername = process.env.ADMIN_USERNAME;
const adminPassword = process.env.ADMIN_PASSWORD;

async function verifyAndCreateAdmin() {
  if (!uri) {
    console.error('MONGODB_URI is not set in environment variables');
    process.exit(1);
  }

  if (!adminUsername || !adminPassword) {
    console.error('ADMIN_USERNAME and ADMIN_PASSWORD must be set in environment variables');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');

    const db = client.db(dbName);
    const staffs = db.collection(staffsCollectionName);

    // Check if admin exists
    const existingAdmin = await staffs.findOne({ username: adminUsername });
    console.log('Existing admin:', existingAdmin ? 'Found' : 'Not found');

    if (!existingAdmin) {
      // Create admin user
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await staffs.insertOne({
        username: adminUsername,
        passwordHash,
        role: 'admin',
        isActive: true,
        createdAt: new Date()
      });
      console.log('Created new admin user');
    } else {
      // Reset admin password if needed
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await staffs.updateOne(
        { username: adminUsername },
        { 
          $set: { 
            passwordHash,
            role: 'admin',
            isActive: true,
            updatedAt: new Date()
          } 
        }
      );
      console.log('Reset admin password to:');
      console.log('Username: admin');
      console.log('Password: admin123');
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await client.close();
  }
}

// Run the verification
verifyAndCreateAdmin();