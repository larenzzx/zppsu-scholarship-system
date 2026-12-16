import { rateLimit } from 'express-rate-limit';

// docs/security.md: at most 5 failed logins per 15 minutes per IP (brute-force protection, P2-2)
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true, // only wrong passwords count, so normal sign-ins never lock anyone out
  skip: () => process.env.NODE_ENV === 'test', // e2e runs log in many times
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts from this IP, please try again after 15 minutes',
  },
});

// Public printable-form lookup: slows down guessing a student's date of birth for a known reference number.
// shortcut: keyed by IP; behind a proxy every client shares one IP unless `trust proxy` is set at deploy time.
export const printableRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true, // only wrong reference/birthdate attempts count
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please wait 15 minutes and try again.' },
});

