import { Router } from 'express';
import User from '../models/User.js';
import {
  generateToken,
  setRefreshTokenCookie,
} from '../utils/generateToken.js';

const router = Router();

// @route       POST /api/auth/register
// @description Register a new user
// @access      Public
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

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

export default router;
