// Promotes an existing account: npm run make-admin -- user@example.com
const mongoose = require('mongoose');
const connect = require('./db');
const User = require('../models/User');

(async () => {
  const email = (process.argv[2] || '').trim().toLowerCase();
  if (!email) throw new Error('Usage: npm run make-admin -- user@example.com');
  await connect();
  const user = await User.findOneAndUpdate({ email }, { role: 'admin' });
  if (!user) throw new Error(`No account found for ${email}`);
  console.log(`${email} is now an admin. Log out and log in again to apply.`);
})()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
