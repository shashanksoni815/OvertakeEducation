import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest } from './auth';
import { User } from '../models/User';

export type UserRole = 'student' | 'editor' | 'admin' | 'superadmin';

export interface AdminAuthPayload {
  userId: string;
  email: string;
  role: UserRole;
  tokenVersion?: number;
}

export async function requireAdminAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.accessToken || req.headers.authorization?.replace(/^Bearer\s+/, '');

  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  try {
    const accessSecret = process.env.JWT_ACCESS_SECRET || 'overtake_access_secret_super_secure_key_123';
    const decoded = jwt.verify(token, accessSecret) as AdminAuthPayload;

    // Verify user is active in DB and tokenVersion matches
    const user = await User.findById(decoded.userId).select('role isActive tokenVersion name email').lean();
    if (!user) {
      res.status(401).json({ error: 'User account not found' });
      return;
    }

    if (user.isActive === false) {
      res.status(403).json({ error: 'Account has been deactivated. Please contact an administrator.' });
      return;
    }

    if (
      decoded.tokenVersion !== undefined &&
      user.tokenVersion !== undefined &&
      decoded.tokenVersion < user.tokenVersion
    ) {
      res.status(401).json({ error: 'Session has expired or been revoked. Please log in again.' });
      return;
    }

    req.user = {
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
    };

    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export function requireRole(allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      res.status(403).json({
        error: `Forbidden: This action requires one of the following roles: ${allowedRoles.join(', ')}`,
      });
      return;
    }

    next();
  };
}

/**
 * CSRF Protection for state-changing admin requests.
 * Verifies Origin / Referer matches CLIENT_URL or localhost,
 * and requires a custom header (e.g. X-Requested-With or X-Admin-Request).
 */
export function adminCsrfProtection(req: AuthRequest, res: Response, next: NextFunction): void {
  // Safe methods do not require CSRF token
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }

  const allowedHosts = new Set<string>(['localhost:3000', '127.0.0.1:3000']);
  for (const candidate of [
    process.env.CLIENT_URL,
    process.env.SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ]) {
    if (!candidate) continue;
    try {
      allowedHosts.add(new URL(candidate).host);
    } catch {
      // ignore malformed env URL
    }
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (!allowedHosts.has(originHost) && !originHost.includes('localhost') && !originHost.includes('127.0.0.1')) {
        res.status(403).json({ error: 'CSRF validation failed: Invalid request origin' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'CSRF validation failed: Malformed origin' });
      return;
    }
  } else if (referer) {
    try {
      const refererHost = new URL(referer).host;
      if (!allowedHosts.has(refererHost) && !refererHost.includes('localhost') && !refererHost.includes('127.0.0.1')) {
        res.status(403).json({ error: 'CSRF validation failed: Invalid request referer' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'CSRF validation failed: Malformed referer' });
      return;
    }
  }

  // Verify custom header present on all AJAX requests
  const customHeader = req.headers['x-requested-with'] || req.headers['x-admin-request'];
  if (!customHeader && process.env.NODE_ENV === 'production') {
    res.status(403).json({ error: 'CSRF validation failed: Missing required header (X-Requested-With)' });
    return;
  }

  next();
}

/**
 * Ensures all admin responses are marked noindex, nofollow
 */
export function adminNoIndex(_req: AuthRequest, res: Response, next: NextFunction): void {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  next();
}
