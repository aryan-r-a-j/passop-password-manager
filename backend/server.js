const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const dotenv = require('dotenv');

const authenticateToken = require('./middleware/auth');
const { encryptPassword, decryptPassword, getEncryptionKey } = require('./cryptoUtils');

dotenv.config({ path: path.join(__dirname, '.env') });

const dbName = 'passop';
const port = process.env.PORT || 3000;

const DEFAULT_ALLOWED_ORIGINS = [
  'https://passop-password-manager-frontend.onrender.com',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
];

function validateEnv() {
  const required = ['MONGO_URI', 'JWT_SECRET', 'ENCRYPTION_KEY'];
  const missing = required.filter((name) => !process.env[name] || !process.env[name].trim());
  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }
  getEncryptionKey();
}

function getAllowedOrigins() {
  const fromEnv = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv]);
}

function isOriginAllowed(origin, allowedSet) {
  if (!origin) return true;
  if (allowedSet.has(origin)) return true;
  return /^https:\/\/passop-password-manager[a-z0-9-]*\.vercel\.app$/.test(origin);
}

function createToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function validateVaultPayload(body) {
  const site = typeof body?.site === 'string' ? body.site.trim() : '';
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!site || !username || !password) {
    return { error: 'Site, username, and password are all required.' };
  }
  return { site, username, password };
}

function createApp(getDb) {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.use(express.json());
  app.use(
    cors({
      origin(origin, callback) {
        if (isOriginAllowed(origin, allowedOrigins)) {
          return callback(null, true);
        }
        const err = new Error(`Origin ${origin} is not allowed by CORS`);
        err.status = 403;
        return callback(err);
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.get('/', (req, res) => {
    res.json({ ok: true, service: 'PassOP API', status: 'running' });
  });

  app.get('/health', async (req, res) => {
    await getDb().command({ ping: 1 });
    res.json({ ok: true, db: 'connected' });
  });

  // Register a new user
  app.post('/api/auth/register', async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters long.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const users = getDb().collection('users');
    const existing = await users.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash,
      createdAt: new Date(),
    };

    await users.insertOne(user);
    const token = createToken(user);

    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  });

  // Log in an existing user
  app.post('/api/auth/login', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const users = getDb().collection('users');
    const user = await users.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = createToken(user);
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  });

  // Return current authenticated user
  app.get('/api/auth/me', authenticateToken, (req, res) => {
    res.json({ user: req.user });
  });

  // Get all passwords for the logged-in user
  app.get('/api/passwords', authenticateToken, async (req, res) => {
    const collection = getDb().collection('passwords');
    const docs = await collection
      .find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .toArray();

    const items = docs.map((doc) => {
      let plainPassword = '';
      try {
        plainPassword = decryptPassword(doc.password);
      } catch {
        plainPassword = '';
      }
      return {
        id: doc.id,
        site: doc.site,
        username: doc.username,
        password: plainPassword,
      };
    });

    res.json(items);
  });

  // Save a new password entry
  app.post('/api/passwords', authenticateToken, async (req, res) => {
    const validated = validateVaultPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const id =
      typeof req.body?.id === 'string' && req.body.id.trim()
        ? req.body.id.trim()
        : crypto.randomUUID();

    const now = new Date();
    const doc = {
      id,
      userId: req.user.userId,
      site: validated.site,
      username: validated.username,
      password: encryptPassword(validated.password),
      createdAt: now,
      updatedAt: now,
    };

    const collection = getDb().collection('passwords');
    await collection.insertOne(doc);

    return res.status(201).json({
      success: true,
      item: {
        id: doc.id,
        site: doc.site,
        username: doc.username,
        password: validated.password,
      },
    });
  });

  // Update an existing password entry
  app.put('/api/passwords/:id', authenticateToken, async (req, res) => {
    const validated = validateVaultPayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }

    const collection = getDb().collection('passwords');
    const result = await collection.updateOne(
      { id: req.params.id, userId: req.user.userId },
      {
        $set: {
          site: validated.site,
          username: validated.username,
          password: encryptPassword(validated.password),
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Password entry not found.' });
    }

    return res.json({
      success: true,
      item: {
        id: req.params.id,
        site: validated.site,
        username: validated.username,
        password: validated.password,
      },
    });
  });

  // Delete a password entry
  app.delete('/api/passwords/:id', authenticateToken, async (req, res) => {
    const collection = getDb().collection('passwords');
    const result = await collection.deleteOne({
      id: req.params.id,
      userId: req.user.userId,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Password entry not found.' });
    }

    return res.json({ success: true });
  });

  // Centralized error handler
  app.use((err, req, res, next) => {
    const status = err.status || 500;
    const message = status >= 500 ? 'Internal server error.' : err.message;
    if (status >= 500) {
      console.error('Unhandled server error:', err);
    }
    res.status(status).json({ error: message });
  });

  return app;
}

async function startServer() {
  validateEnv();

  const client = new MongoClient(process.env.MONGO_URI);
  await client.connect();
  const db = client.db(dbName);
  await db.command({ ping: 1 });

  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('passwords').createIndex({ userId: 1, id: 1 });

  const app = createApp(() => db);
  const server = app.listen(port, () => {
    console.log(`PassOP API listening on http://localhost:${port}`);
  });

  return { app, client, server };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('Failed to start PassOP server:', err.message);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
