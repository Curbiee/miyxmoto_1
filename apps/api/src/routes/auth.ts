import crypto from 'crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { loginSchema } from '@miyxmoto/shared';
import { prisma } from '../lib/prisma';
import { recordAuditLog } from '../lib/audit';
import {
  authRateLimiter,
  getAccessSecret,
  getRefreshSecret,
  requireAdmin,
} from '../middleware/auth';

const router = Router();

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function signTokens(admin: { id: string; email: string; role: string }) {
  const accessToken = jwt.sign(
    { sub: admin.id, email: admin.email, role: admin.role },
    getAccessSecret(),
    { expiresIn: '2h' },
  );
  const refreshToken = jwt.sign(
    { sub: admin.id, type: 'refresh', jti: crypto.randomUUID() },
    getRefreshSecret(),
    { expiresIn: '30d' },
  );
  return { accessToken, refreshToken };
}

router.post('/login', authRateLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
  }

  const email = parsed.data.email.toLowerCase();
  const admin = await prisma.admin.findUnique({ where: { email } });
  if (!admin || !admin.isActive) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const valid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { accessToken, refreshToken } = signTokens(admin);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const deviceName =
    typeof req.body.deviceName === 'string'
      ? req.body.deviceName.slice(0, 100)
      : req.headers['user-agent']?.slice(0, 100) || 'Unknown device';

  await prisma.adminSession.create({
    data: {
      adminId: admin.id,
      refreshTokenHash: hashToken(refreshToken),
      deviceName,
      expiresAt,
    },
  });

  await recordAuditLog({
    adminId: admin.id,
    action: 'ADMIN_LOGIN',
    entityType: 'Admin',
    entityId: admin.id,
    details: { deviceName },
    ipAddress: req.ip,
  });

  return res.json({
    accessToken,
    refreshToken,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
  });
});

router.post('/refresh', authRateLimiter, async (req, res) => {
  const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : '';
  if (!refreshToken) {
    return res.status(400).json({ error: 'Refresh token is required' });
  }

  try {
    const payload = jwt.verify(refreshToken, getRefreshSecret()) as { sub: string };
    const tokenHash = hashToken(refreshToken);

    const session = await prisma.adminSession.findFirst({
      where: {
        adminId: payload.sub,
        refreshTokenHash: tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { admin: true },
    });

    if (!session || !session.admin.isActive) {
      return res.status(401).json({ error: 'Session expired or revoked' });
    }

    const tokens = signTokens(session.admin);
    await prisma.adminSession.update({
      where: { id: session.id },
      data: {
        refreshTokenHash: hashToken(tokens.refreshToken),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    return res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      admin: {
        id: session.admin.id,
        email: session.admin.email,
        name: session.admin.name,
        role: session.admin.role,
      },
    });
  } catch {
    return res.status(401).json({ error: 'Invalid refresh token' });
  }
});

router.post('/logout', requireAdmin, async (req, res) => {
  const refreshToken = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken : null;
  const deviceToken = typeof req.body?.deviceToken === 'string' ? req.body.deviceToken : null;

  if (refreshToken) {
    await prisma.adminSession.updateMany({
      where: {
        adminId: req.admin!.id,
        refreshTokenHash: hashToken(refreshToken),
      },
      data: { revokedAt: new Date() },
    });
  } else {
    await prisma.adminSession.updateMany({
      where: { adminId: req.admin!.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  if (deviceToken) {
    await prisma.notificationDeviceToken.updateMany({
      where: { adminId: req.admin!.id, token: deviceToken },
      data: { isActive: false },
    });
  }

  await recordAuditLog({
    adminId: req.admin!.id,
    action: 'ADMIN_LOGOUT',
    entityType: 'Admin',
    entityId: req.admin!.id,
    ipAddress: req.ip,
  });

  return res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => {
  return res.json({ admin: req.admin });
});

router.post('/device-token', requireAdmin, async (req, res) => {
  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  const platform = req.body?.platform === 'IOS' ? 'IOS' : 'ANDROID';
  if (!token) {
    return res.status(400).json({ error: 'Device push token is required' });
  }

  await prisma.notificationDeviceToken.upsert({
    where: { token },
    create: {
      adminId: req.admin!.id,
      token,
      platform,
      isActive: true,
    },
    update: {
      adminId: req.admin!.id,
      platform,
      isActive: true,
    },
  });

  return res.json({ ok: true });
});

export default router;
