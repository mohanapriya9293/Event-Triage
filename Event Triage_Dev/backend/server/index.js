import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { connectMongo, getCollections } from './db.js';
import { ObjectId } from 'mongodb';

// Load environment configuration
dotenv.config({ path: process.env.NODE_ENV === 'development' ? '.env.development' : '.env' });

// Constants
const PORT = process.env.PORT || 5178;
const ENTRY_TYPE = {
  QUESTIONNAIRE: 'questionnaire',
  DIRECT: 'direct'
};

// Helper function to generate unique attendee ID
async function generateUniqueId() {
  const { submissions } = getCollections();
  const today = new Date();
  const prefix = 'JL-' + today.getDate().toString().padStart(2, '0');

  // Find the highest number for today's prefix
  const lastAttendee = await submissions
    .find({ uniqueId: new RegExp('^' + prefix) })
    .sort({ uniqueId: -1 })
    .limit(1)
    .toArray();

  if (lastAttendee.length === 0) {
    return `${prefix}-001`;
  }

  const lastNumber = parseInt(lastAttendee[0].uniqueId.split('-')[2]) || 0;
  const newNumber = (lastNumber + 1).toString().padStart(3, '0');
  return `${prefix}-${newNumber}`;
}

// Helper function to get booth name from booth number
function getBoothName(boothNumber) {
  const BoothEnum = {
    1: 'Booth 1: Winning Work & Customer Management',
    2: 'Booth 2: Field Operations & Scheduling',
    3: 'Booth 3: Compliance, Reporting & Insights',
    4: 'Booth 4: Safety & Risk Management',
    5: 'Booth 5: Knowledge & Support Bar',
    6: 'Booth 6: Systems Integration & AI Innovation Zone'
  };
  return BoothEnum[boothNumber] || `Booth ${boothNumber}`;
}

const ATTENDANCE_REASONS = {
  discuss_issue: 'Discuss a specific issue',
  meet_csm: 'Meet my Customer Success Manager',
  networking: 'Networking',
  learn_features: 'Learn about new features',
  explore_solutions: 'Explore solutions'
};

// Initialize Express app
const app = express();

// Basic middleware setup
app.use(cors({ 
  origin: process.env.FRONTEND_URL?.split(',') || '*', 
  credentials: true 
}));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// Auth endpoints
// Create Account endpoint
app.post('/api/auth/create-account', async (req, res) => {
  try {
    const { username, password, email } = req.body;
    if (!username || !password || !email) {
      return res.status(400).json({ error: 'Username, password and email are required' });
    }

    const { staffs } = getCollections();
    
    // Check if username already exists
    const existingUser = await staffs.findOne({ 
      username: username.trim().toLowerCase() 
    });

    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create new user with admin role
    const newUser = {
      username: username.trim().toLowerCase(),
      passwordHash,
      email: email.trim().toLowerCase(),
      role: 'admin',
      isActive: true,
      createdAt: new Date()
    };

    await staffs.insertOne(newUser);
    
    res.json({ success: true, message: 'Account created successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create account', details: error.message });
  }
});

// Request Password Reset endpoint
app.post('/api/auth/request-reset', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const { staffs } = getCollections();
    
    // Find user by email
    const user = await staffs.findOne({ 
      email: email.trim().toLowerCase(),
      isActive: true 
    });

    if (!user) {
      // For security, don't reveal whether email exists
      return res.json({ success: true, message: 'If the email exists, a reset link will be sent' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 3600000); // 1 hour

    // Store reset token and expiry
    await staffs.updateOne(
      { _id: user._id },
      { 
        $set: { 
          resetToken,
          resetExpires,
        } 
      }
    );

    // TODO: Implement email sending
    // For now, we'll return the token in the response (in production, this should be sent via email)
    res.json({ 
      success: true, 
      message: 'Reset instructions sent',
      debug: { resetToken } // Remove this in production
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to process reset request', details: error.message });
  }
});

// Reset Password endpoint
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    const { staffs } = getCollections();
    
    // Find user by reset token and check expiry
    const user = await staffs.findOne({ 
      resetToken: token,
      resetExpires: { $gt: new Date() },
      isActive: true
    });

    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    // Update password and clear reset token
    await staffs.updateOne(
      { _id: user._id },
      { 
        $set: { passwordHash },
        $unset: { resetToken: "", resetExpires: "" }
      }
    );

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reset password', details: error.message });
  }
});



