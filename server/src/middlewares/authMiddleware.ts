import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/env';
import prisma from '../config/db';

// Extend Express Request to include user payload
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: number;
        role: string;
      };
    }
  }
}

/** Office assistants (staff) review applications; everything else stays admin-only. */
export const ADMIN_OR_STAFF = ['admin', 'staff'];

export const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  // Read token from HttpOnly cookie or Authorization header
  const authHeader = req.headers.authorization;
  const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;
  const token = req.cookies?.accessToken || bearerToken;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  let decoded: { userId: number; role: string };
  try {
    decoded = jwt.verify(token, JWT_SECRET) as { userId: number; role: string };
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }

  // A deactivated account loses access at once, not when its 15-minute token expires (a DB error becomes a 500)
  const user = await prisma.user.findUnique({ where: { id: decoded.userId }, select: { isActive: true } });
  if (!user?.isActive) {
    return res.status(401).json({ success: false, message: 'Your account is no longer active. Please sign in again.' });
  }

  req.user = decoded;
  next();
};

export const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(403).json({ success: false, message: 'Forbidden. No user found.' });
    }
    
    const userRole = req.user.role.toLowerCase();
    const allowedRoles = roles.map(r => r.toLowerCase());
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ success: false, message: `Forbidden. Insufficient permissions for role ${req.user.role}.` });
    }
    next();
  };
};
