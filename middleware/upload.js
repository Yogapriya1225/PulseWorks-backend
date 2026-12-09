const multer = require('multer');
const { MAX_FILE_SIZE, ALLOWED_MIME } = require('../config/constants');

// Held in memory so content can be verified before anything touches disk.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  defParamCharset: 'utf8',
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME[file.mimetype]) return cb(null, true);
    const err = new Error('Only PNG and JPG files are allowed');
    err.status = 400;
    cb(err);
  },
});

module.exports = upload.single('file');
