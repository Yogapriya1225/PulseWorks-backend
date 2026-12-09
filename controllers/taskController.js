const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const { uploadDir } = require('../config/env');
const { STATUSES, PRIORITIES, ALLOWED_MIME } = require('../config/constants');

const EDITABLE_FIELDS = ['title', 'description', 'status', 'priority', 'dueDate'];

const createHttpError = (status, message) => Object.assign(new Error(message), { status });

const pickEditableFields = (body = {}) =>
  Object.fromEntries(
    EDITABLE_FIELDS
      .filter((field) => body[field] !== undefined)
      .map((field) => [field, body[field]])
  );

function validateFieldTypes(data) {
  for (const key of ['title', 'description']) {
    if (data[key] !== undefined && typeof data[key] !== 'string') {
      throw createHttpError(400, `${key} must be text`);
    }
  }
  if (data.dueDate === '') data.dueDate = null;
}

async function findTask(id) {
  const task = mongoose.isValidObjectId(id) ? await Task.findById(id) : null;
  if (!task) throw createHttpError(404, 'Task not found');
  return task;
}

const getActorName = async (req) => (await User.findById(req.user.id))?.email || 'Unknown user';

const deleteUploadedFile = (fileName) => fs.rm(path.join(uploadDir, fileName), { force: true });

const hasValidImageSignature = (buffer, mimeType) => {
  const signature = mimeType === 'image/png' ? '89504e470d0a1a0a' : 'ffd8ff';
  return buffer.toString('hex', 0, signature.length / 2) === signature;
};

exports.list = async (req, res) => {
  const filter = {};
  const { status, priority } = req.query;
  if (status !== undefined) {
    if (!STATUSES.includes(status)) throw createHttpError(400, 'Invalid status filter');
    filter.status = status;
  }
  if (priority !== undefined) {
    if (!PRIORITIES.includes(priority)) throw createHttpError(400, 'Invalid priority filter');
    filter.priority = priority;
  }
  res.json({ tasks: await Task.find(filter).sort({ createdAt: -1 }) });
};

exports.create = async (req, res) => {
  const taskData = pickEditableFields(req.body);
  validateFieldTypes(taskData);
  const task = await Task.create({
    ...taskData,
    createdBy: req.user.id,
    activity: [{ message: 'Task created', actor: await getActorName(req) }],
  });
  res.status(201).json({ task });
};

exports.get = async (req, res) => {
  res.json({ task: await findTask(req.params.id) });
};

exports.update = async (req, res) => {
  const task = await findTask(req.params.id);
  const updates = pickEditableFields(req.body);
  validateFieldTypes(updates);
  if (!Object.keys(updates).length) throw createHttpError(400, 'No editable fields supplied');
  const previousStatus = task.status;
  task.set(updates);
  if (task.isModified()) {
    const message =
      task.status !== previousStatus
        ? `Status changed: ${previousStatus} → ${task.status}`
        : 'Task updated';
    task.activity.push({ message, actor: await getActorName(req) });
    await task.save();
  }
  res.json({ task });
};

exports.remove = async (req, res) => {
  const task = await findTask(req.params.id);
  await task.deleteOne();
  await Promise.all(task.attachments.map((attachment) => deleteUploadedFile(attachment.storedName)));
  res.json({ message: 'Task deleted' });
};

exports.addAttachment = async (req, res) => {
  const task = await findTask(req.params.id);
  const { file } = req;
  if (!file) throw createHttpError(400, 'No file uploaded (use the "file" field)');
  if (!hasValidImageSignature(file.buffer, file.mimetype)) {
    throw createHttpError(400, 'File content is not a valid PNG or JPG');
  }
  const storedName = crypto.randomUUID() + ALLOWED_MIME[file.mimetype];
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, storedName), file.buffer);
  try {
    task.attachments.push({
      originalName: file.originalname,
      storedName,
      mimeType: file.mimetype,
      size: file.size,
    });
    task.activity.push({ message: `Attached ${file.originalname}`, actor: await getActorName(req) });
    await task.save();
  } catch (err) {
    await deleteUploadedFile(storedName);
    throw err;
  }
  res.status(201).json({ task });
};

exports.removeAttachment = async (req, res) => {
  const task = await findTask(req.params.id);
  const attachment = task.attachments.id(req.params.attachmentId);
  if (!attachment) throw createHttpError(404, 'Attachment not found');
  const { storedName, originalName } = attachment;
  attachment.deleteOne();
  task.activity.push({ message: `Removed ${originalName}`, actor: await getActorName(req) });
  await task.save();
  await deleteUploadedFile(storedName);
  res.json({ task });
};
