const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const mongoose = require('mongoose');
const { port, clientOrigin } = require('./config/env');
const connect = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const allowedOrigins = [
  ...clientOrigin.split(',').map((origin) => origin.trim().replace(/\/+$/, '')),
  'https://pulseworks-ai-1209.netlify.app',
].filter(Boolean);

const app = express();
app.set('trust proxy', 1);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ''))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/', (_req, res) => {
  const states = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  res.json({
    message: 'PulseWorks API is running',
    database: states[mongoose.connection.readyState] || 'disconnected',
  });
});

app.use('/api/v1', (_req, res, next) => {
  if (mongoose.connection.readyState === 0) {
    return res.status(503).json({ message: 'Database connection unavailable. Please try again shortly.' });
  }
  return next();
});

app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/tasks', require('./routes/taskRoutes'));
app.use('/api/v1/admin', require('./routes/adminRoutes'));
app.use(notFound);
app.use(errorHandler);

function connectWithRetry() {
  connect()
    .then(() => {
      console.log('MongoDB connected successfully.');
    })
    .catch((err) => {
      console.error('Could not connect to MongoDB:', err.message);
      setTimeout(connectWithRetry, 5000);
    });
}

app.listen(port, '0.0.0.0', () => {
  console.log(`API listening on http://0.0.0.0:${port}`);
});

connectWithRetry();
