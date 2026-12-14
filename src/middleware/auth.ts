import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser, getUserByUid } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
    name?: string;
    role?: string;
    dbId?: number;
  };
}

export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  const demoUid = req.headers['x-demo-uid'] as string;
  const demoRole = req.headers['x-demo-role'] as string;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split('Bearer ')[1];
    try {
      const decoded = await adminAuth.verifyIdToken(token);
      const dbUser = await getOrCreateUser(decoded.uid, decoded.email || 'user@example.com', decoded.name, decoded.picture);
      req.user = {
        uid: decoded.uid,
        email: decoded.email || '',
        name: decoded.name,
        role: dbUser.role,
        dbId: dbUser.id,
      };
      return next();
    } catch (err) {
      console.warn('Bearer token verification failed, checking demo fallback:', err);
    }
  }

  // Demo user fallback if requested
  if (demoUid) {
    let dbUser = await getUserByUid(demoUid);
    if (!dbUser) {
      dbUser = await getOrCreateUser(demoUid, `${demoRole || 'user'}@amazon.market`, `Demo ${demoRole || 'User'}`, undefined, demoRole || 'customer');
    }
    req.user = {
      uid: dbUser.uid,
      email: dbUser.email,
      name: dbUser.displayName || 'Demo User',
      role: dbUser.role,
      dbId: dbUser.id,
    };
    return next();
  }

  next();
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await optionalAuth(req, res, () => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: Please sign in to proceed' });
    }
    next();
  });
};

export const requireRole = (allowedRoles: string[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    await optionalAuth(req, res, () => {
      if (!req.user) {
        return res.status(401).json({ error: 'Unauthorized: Authentication required' });
      }
      if (!allowedRoles.includes(req.user.role || 'customer')) {
        return res.status(403).json({ error: `Forbidden: Requires one of [${allowedRoles.join(', ')}] role` });
      }
      next();
    });
  };
};
