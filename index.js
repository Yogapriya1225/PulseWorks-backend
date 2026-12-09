const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const { port, clientOrigin } = require('./config/env');
const connect = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.use(
  cors({
    origin: [clientOrigin, 'https://pulseworks-ai-1209.netlify.app'],
    credentials: true,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/', (_req, res) => {
  res.json({ message: 'PulseWorks API is running' });
});

app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/tasks', require('./routes/taskRoutes'));
app.use('/api/v1/admin', require('./routes/adminRoutes'));
app.use(notFound);
app.use(errorHandler);

connect()
  .then(() => {
    console.log('MongoDB connected successfully.');
    app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
