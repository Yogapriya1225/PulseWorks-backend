const path = require('path');
const dns = require('node:dns');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set (copy .env.example to .env)');

const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);
const dnsServers = (process.env.DNS_SERVERS || '')
  .split(',')
  .map((server) => server.trim())
  .filter(Boolean);
if (dnsServers.length && !isProduction) dns.setServers(dnsServers);

module.exports = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/pulseworks',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  isProduction,
  uploadDir: path.join(__dirname, '..', 'uploads'),
};