// Booth login endpoint
app.post('/api/secure/booth-login', async (req, res) => {
  try {
    const { username, password, boothId, staffName } = req.body;
    if (!username || !password || !boothId || !staffName) {
      return res.status(400).json({ error: 'Username, password, booth ID and staff name are required' });
    }

    const { staffs } = getCollections();
    
    // Find staff member in database (no role restriction)
    const staff = await staffs.findOne({ 
      username: String(username).trim().toLowerCase(),
      isActive: { $ne: false }
    });

    if (!staff) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const isValid = await bcrypt.compare(password, staff.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate booth-specific token
    const payload = {
      sub: String(staff._id),
      id: String(staff._id),
      username: staff.username,
      role: 'booth',
      boothId: boothId
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
    
    res.json({ 
      success: true,
      token,
      user: {
        ...payload,
        isAdmin: false
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed', details: error.message });
  }
});

// Secure endpoint for booth staff to view attendees


app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const { staffs } = getCollections();
    // Find user in database by username, ensuring active status
    const staff = await staffs.findOne({ 
      username: String(username).trim().toLowerCase(), 
      isActive: { $ne: false } 
    });

    if (!staff) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password using bcrypt
    let isValid = false;
    if (staff.passwordHash) {
      isValid = await bcrypt.compare(password, staff.passwordHash);
    }

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token with user info from database
    const payload = {
      sub: String(staff._id),
      id: String(staff._id),
      role: staff.role || 'booth',
      username: staff.username,
      boothId: staff.boothId || null
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '8h' });
    res.json({ 
      token, 
      user: {
        ...payload,
        isAdmin: staff.role === 'admin'
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Login failed', details: error.message });
  }
});

// Global error handler for JSON parsing
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON in request', details: err.message });
  }
  next(err);
});

// Authentication middleware
const requireBoothAuth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) throw new Error('No token provided');
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.role !== 'booth') {
      return res.status(403).json({ error: 'Forbidden - Booth role required' });
    }
    
    req.user = {
      ...decoded,
      isAdmin: false
    };
    next();
  } catch (err) {
    res.status(401).json({ error: 'Authentication failed', details: err.message });
  }
};

const requireAuth = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      throw new Error('No token provided');
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      ...decoded,
      isAdmin: decoded.role === 'admin'
    };
    next();
  } catch (error) {
    res.status(401).json({ error: 'Authentication failed', details: error.message });
  }
};

const requireRole = (roles) => {
  // Convert single role to array for consistency
  const allowedRoles = Array.isArray(roles) ? roles : [roles];
  
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication failed' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden - Insufficient permissions' });
    }
    next();
  };
};

// Database check middleware
const checkDbConnection = async (req, res, next) => {
  try {
    const { db } = getCollections();
    await db.command({ ping: 1 });
    next();
  } catch (error) {
    try {
      await initDb();
      next();
    } catch (reconnectError) {
      return res.status(503).json({ 
        ok: false, 
        error: 'Database service unavailable',
        message: 'Server is experiencing database connectivity issues'
      });
    }
  }
};

// Change password endpoint
app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    const { staffs } = getCollections();
    
    // Find user
    const user = await staffs.findOne({ 
      username: req.user.username,
      isActive: { $ne: false }
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Update password
    await staffs.updateOne(
      { username: req.user.username },
      { $set: { passwordHash: newPasswordHash } }
    );

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to change password', details: error.message });
  }
});

// Route handlers
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Get attendance reasons
app.get('/api/attendance-reasons', (req, res) => {
  res.json({ ok: true, data: ATTENDANCE_REASONS });
});

// Get entry types
app.get('/api/reports/entry-types', requireAuth, (req, res) => {
  res.json({ ok: true, data: ENTRY_TYPE });
});

