const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { jwtSecret, jwtExpiresIn, isProduction } = require('../config/env');

const cookieOptions = {
  httpOnly: true,
  sameSite: isProduction ? 'none' : 'strict',
  secure: isProduction,
};

function sendSession(res, statusCode, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
  res.cookie('token', token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 });
  res.status(statusCode).json({ token, user: user.toPublic() });
}

function readCredentials(requestBody = {}) {
  const { email, password } = requestBody;
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) return null;
  return { email: email.trim().toLowerCase(), password };
}

exports.signup = async (req, res) => {
  const credentials = readCredentials(req.body);
  if (!credentials) return res.status(400).json({ message: 'Email and password are required' });
  if (credentials.password.length < 8 || Buffer.byteLength(credentials.password) > 72) {
    return res.status(400).json({ message: 'Password must be 8-72 characters' });
  }
  if (await User.exists({ email: credentials.email })) {
    return res.status(400).json({ message: 'An account with this email already exists' });
  }
  const passwordHash = await bcrypt.hash(credentials.password, await bcrypt.genSalt(12));
  // Role is never read from the request body.
  const user = await User.create({ email: credentials.email, passwordHash });
  sendSession(res, 201, user);
};

exports.login = async (req, res) => {
  const credentials = readCredentials(req.body);
  if (!credentials) return res.status(400).json({ message: 'Email and password are required' });
  const user = await User.findOne({ email: credentials.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(credentials.password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  sendSession(res, 200, user);
};

exports.logout = (_req, res) => {
  res.clearCookie('token', cookieOptions);
  res.status(200).json({ message: 'Logged out' });
};

exports.me = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: 'Account no longer exists' });
  res.json({ user: user.toPublic() });
};
