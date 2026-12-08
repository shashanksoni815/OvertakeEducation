import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    name?: string;
  };
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const token = req.cookies?.accessToken || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const secret = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
    const decoded = jwt.verify(token, secret) as { userId: string; email: string; role: string };
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function optionalAuthenticate(req: AuthRequest, _res: Response, next: NextFunction): void {
  const token = req.cookies?.accessToken || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : null);

  if (!token) {
    return next();
  }

  try {
    const secret = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
    const decoded = jwt.verify(token, secret) as { userId: string; email: string; role: string };
    req.user = decoded;
  } catch {
    // Ignore invalid token on optional auth
  }
  next();
}