// Get triage data with pagination
app.get('/api/triage', requireAuth, checkDbConnection, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { q } = req.query;

    const { submissions } = getCollections();

    // Build search query if search term provided
    let query = {};
    if (q && q.trim()) {
      query = {
        $or: [
          { uniqueId: { $regex: q.trim(), $options: 'i' } },
          { name: { $regex: q.trim(), $options: 'i' } },
          { email: { $regex: q.trim(), $options: 'i' } },
          { company: { $regex: q.trim(), $options: 'i' } }
        ]
      };
    }

    // Get total count for pagination
    const total = await submissions.countDocuments(query);

    // Get paginated submissions
    const docs = await submissions
      .find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    res.json({
      ok: true,
      data: docs,
      pagination: {
        current: page,
        total,
        perPage: limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/triage', async (req, res) => {
  try {
    const { submissions } = getCollections();

    // Handle initial registration from welcome form
    if (req.body.attendee) {
      const attendee = {
        name: req.body.attendee.name,
        email: req.body.attendee.email,
        company: req.body.attendee.company || '',
        role: req.body.attendee.role,
        consent: req.body.attendee.consent ?? true,
        createdAt: new Date(),
        entryType: ENTRY_TYPE.QUESTIONNAIRE,
        userAgent: req.body.userAgent
      };

      // Generate uniqueId for new attendee
      attendee.uniqueId = await generateUniqueId();
      
      // Insert new attendee record
      const result = await submissions.insertOne(attendee);
      
      return res.json({
        ok: true,
        data: {
          id: result.insertedId,
          uniqueId: attendee.uniqueId,
          ...attendee
        }
      });
    }

    // Handle questionnaire submission
    if (req.body.uniqueId) {
      const { uniqueId, ...updateData } = req.body;
      
      // Update existing record
      await submissions.updateOne(
        { uniqueId },
        { 
          $set: {
            ...updateData,
            updatedAt: new Date()
          }
        }
      );

      return res.json({ ok: true });
    }

    throw new Error('Invalid request format');
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Get all attendees
// Get all attendees
// Public endpoint for adding attendees (welcome screen)
app.post('/api/attendees', async (req, res) => {
  try {
    // Add this line FIRST inside the handler
    const { name, email, company, role, booth, staff, entryType, result } = req.body;
    const now = new Date();
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const { submissions } = getCollections();
    
    // Check for duplicate email
    const existing = await submissions.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // Generate unique ID
    const uniqueId = await generateUniqueId();

    // Build result object with booth info
    let resultObj = {};
    if (result && typeof result === 'object') {
      // Use provided result if it exists
      resultObj = result;
    } else if (booth) {
      // Build result from booth if not provided
      const boothObj = { id: booth, name: getBoothName(booth) };
      resultObj = {
        booths: [boothObj],
        primaryBooth: booth,
        message: "Based on your operations profile and selected interests, we recommend …",
        meta: { updatedAt: now.toISOString() }
      };
    }

    const attendee = {
      uniqueId,
      name,
      email,
      company: company || '',
      role: role || 'Other',
      booth: booth || '',
      staff: staff || '',
      entryType: entryType || 'admin',
      result: resultObj,
      createdAt: now,
      visits: [],
      notes: []
    };

    await submissions.insertOne(attendee);
    res.json({ success: true, attendee });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add attendee', details: error.message });
  }
});

// Get attendee visits
app.get('/api/attendees/:uniqueId/visits', requireAuth, requireRole(['admin', 'booth']), async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { submissions } = getCollections();
    
    const attendee = await submissions.findOne(
      { uniqueId: uniqueId.toUpperCase() },
      { projection: { visits: 1 } }
    );
    
    if (!attendee) {
      return res.status(404).json({ error: 'Attendee not found' });
    }

    res.json({ success: true, data: attendee.visits || [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get visits', details: error.message });
  }
});

// Protected endpoint for staff to add visits
app.post('/api/attendees/:uniqueId/visit', requireAuth, requireRole(['admin', 'booth']), async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { booth, staff } = req.body;

    if (!booth) return res.status(400).json({ error: 'Booth is required' });

    const { submissions } = getCollections();
    const attendee = await submissions.findOne({ uniqueId: String(uniqueId).toUpperCase() });
    if (!attendee) return res.status(404).json({ error: 'Attendee not found' });

    const visit = { booth, staff, at: new Date(), _id: new ObjectId() };
    await submissions.updateOne({ uniqueId: String(uniqueId).toUpperCase() }, { $push: { visits: visit } });

    res.json({ success: true, message: 'Visit recorded successfully', visit });
  } catch (error) {
    res.status(500).json({ error: 'Failed to record visit', details: error.message });
  }
});
// Get attendee notes
app.get('/api/attendees/:uniqueId/notes', requireAuth, requireRole(['admin', 'booth']), async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { submissions } = getCollections();
    
    const attendee = await submissions.findOne(
      { uniqueId: uniqueId.toUpperCase() },
      { projection: { notes: 1 } }
    );
    
    if (!attendee) {
      return res.status(404).json({ error: 'Attendee not found' });
    }

    res.json({ success: true, data: attendee.notes || [] });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get notes', details: error.message });
  }
});
app.post('/api/secure/attendees/:uniqueId/visit', requireBoothAuth, async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { submissions } = getCollections();

    const boothFromToken = String(req.user.boothId || '').trim(); // e.g. "6" or "Booth 6: …"
    const staff = String(req.body.staff || req.user.username || req.user.id || '').trim();
    if (!boothFromToken) return res.status(400).json({ error: 'Booth is required in token' });

    const uid = String(uniqueId).toUpperCase();
    const attendee = await submissions.findOne({ uniqueId: uid });
    if (!attendee) return res.status(404).json({ error: 'Attendee not found' });

    const visit = { booth: boothFromToken, staff, at: new Date(), _id: new ObjectId() };
    await submissions.updateOne({ uniqueId: uid }, { $push: { visits: visit } });

    return res.json({ success: true, message: 'Visit recorded successfully', visit });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to record visit', details: error.message });
  }
});

