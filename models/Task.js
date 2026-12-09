const mongoose = require('mongoose');
const { STATUSES, PRIORITIES } = require('../config/constants');

const attachmentSchema = new mongoose.Schema({
  originalName: { type: String, required: true },
  storedName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now },
});

const activitySchema = new mongoose.Schema({
  message: { type: String, required: true },
  actor: { type: String, required: true },
  at: { type: Date, default: Date.now },
});

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title must be 3-120 characters'],
      trim: true,
      minlength: [3, 'Title must be 3-120 characters'],
      maxlength: [120, 'Title must be 3-120 characters'],
    },
    description: { type: String, default: '' },
    status: { type: String, enum: STATUSES, default: 'To do' },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    dueDate: { type: Date, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    attachments: [attachmentSchema],
    activity: [activitySchema],
  },
  { timestamps: true }
);

// Never expose server-side file names to clients.
taskSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.attachments?.forEach((a) => delete a.storedName);
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Task', taskSchema);
