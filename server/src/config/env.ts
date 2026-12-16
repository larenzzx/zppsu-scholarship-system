import dotenv from 'dotenv';

dotenv.config();

const MIN_SECRET_LENGTH = 32;

// Fail fast: a missing or short secret would let anyone forge admin tokens.
const requireSecret = (name: 'JWT_SECRET' | 'JWT_REFRESH_SECRET'): string => {
  const value = process.env[name];
  if (!value || value.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `${name} is missing or shorter than ${MIN_SECRET_LENGTH} characters. Set it in server/.env before starting the server.`
    );
  }
  return value;
};

export const JWT_SECRET = requireSecret('JWT_SECRET');
export const JWT_REFRESH_SECRET = requireSecret('JWT_REFRESH_SECRET');
