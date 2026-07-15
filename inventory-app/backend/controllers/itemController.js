const Item = require('../models/Item');
const ChangeLog = require('../models/ChangeLog');
const asyncHandler = require('../utils/asyncHandler');

// Fields a client is allowed to change via update; anything else (sku, qrToken,
// createdBy, timestamps) is server-controlled and silently ignored.
const EDITABLE_FIELDS = ['name', 'description', 'category', 'price', 'quantity', 'lowStockThreshold', 'thumbnailUrl'];

function userSnapshot(user) {
  return { name: user.name, email: user.email };
}

// @route GET /api/items
const listItems = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const search = req.query.search;
  const lowStockOnly = req.query.lowStockOnly === 'true';

  const filter = { isArchived: false };
  if (search) {
    filter.$text = { $search: search };
  }
  if (lowStockOnly) {
    filter.$expr = { $lte: ['$quantity', '$lowStockThreshold'] };
  }

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('createdBy', 'name email'),
    Item.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    },
  });
});

// @route GET /api/items/:id
const getItem = asyncHandler(async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id, isArchived: false }).populate('createdBy', 'name email');
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }
  res.status(200).json({ success: true, data: { item } });
});

// @route POST /api/items
const createItem = asyncHandler(async (req, res) => {
  const payload = {};
  EDITABLE_FIELDS.forEach((field) => {
    if (req.body[field] !== undefined) payload[field] = req.body[field];
  });
  payload.createdBy = req.user._id;

  const item = await Item.create(payload);

  await ChangeLog.create({
    item: item._id,
    user: req.user._id,
    userSnapshot: userSnapshot(req.user),
    action: 'create',
    ipAddress: req.ip,
  });

  res.status(201).json({ success: true, data: { item } });
});

// @route PATCH /api/items/:id
// Diffs the incoming payload against the current document and writes one
// ChangeLog entry per changed field, capturing user id, timestamp (via
// schema timestamps), and the exact before/after values.
const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id, isArchived: false });
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }

  const changeEntries = [];

  EDITABLE_FIELDS.forEach((field) => {
    if (req.body[field] === undefined) return;

    const oldValue = item[field];
    let newValue = req.body[field];

    // Normalize numeric fields for a fair comparison.
    if (field === 'price') newValue = Math.round(parseFloat(newValue) * 100) / 100;
    if (field === 'quantity' || field === 'lowStockThreshold') newValue = parseInt(newValue, 10);

    const changed = field === 'price' ? oldValue !== newValue : String(oldValue) !== String(newValue);

    if (changed) {
      changeEntries.push({
        item: item._id,
        user: req.user._id,
        userSnapshot: userSnapshot(req.user),
        action: 'update',
        field,
        oldValue,
        newValue,
        ipAddress: req.ip,
      });
      item[field] = newValue;
    }
  });

  if (changeEntries.length === 0) {
    return res.status(200).json({ success: true, message: 'No changes detected.', data: { item } });
  }

  await item.save();
  await ChangeLog.insertMany(changeEntries);

  res.status(200).json({ success: true, data: { item } });
});

// @route DELETE /api/items/:id
// Soft delete only — inventory items are archived, never hard-deleted, so
// historical change tracking always remains intact and auditable.
const archiveItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || item.isArchived) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }

  item.isArchived = true;
  await item.save();

  await ChangeLog.create({
    item: item._id,
    user: req.user._id,
    userSnapshot: userSnapshot(req.user),
    action: 'archive',
    ipAddress: req.ip,
  });

  res.status(200).json({ success: true, message: 'Item archived.' });
});

// @route GET /api/items/:id/history
const getItemHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 50;

  const [history, total] = await Promise.all([
    ChangeLog.find({ item: req.params.id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    ChangeLog.countDocuments({ item: req.params.id }),
  ]);

  res.status(200).json({
    success: true,
    data: { history, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  });
});

module.exports = { listItems, getItem, createItem, updateItem, archiveItem, getItemHistory };
