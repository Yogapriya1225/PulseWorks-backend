const router = require('express').Router();
const controller = require('../controllers/taskController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(authenticate);
router.route('/').get(controller.list).post(controller.create);
router.route('/:id').get(controller.get).patch(controller.update).delete(controller.remove);
router.post('/:id/attachments', upload, controller.addAttachment);
router.delete('/:id/attachments/:attachmentId', controller.removeAttachment);

module.exports = router;
