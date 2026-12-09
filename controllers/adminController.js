const User = require('../models/User');

exports.listUsers = async (req, res) => {
  const pageNumber = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const pageSize = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const [users, total] = await Promise.all([
    User.find()
      .sort({ createdAt: 1, _id: 1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
    User.countDocuments(),
  ]);
  res.json({
    users: users.map((user) => user.toPublic()),
    page: pageNumber,
    limit: pageSize,
    total,
    totalPages: Math.max(Math.ceil(total / pageSize), 1),
  });
};
