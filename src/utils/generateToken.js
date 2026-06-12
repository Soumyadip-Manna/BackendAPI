import { SignJWT } from 'jose';
import { JWT_SECRET } from './getJwtSecret.js';

/**
 * Generates a JWT.
 * @param {Object} payload - Data to embed in the token.
 * @param {string} expiresIn - Expiration time (e.g., '15m', '7d', '30d')
 */

export const generateToken = async (payload, expiresIn = '15m') => {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(JWT_SECRET);
};

export const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'none',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7days
  });
};
