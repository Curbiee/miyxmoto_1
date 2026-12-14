import crypto from 'crypto';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import { eventBus } from './lib/events';
import { getAccessSecret } from './middleware/auth';
import authRoutes from './routes/auth';
import publicRoutes from './routes/public';
import adminRoutes from './routes/admin';
import webhookRoutes from './routes/webhooks';

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
        cb(null, true);
      } else {
        cb(null, true); // Allow mobile/Expo clients without Origin header
      }
    },
    credentials: true,
  }),
);

// Preserve raw body for PayMongo webhook signature verification
app.use('/api/webhooks/paymongo', express.raw({ type: 'application/json' }), (req, _res, next) => {
  if (Buffer.isBuffer(req.body)) {
    req.body = req.body.toString('utf8');
  }
  next();
});

app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'miyxmoto-api', timezone: 'Asia/Manila' });
});

// Real-time Server-Sent Events stream for Customer Web, Admin Web, and Admin Mobile
app.get('/api/events', (req, res) => {
  const token = typeof req.query.token === 'string' ? req.query.token : null;
  let isAdmin = false;
  if (token) {
    try {
      jwt.verify(token, getAccessSecret());
      isAdmin = true;
    } catch {
      isAdmin = false;
    }
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const clientId = crypto.randomUUID();
  eventBus.addClient(clientId, res, isAdmin);
  res.write(`event: connected\ndata: ${JSON.stringify({ clientId, isAdmin })}\n\n`);

  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    eventBus.removeClient(clientId);
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/store', publicRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/webhooks', webhookRoutes);

app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error('[API Error]', err);
    res.status(400).json({ error: err.message || 'Unexpected server error' });
  },
);

app.listen(port, '0.0.0.0', () => {
  console.log(`MiyxMoto Shop API running on http://localhost:${port}`);
});
