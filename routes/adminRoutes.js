const router = require('express').Router();
const controller = require('../controllers/adminController');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('admin'));
router.get('/users', controller.listUsers);

module.exports = router;
