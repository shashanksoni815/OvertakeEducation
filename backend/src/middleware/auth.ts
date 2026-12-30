import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

export interface AuthRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: string;
    name?: string;
    tokenVersion?: number;
  };
}

export async function authenticate(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token =
    req.cookies?.accessToken ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null);

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const secret =
      process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
    const decoded = jwt.verify(token, secret) as {
      userId: string;
      email: string;
      role: string;
      tokenVersion?: number;
    };

    const user = await User.findById(decoded.userId)
      .select('isActive accountStatus tokenVersion')
      .lean();

    if (!user || user.isActive === false) {
      res.status(401).json({ error: 'Session is no longer active' });
      return;
    }

    if (
      decoded.tokenVersion !== undefined &&
      user.tokenVersion !== undefined &&
      decoded.tokenVersion < user.tokenVersion
    ) {
      res.status(401).json({ error: 'Session expired. Please sign in again.' });
      return;
    }

    if (user.accountStatus === 'pending_guardian_consent') {
      res.status(403).json({
        error: 'Parent or guardian consent is required before using account features.',
        code: 'GUARDIAN_CONSENT_REQUIRED',
      });
      return;
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function optionalAuthenticate(req: AuthRequest, _res: Response, next: NextFunction): void {
  const token =
    req.cookies?.accessToken ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.split(' ')[1]
      : null);

  if (!token) {
    return next();
  }

  try {
    const secret =
      process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
    const decoded = jwt.verify(token, secret) as {
      userId: string;
      email: string;
      role: string;
      tokenVersion?: number;
    };
    req.user = decoded;
  } catch {
    // Ignore invalid token on optional auth
  }
  next();
}