// Secure endpoint for booth staff to add notes
app.post('/api/secure/attendees/:uniqueId/notes', requireBoothAuth, async (req, res) => {
  try {
    console.log('Secure notes endpoint hit:', req.params.uniqueId);
    const { uniqueId } = req.params;
    const { text, type = 'general' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Note text is required' });
    }

    const { submissions } = getCollections();

    const uid = String(uniqueId).toUpperCase();
    const attendee = await submissions.findOne({ uniqueId: uid });

    if (!attendee) {
      return res.status(404).json({ error: 'Attendee not found' });
    }

    const note = {
      text,
      type,
      timestamp: new Date(),
      addedBy: req.user.username || req.user.id,
      _id: new ObjectId()
    };

    await submissions.updateOne(
      { uniqueId: uid },
      { $push: { notes: note } }
    );

    return res.json({ success: true, message: 'Note added successfully', note });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to add note', details: error.message });
  }
});
// Protected endpoint for staff to add notes
app.post('/api/attendees/:uniqueId/notes', requireAuth, requireRole(['admin', 'booth']), async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { text, type = 'general' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Note text is required' });
    }

    const { submissions } = getCollections();
    
    const attendee = await submissions.findOne({ uniqueId: uniqueId.toUpperCase() });
    
    if (!attendee) {
      return res.status(404).json({ error: 'Attendee not found' });
    }

    const note = {
      text,
      type,
      timestamp: new Date(),
      addedBy: req.user.username,
      _id: new ObjectId()
    };

    await submissions.updateOne(
      { uniqueId: uniqueId.toUpperCase() },
      { $push: { notes: note } }
    );

    res.json({ success: true, message: 'Note added successfully', note });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add note', details: error.message });
  }
});

