import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import healthHandler from './api/health.js';
import authStatusHandler from './api/auth/status.js';
import authSetupHandler from './api/auth/setup.js';
import authLoginHandler from './api/auth/login.js';
import authLogoutHandler from './api/auth/logout.js';
import authMeHandler from './api/auth/me.js';
import authChangePasswordHandler from './api/auth/change-password.js';
import authUsersHandler from './api/auth/users/index.js';
import authUserByIdHandler from './api/auth/users/[id].js';
import authResetPasswordHandler from './api/auth/users/[id]/reset-password.js';
import extractWelfareHandler from './api/extract-welfare.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);

app.use(express.json({ limit: '10mb' }));

// Security headers (no wildcard CORS)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Mount the exact same handlers used by Vercel serverless functions
app.get('/api/health', (req, res) => healthHandler(req, res));
app.get('/api/auth/status', (req, res) => authStatusHandler(req, res));
app.post('/api/auth/setup', (req, res) => authSetupHandler(req, res));
app.post('/api/auth/login', (req, res) => authLoginHandler(req, res));
app.post('/api/auth/logout', (req, res) => authLogoutHandler(req, res));
app.get('/api/auth/me', (req, res) => authMeHandler(req, res));
app.post('/api/auth/change-password', (req, res) => authChangePasswordHandler(req, res));
app.get('/api/auth/users', (req, res) => authUsersHandler(req, res));
app.post('/api/auth/users', (req, res) => authUsersHandler(req, res));
app.patch('/api/auth/users/:id', (req, res) => {
  req.query = { ...req.query, id: req.params.id };
  return authUserByIdHandler(req, res);
});
app.post('/api/auth/users/:id/reset-password', (req, res) => {
  req.query = { ...req.query, id: req.params.id };
  return authResetPasswordHandler(req, res);
});
app.post('/api/extract-welfare', (req, res) => extractWelfareHandler(req, res));

// Start server with Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Buoho District CHMS Server running on http://0.0.0.0:${port}`);
  });
}

startServer();
