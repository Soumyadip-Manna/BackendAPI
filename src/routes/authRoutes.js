import { Router } from 'express';
import User from '../models/User.js';
import {
  generateToken,
  setRefreshTokenCookie,
} from '../utils/generateToken.js';

import { jwtVerify } from 'jose';
import { JWT_SECRET } from '../utils/getJwtSecret.js';

const router = Router();

// @route       POST /api/auth/register
// @description Register a new user
// @access      Public
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    // Validation
    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      res.status(400); // Bad request
      throw new Error('All fields are required');
    }

    //User already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(409); // HTTP 409 Conflict means the server cannot complete the request because it conflicts with the current state of the resource.
      throw new Error('User already exists');
    }

    const user = await User.create({ name, email, password });

    // Create Tokens
    const payload = { userId: user._id.toString() };
    const accessToken = await generateToken(payload, '1m');
    const refreshToken = await generateToken(payload, '7d');

    // Set refresh token in HTTP-ONLY cookie
    // Refresh Token → Cookie
    setRefreshTokenCookie(res, refreshToken);

    res.status(201).json({
      success: true,
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/auth/login
// @desc    Login a user
// @access  Public
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      res.status(400);
      throw new Error('Email and password are required');
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(401);
      throw new Error('Invalid Crendiatls');
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      res.status(401);
      throw new Error('Invalid Crendiatls');
    }

    //Create tokens
    const payload = { userId: user._id.toString() };
    const accessToken = await generateToken(payload, '1m');
    const refreshToken = await generateToken(payload, '7d');

    // Set refresh token in HTTP-ONLY cookie
    // Refresh Token → Cookie
    setRefreshTokenCookie(res, refreshToken);

    res.status(201).json({
      success: true,
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    next(err);
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user & clear token cookie
// @access  Public
router.post('/logout', async (req, res, next) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    sameSite: 'none',
    secure: process.env.NODE_ENV === 'production',
  });
  res.status(200).json({ message: 'Logged out successfully' });
});

// @route   POST /api/auth/refresh
// @desc    Issue a new access token using refresh token
// @access  Public (but requires valid refresh token in cookie)
router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken;
    console.log('Refreshing token...');

    if (!token) {
      res.status(401);
      throw new Error('Refresh token missing');
    }

    const { payload } = await jwtVerify(token, JWT_SECRET);
    const user = await User.findById(payload.userId);

    if (!user) {
      res.status(401);
      throw new Error('User no longer exists');
    }

    const newAccessToken = await generateToken(
      { userId: user._id.toString() },
      '1m',
    );

    res.json({
      accessToken: newAccessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    err.message = 'Invalid or expired refresh token';
    res.status(401);
    next(err);
  }
});

export default router;
