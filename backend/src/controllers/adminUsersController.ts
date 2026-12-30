import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth';
import { User, IUser } from '../models/User';
import { logAudit } from '../utils/auditLogger';

export async function listUsers(req: AuthRequest, res: Response): Promise<void> {
  const { search, role, status, page = '1', limit = '20' } = req.query as {
    search?: string;
    role?: string;
    status?: string;
    page?: string;
    limit?: string;
  };

  const filter: any = {};
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  if (role) filter.role = role;
  if (status === 'active') filter.isActive = { $ne: false };
  if (status === 'inactive') filter.isActive = false;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    data: users,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
}

const UpdateRoleSchema = z.object({
  role: z.enum(['student', 'editor', 'admin', 'superadmin']),
});

export async function updateUserRole(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const { role: newRole } = UpdateRoleSchema.parse(req.body);
  const currentUserId = req.user?.userId;
  const currentUserRole = req.user?.role;

  // 1. Guard rail: nobody can change their own role
  if (id === currentUserId) {
    res.status(400).json({ error: 'You cannot change your own role.' });
    return;
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  // 2. Guard rail: only superadmin can manage admins and superadmins
  if ((newRole === 'admin' || newRole === 'superadmin' || targetUser.role === 'admin' || targetUser.role === 'superadmin') && currentUserRole !== 'superadmin') {
    res.status(403).json({ error: 'Only a superadmin can promote, demote, or modify admin and superadmin roles.' });
    return;
  }

  // 3. Guard rail: the last superadmin cannot be demoted
  if (targetUser.role === 'superadmin' && newRole !== 'superadmin') {
    const superadminCount = await User.countDocuments({ role: 'superadmin', isActive: { $ne: false } });
    if (superadminCount <= 1) {
      res.status(400).json({ error: 'Cannot demote the last active superadmin.' });
      return;
    }
  }

  const prevRole = targetUser.role;
  targetUser.role = newRole;
  targetUser.tokenVersion = (targetUser.tokenVersion || 0) + 1; // Invalidate sessions on role change
  await targetUser.save();

  await logAudit(req, {
    action: 'user.role_change',
    targetType: 'User',
    targetId: id,
    summary: `Changed role of ${targetUser.email} from ${prevRole} to ${newRole}`,
    details: { prevRole, newRole },
  });

  res.json({
    data: { _id: targetUser._id, name: targetUser.name, email: targetUser.email, role: targetUser.role },
    message: `User role updated to ${newRole}`,
  });
}

const ToggleActiveSchema = z.object({
  isActive: z.boolean(),
});

export async function toggleUserActive(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const { isActive } = ToggleActiveSchema.parse(req.body);
  const currentUserId = req.user?.userId;

  // Nobody can deactivate themselves
  if (id === currentUserId && !isActive) {
    res.status(400).json({ error: 'You cannot deactivate your own account.' });
    return;
  }

  const targetUser = await User.findById(id);
  if (!targetUser) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  // Guard rail: cannot deactivate the last superadmin
  if (!isActive && targetUser.role === 'superadmin') {
    const activeSuperadmins = await User.countDocuments({ role: 'superadmin', isActive: { $ne: false } });
    if (activeSuperadmins <= 1) {
      res.status(400).json({ error: 'Cannot deactivate the last active superadmin.' });
      return;
    }
  }

  targetUser.isActive = isActive;
  targetUser.tokenVersion = (targetUser.tokenVersion || 0) + 1; // Invalidate all tokens
  await targetUser.save();

  await logAudit(req, {
    action: isActive ? 'user.reactivate' : 'user.deactivate',
    targetType: 'User',
    targetId: id,
    summary: `${isActive ? 'Reactivated' : 'Deactivated'} user account ${targetUser.email}`,
  });

  res.json({
    data: { _id: targetUser._id, isActive: targetUser.isActive },
    message: `User account has been ${isActive ? 'reactivated' : 'deactivated'}`,
  });
}

export async function forceRevokeTokens(req: AuthRequest, res: Response): Promise<void> {
  const id = String(req.params.id);
  const user = await User.findById(id);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  await logAudit(req, {
    action: 'user.force_logout',
    targetType: 'User',
    targetId: id,
    summary: `Revoked all active sessions for ${user.email}`,
  });

  res.json({ message: 'User sessions revoked successfully' });
}