// Protected endpoint to get attendees list (admin only)
app.get('/api/attendees', requireAuth, requireRole('admin'), checkDbConnection, async (req, res) => {
  try {
    const { submissions } = getCollections();
    const { search, page, limit } = req.query;

    // Pagination parameters
    const currentPage = parseInt(page) || 1;
    const perPage = parseInt(limit) || 10;
    const skip = (currentPage - 1) * perPage;

    let query = {};
    if (search) {
      query = {
        $or: [
          { uniqueId: { $regex: search, $options: 'i' } },
          { name: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { company: { $regex: search, $options: 'i' } }
        ]
      };
    }

    // Get total count for pagination
    const total = await submissions.countDocuments(query);
    const totalPages = Math.ceil(total / perPage);

    const attendeesList = await submissions
      .find(query, {
        projection: {
          id: '$_id',
          uniqueId: 1,
          name: 1,
          email: 1,
          company: 1,
          status: 1,
          createdAt: 1,
          visits: 1
        }
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(perPage)
      .toArray();

    res.json({
      ok: true,
      data: attendeesList,
      pagination: {
        current: currentPage,
        total: total,
        pages: totalPages,
        perPage: perPage
      }
    });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Get single attendee by uniqueId
app.get('/api/attendees/:uniqueId', requireAuth, requireRole('admin'), checkDbConnection, async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { submissions } = getCollections();
    
    // Try different possible uniqueId formats
    const attendee = await submissions.findOne({
      $or: [
        { uniqueId },
        { uniqueId: uniqueId.toLowerCase() },
        { uniqueId: uniqueId.toUpperCase() },
        { _id: uniqueId }
      ]
    });

    if (!attendee) {
      return res.status(404).json({ 
        ok: false, 
        error: 'Attendee not found' 
      });
    }
    res.json({ ok: true, data: attendee });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get('/api/reports/dashboard', requireAuth, requireRole('admin'), checkDbConnection, async (req, res) => {
  try {
    const { submissions } = getCollections();
    const docs = await submissions.find({}).toArray();
    
    // Get the defined attendance reasons
    const reasonsMap = Object.entries(ATTENDANCE_REASONS).reduce((acc, [key, label]) => {
      acc[key] = 0;
      return acc;
    }, {});
    
    const reportData = {
      totalAttendees: docs.length,
      boothVisits: {},
      visitsByDate: {},
      topReasons: { ...reasonsMap },  // Initialize with all possible reasons
      attendanceReasons: { ...reasonsMap },  // Add a separate field for attendance reasons
      boothDistribution: {},
      workflowsAreas: {},
      businessOwnerAnalytics: {
        workforceSizes: {},
        operationalFocus: {},
        growthAmbitions: {},
        mobileAdoption: {}
      },
      csmTopics: {},
      entryTypes: {
        questionnaire: 0,
        direct: 0,
        total: 0
      }
    };

    docs.forEach(doc => {
      // Process visits data
      (doc.visits || []).forEach(visit => {
        // Booth visits count
        reportData.boothVisits[visit.booth] = (reportData.boothVisits[visit.booth] || 0) + 1;
        
        // Visits by date
        const visitDate = new Date(visit.at).toISOString().split('T')[0];
        reportData.visitsByDate[visitDate] = (reportData.visitsByDate[visitDate] || 0) + 1;
        
        // Booth distribution
        reportData.boothDistribution[visit.booth] = (reportData.boothDistribution[visit.booth] || 0) + 1;
      });

      // Process reasons data - handle both 'reason' and 'reasons' fields
      let reasons = [];
      if (Array.isArray(doc.reasons)) {
        reasons = doc.reasons;
      } else if (Array.isArray(doc.reason)) {
        reasons = doc.reason;
      } else if (doc.reason) {
        reasons = [doc.reason];
      } else if (doc.reasons) {
        reasons = [doc.reasons];
      }

      reasons.forEach(reason => {
        // Check if the reason exists in our defined reasons
        if (reason && ATTENDANCE_REASONS.hasOwnProperty(reason)) {
          reportData.topReasons[reason] = (reportData.topReasons[reason] || 0) + 1;
          reportData.attendanceReasons[reason] = (reportData.attendanceReasons[reason] || 0) + 1;
        }
      });

      // Process workflow areas
      (doc.workflowAreas || []).forEach(area => {
        if (area) {
          reportData.workflowsAreas[area] = (reportData.workflowsAreas[area] || 0) + 1;
        }
      });

      // Process CSM topics - handle both 'csm_topics' and 'csmTopics' fields
      const csmTopics = doc.csmTopics || doc.csm_topics || [];
      csmTopics.forEach(topic => {
        if (topic) {
          reportData.csmTopics[topic] = (reportData.csmTopics[topic] || 0) + 1;
        }
      });

      // Process business owner analytics
      if (doc.businessOwnerInfo) {
        const info = doc.businessOwnerInfo;
        if (info.workforceSize) {
          reportData.businessOwnerAnalytics.workforceSizes[info.workforceSize] = 
            (reportData.businessOwnerAnalytics.workforceSizes[info.workforceSize] || 0) + 1;
        }
        if (info.operationalFocus) {
          reportData.businessOwnerAnalytics.operationalFocus[info.operationalFocus] = 
            (reportData.businessOwnerAnalytics.operationalFocus[info.operationalFocus] || 0) + 1;
        }
        if (info.growthAmbition) {
          reportData.businessOwnerAnalytics.growthAmbitions[info.growthAmbition] = 
            (reportData.businessOwnerAnalytics.growthAmbitions[info.growthAmbition] || 0) + 1;
        }
        if (info.mobileAdoption) {
          reportData.businessOwnerAnalytics.mobileAdoption[info.mobileAdoption] = 
            (reportData.businessOwnerAnalytics.mobileAdoption[info.mobileAdoption] || 0) + 1;
        }
      }

      // Process entry types
      reportData.entryTypes.total++;
      if (doc.entryType === ENTRY_TYPE.QUESTIONNAIRE) {
        reportData.entryTypes.questionnaire++;
      } else if (doc.entryType === ENTRY_TYPE.DIRECT) {
        reportData.entryTypes.direct++;
      }
    });

    // Sort visitsByDate by date
    reportData.visitsByDate = Object.fromEntries(
      Object.entries(reportData.visitsByDate).sort((a, b) => a[0].localeCompare(b[0]))
    );

    res.json({ ok: true, data: reportData });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Helper function to generate CSV summary
const generateSummaryCsv = (summary) => {
  const csvRows = [
    ['Metric', 'Value'],
    ['Total Submissions', summary.submissions],
    ['Business Owners', summary.businessOwners],
    ['Issues Discussed', summary.issuesDiscussed],
    ['CSM Meetings', summary.csmMeetings],
    ['Networking Count', summary.networkingCount],
    ['', ''],
    ['Reasons Breakdown', ''],
    ['Discuss Issue', summary.reasons.discuss_issue],
    ['Meet CSM', summary.reasons.meet_csm],
    ['Networking', summary.reasons.networking],
    ['Learn Features', summary.reasons.learn_features],
    ['Explore Solutions', summary.reasons.explore_solutions]
  ];
  return csvRows.map(row => row.join(',')).join('\n');
};

// JSON summary endpoint
app.get('/api/summary', requireAuth, requireRole('admin'), checkDbConnection, async (req, res) => {
  try {
    const { submissions } = getCollections();
    const docs = await submissions.find({}).toArray();
    
    const summary = {
      submissions: docs.length,
      businessOwners: 0,
      issuesDiscussed: 0,
      csmMeetings: 0,
      networkingCount: 0,
      reasons: {
        discuss_issue: 0,
        meet_csm: 0,
        networking: 0,
        learn_features: 0,
        explore_solutions: 0
      }
    };

    docs.forEach(doc => {
      // Handle both 'reason' and 'reasons' fields
      let reasons = [];
      if (Array.isArray(doc.reasons)) {
        reasons = doc.reasons;
      } else if (Array.isArray(doc.reason)) {
        reasons = doc.reason;
      } else if (doc.reason) {
        reasons = [doc.reason];
      } else if (doc.reasons) {
        reasons = [doc.reasons];
      }

      reasons.forEach(reason => {
        if (summary.reasons.hasOwnProperty(reason)) {
          summary.reasons[reason]++;
        }
      });

      if ((doc.role || '').toLowerCase() === 'business_owner') summary.businessOwners++;
      if (reasons.includes('discuss_issue')) summary.issuesDiscussed++;
      if (reasons.includes('meet_csm')) summary.csmMeetings++;
      if (reasons.includes('networking')) summary.networkingCount++;
    });

    // Check if CSV format is requested
    if (req.query.format === 'csv') {
      const csvContent = generateSummaryCsv(summary);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=event_summary.csv');
      return res.send(csvContent);
    }

    res.json({ ok: true, data: summary });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

// Direct CSV endpoint
app.get('/api/summary.csv', requireAuth, requireRole('admin'), checkDbConnection, async (req, res) => {
  try {
    const { submissions } = getCollections();
    const docs = await submissions.find({}).toArray();
    
    const summary = {
      submissions: docs.length,
      businessOwners: 0,
      issuesDiscussed: 0,
      csmMeetings: 0,
      networkingCount: 0,
      reasons: {
        discuss_issue: 0,
        meet_csm: 0,
        networking: 0,
        learn_features: 0,
        explore_solutions: 0
      }
    };

    docs.forEach(doc => {
      // Handle both 'reason' and 'reasons' fields
      let reasons = [];
      if (Array.isArray(doc.reasons)) {
        reasons = doc.reasons;
      } else if (Array.isArray(doc.reason)) {
        reasons = doc.reason;
      } else if (doc.reason) {
        reasons = [doc.reason];
      } else if (doc.reasons) {
        reasons = [doc.reasons];
      }

      reasons.forEach(reason => {
        if (summary.reasons.hasOwnProperty(reason)) {
          summary.reasons[reason]++;
        }
      });

      if ((doc.role || '').toLowerCase() === 'business_owner') summary.businessOwners++;
      if (reasons.includes('discuss_issue')) summary.issuesDiscussed++;
      if (reasons.includes('meet_csm')) summary.csmMeetings++;
      if (reasons.includes('networking')) summary.networkingCount++;
    });

    const csvContent = generateSummaryCsv(summary);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=event_summary.csv');
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Raw data export endpoint
app.get('/api/raw.csv', requireAuth, requireRole('admin'), checkDbConnection, async (req, res) => {
  try {
    const { submissions } = getCollections();
    
    if (!submissions) {
      return res.status(500).json({ error: 'Database collection not available' });
    }

    const docs = await submissions.find({}).toArray();
    
    // Define CSV headers
    const headers = [
      'Unique ID',
      'Name',
      'Email',
      'Company',
      'Created At',
      'Reasons',
      'Role',
      'Visits',
      'Notes',
      'Last Visit',
      'Total Visits'
    ];

    // Convert documents to CSV rows
    const rows = docs.map(doc => {
      // Handle both 'reason' and 'reasons' fields
      let reasonsArray = [];
      if (Array.isArray(doc.reasons)) {
        reasonsArray = doc.reasons;
      } else if (Array.isArray(doc.reason)) {
        reasonsArray = doc.reason;
      } else if (doc.reason) {
        reasonsArray = [doc.reason];
      } else if (doc.reasons) {
        reasonsArray = [doc.reasons];
      }
      const reasons = reasonsArray.join('; ');
      const lastVisit = doc.visits && doc.visits.length > 0 
        ? new Date(doc.visits[doc.visits.length - 1].at).toISOString()
        : '';
      
      // Format visits as a string
      let visitsStr = '';
      try {
        visitsStr = (doc.visits || [])
          .map(v => `${v.booth}:${v.staff || 'Unknown'}@${new Date(v.at).toISOString()}`)
          .join('; ');
      } catch (err) {
        visitsStr = 'Error formatting visits';
      }

      // Format notes as a string
      let notesStr = '';
      try {
        notesStr = (doc.notes || [])
          .map(n => `${n.text || ''} (by ${n.addedBy || 'Unknown'} at ${new Date(n.timestamp || Date.now()).toISOString()})`)
          .join('; ');
      } catch (err) {
        notesStr = 'Error formatting notes';
      }

      return [
        doc.uniqueId || '',
        doc.name || '',
        doc.email || '',
        doc.company || '',
        doc.createdAt ? new Date(doc.createdAt).toISOString() : '',
        reasons,
        doc.role || '',
        visitsStr,
        notesStr,
        lastVisit,
        (doc.visits || []).length
      ].map(field => {
        // Escape fields that contain commas or quotes
        if (typeof field === 'string' && (field.includes(',') || field.includes('"') || field.includes('\n'))) {
          return `"${field.replace(/"/g, '""')}"`;
        }
        return field;
      });
    });

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=event_raw_data.csv');
    res.send(csvContent);
  } catch (e) {
    res.status(500).json({ 
      error: 'Failed to generate CSV',
      details: e.message,
      type: e.name,
      phase: e.phase || 'unknown'
    });
  }
});

// Secure endpoint for booth staff to view single attendee details
app.get('/api/secure/attendees/:uniqueId', requireBoothAuth, async (req, res) => {
  try {
    const { uniqueId } = req.params;
    const { submissions } = getCollections();

    const rawKey = String(req.user.boothId || '').trim();
    const m = rawKey.match(/\d+/);
    const boothNum = m ? Number(m[0]) : NaN;
    const hasNum = !Number.isNaN(boothNum);

    // tolerant prefix name match: "Booth 6", "Booth 6:", "Booth 6 - ..."
    const boothNamePrefixRegex = hasNum
      ? new RegExp(`^\\s*Booth\\s*${boothNum}\\b`, 'i')
      : new RegExp(`^${rawKey.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}(?:\\b|:)`, 'i');

    // fetch full document so we don't drop fields the UI needs
    const searchId = String(uniqueId).toUpperCase();
    console.log('Searching for attendee with uniqueId:', searchId);
    const doc = await submissions.findOne({ uniqueId: searchId });
    if (!doc) {
      console.log('Attendee not found with uniqueId:', searchId);
      return res.status(404).json({ error: 'Attendee not found' });
    }

    // --- build a unified recommended list ---
    const rec = [];

    // 1) existing arrays
    if (Array.isArray(doc.booths)) {
      doc.booths.forEach(b => b && rec.push({ id: b.id ?? null, name: b.name ?? String(b) }));
    }
    if (Array.isArray(doc?.result?.booths)) {
      doc.result.booths.forEach(b => b && rec.push({ id: b.id ?? null, name: b.name ?? String(b) }));
    }

    // 2) normalized fields if present
    if (Array.isArray(doc.recommendedBoothNames)) {
      doc.recommendedBoothNames.forEach((name, i) => {
        const id = Array.isArray(doc.recommendedBoothIds) ? doc.recommendedBoothIds[i] : null;
        if (name) rec.push({ id: id ?? null, name: String(name) });
      });
    }

    // 3) primary booth info if present
    if (doc.primaryBooth != null || doc.primaryBoothName) {
      rec.push({
        id: doc.primaryBooth ?? null,
        name: doc.primaryBoothName ?? null
      });
    }

    // de-dupe by (id || name)
    const seen = new Set();
    const recommendedBooths = rec.filter(b => {
      const key = (b.id != null ? `id:${b.id}` : `name:${(b.name || '').toLowerCase()}`);
      if (seen.has(key)) return false;
      seen.add(key);
      return b.name || b.id != null;
    });

    // flags for current booth (so UI can highlight)
    const isRecommendedForThisBooth =
      recommendedBooths.some(b =>
        (hasNum && String(b.id) === String(boothNum)) ||
        (b.name && boothNamePrefixRegex.test(b.name))
      );

    // visit history for THIS booth (useful for the "Visit History" card)
    const visitsForCurrentBooth = (doc.visits || []).filter(v =>
      (typeof v.booth === 'string' && (v.booth === rawKey || boothNamePrefixRegex.test(v.booth))) ||
      (!Number.isNaN(boothNum) && String(v.boothId) === String(boothNum))
    );

    const canMarkVisited = visitsForCurrentBooth.length === 0;
    // don't let caches hide updates
    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');

    return res.json({ success: true, data:  {
    ...doc,
    visitsForCurrentBooth,
    recommendedForCurrentBooth: isRecommendedForThisBooth,
    canMarkVisited
  } });
  } catch (error) {
    console.error('GET /api/secure/attendees/:uniqueId error:', error);
    return res.status(500).json({ error: 'Failed to fetch attendee details', details: error.message });
  }
});

// Secure endpoint for booth staff to view attendees (booth-wise)
app.get('/api/secure/attendees', requireBoothAuth, async (req, res) => {
  try {
    const { submissions } = getCollections();
    const showAll = String(req.query.showAll || '').toLowerCase() === 'true';

    const rawKey = String(req.user.boothId || '').trim(); // e.g. "6" or "Booth 6"
    if (!rawKey) return res.status(400).json({ error: 'Missing booth in token' });

    // Try to extract a number (works for "6", "Booth 6", "Booth 6: ...")
    const m = rawKey.match(/\d+/);
    const boothNum = m ? Number(m[0]) : NaN;
    const hasNum = !Number.isNaN(boothNum);

    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Tolerant prefix name match: "Booth 6", "Booth 6:", "Booth 6 - ..."
    const boothNamePrefixRegex = hasNum
      ? new RegExp(`^\\s*Booth\\s*${boothNum}\\b`, 'i')
      : new RegExp(`^${escapeRegex(rawKey)}(?:\\b|:)`, 'i');

    let query = {};
    if (!showAll) {
      // ---- RECOMMENDED FOR THIS BOOTH (cover all shapes) ----
      const recommendedClause = {
        $or: [
          // top-level array
          { 'booths.name': boothNamePrefixRegex },
          ...(hasNum ? [{ 'booths.id': boothNum }, { 'booths.id': String(boothNum) }] : []),

          // nested under result.booths (seen in your sample)
          { 'result.booths.name': boothNamePrefixRegex },
          ...(hasNum ? [{ 'result.booths.id': boothNum }, { 'result.booths.id': String(boothNum) }] : []),

          // primary booth id/name if you use it
          ...(hasNum ? [{ primaryBooth: boothNum }, { primaryBooth: String(boothNum) }] : []),
          { primaryBoothName: boothNamePrefixRegex },

          // any normalized fields you may already have
          { recommendedBoothNames: boothNamePrefixRegex },
          ...(hasNum ? [{ recommendedBoothIds: boothNum }, { recommendedBoothIds: String(boothNum) }] : [])
        ]
      };

      // ---- NOT YET VISITED THIS BOOTH (cover name/id and alternative visit shape) ----
      const notVisitedClause = {
        $or: [
          { visits: { $exists: false } },
          { visits: { $size: 0 } },
          // visits stored as name/caption
          { visits: { $not: { $elemMatch: { booth: boothNamePrefixRegex } } } },
          // visits stored as plain id or "6"
          ...(hasNum ? [
            { visits: { $not: { $elemMatch: { booth: String(boothNum) } } } },
            { visits: { $not: { $elemMatch: { boothId: boothNum } } } },
            { visits: { $not: { $elemMatch: { boothId: String(boothNum) } } } }
          ] : []),
          // visits stored exactly as rawKey
          { visits: { $not: { $elemMatch: { booth: rawKey } } } }
        ]
      };

      query = { $and: [recommendedClause, notVisitedClause] };
    }

    // Avoid 304s so your UI always gets a 200 with body
    res.set('Cache-Control', 'no-store');
    res.set('Pragma', 'no-cache');

    const attendeesList = await submissions
      .find(query, {
        projection: {
          uniqueId: 1,
          name: 1,
          email: 1,
          company: 1,
          createdAt: 1,
          visits: 1,
          booths: 1,
          'result.booths': 1,
          primaryBooth: 1,
          primaryBoothName: 1
        }
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.json({ success: true, data: attendeesList });
  } catch (error) {
    console.error('GET /api/secure/attendees error:', error);
    return res.status(500).json({ error: 'Failed to fetch attendees', details: error.message });
  }
});

// Database initialization
const initDb = async (retryCount = 0, maxRetries = 3) => {
  try {
    await connectMongo();
    return true;
  } catch (error) {
    if (retryCount < maxRetries) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      return initDb(retryCount + 1, maxRetries);
    }
    return false;
  }
};

// Server startup with retries
const startServer = async (retries = 3) => {
  while (retries > 0) {
    try {
      await new Promise((resolve, reject) => {
        const server = app.listen(PORT, () => {
          resolve();
        }).on('error', reject);
      });
      return true;
    } catch (error) {
      if (error.code === 'EADDRINUSE') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        retries--;
      } else {
        throw error;
      }
    }
  }
  throw new Error(`Could not start server: Port ${PORT} is still in use after retries`);
};

// Main startup sequence
(async () => {
  try {
    // Initialize database first
    await initDb();

    // Start server
    await startServer();

    // Set up periodic database health check
    setInterval(async () => {
      try {
        const { db } = getCollections();
        await db.command({ ping: 1 });
      } catch (error) {
        await initDb();
      }
    }, 30000);

  } catch (error) {
    process.exit(1);
  }
})();