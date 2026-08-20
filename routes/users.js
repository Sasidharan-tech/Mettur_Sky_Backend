import express from 'express';
import User from '../models/User.js';
import { connectToDatabase } from '../config/db.js';

const router = express.Router();

// GET /api/users - Fetch all registered customers
router.get('/', async (req, res) => {
  try {
    await connectToDatabase();
    const users = await User.find({}, '-password').sort({ created_at: -1 }).lean();
    res.json(users || []);
  } catch (err) {
    console.error('[API GET Users Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/signup or /api/users/signup - Customer Signup
const handleSignup = async (req, res) => {
  try {
    const { name, phone, email, address, pincode, password } = req.body || {};
    if (!name || !phone || !password) {
      return res.status(400).json({ error: 'Name, phone number, and password are required.' });
    }

    await connectToDatabase();
    const existingUser = await User.findOne({ phone: String(phone).trim() }).lean();
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this phone number already exists.' });
    }

    const userId = `USR-${Date.now()}`;
    const newUser = new User({
      userId,
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: String(email || '').trim(),
      address: String(address || '').trim(),
      pincode: String(pincode || '').trim(),
      password: String(password).trim()
    });

    await newUser.save();
    console.log(`[API User Registered]: ${name} (${phone})`);

    res.json({
      success: true,
      user: {
        userId: newUser.userId,
        name: newUser.name,
        phone: newUser.phone,
        email: newUser.email,
        address: newUser.address,
        pincode: newUser.pincode
      }
    });
  } catch (err) {
    console.error('[API Signup Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
};

router.post('/signup', handleSignup);

// POST /api/auth/login or /api/users/login - Customer Login
const handleLogin = async (req, res) => {
  try {
    const { phone, password } = req.body || {};
    if (!phone || !password) {
      return res.status(400).json({ error: 'Phone number and password are required.' });
    }

    await connectToDatabase();
    const user = await User.findOne({ phone: String(phone).trim() }).lean();
    if (!user || user.password !== String(password).trim()) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    console.log(`[API User Logged In]: ${user.name} (${user.phone})`);
    res.json({
      success: true,
      user: {
        userId: user.userId,
        name: user.name,
        phone: user.phone,
        email: user.email,
        address: user.address,
        pincode: user.pincode
      }
    });
  } catch (err) {
    console.error('[API Login Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
};

router.post('/login', handleLogin);

// PUT /api/users/profile - Update Customer Profile Details
router.put('/profile', async (req, res) => {
  try {
    const { userId, name, phone, email, address, pincode } = req.body || {};
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    await connectToDatabase();
    const updatedUser = await User.findOneAndUpdate(
      { userId },
      { name, phone, email, address, pincode },
      { new: true, select: '-password' }
    ).lean();

    res.json({ success: true, user: updatedUser });
  } catch (err) {
    console.error('[API Update Profile Error]:', err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
