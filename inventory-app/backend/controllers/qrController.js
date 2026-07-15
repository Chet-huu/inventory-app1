const Item = require('../models/Item');
const asyncHandler = require('../utils/asyncHandler');
const { generateQRDataUrl, generateQRBuffer } = require('../utils/qrGenerator');

// @route GET /api/items/:id/qrcode
// Returns a base64 PNG data URL for embedding in the frontend (<img src="...">).
// Authenticated route: only logged-in admin/employee users generate/view the code from the app UI.
const getItemQRCode = asyncHandler(async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id, isArchived: false });
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }

  const dataUrl = await generateQRDataUrl(item.qrToken);
  res.status(200).json({ success: true, data: { qrCode: dataUrl } });
});

// @route GET /api/items/:id/qrcode/download
// Streams the QR as a downloadable PNG file.
const downloadItemQRCode = asyncHandler(async (req, res) => {
  const item = await Item.findOne({ _id: req.params.id, isArchived: false });
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found.' });
  }

  const buffer = await generateQRBuffer(item.qrToken);
  res.set({
    'Content-Type': 'image/png',
    'Content-Disposition': `attachment; filename="${item.sku}-qr.png"`,
  });
  res.send(buffer);
});

// @route GET /api/items/scan/:token
// Authenticated endpoint (admin/employee only) that the printed/displayed QR
// code resolves to. Always reads the item fresh, so a code printed once
// continues to reflect the latest price and quantity indefinitely without
// ever being regenerated. Anyone without a valid session — i.e. anyone who
// isn't an admin or employee of this app — gets a 401, not item data.
const resolveScan = asyncHandler(async (req, res) => {
  const item = await Item.findOne({ qrToken: req.params.token, isArchived: false }).select(
    'name sku description category price quantity updatedAt'
  );

  if (!item) {
    return res.status(404).json({ success: false, message: 'This item no longer exists.' });
  }

  res.status(200).json({
    success: true,
    data: {
      item: {
        name: item.name,
        sku: item.sku,
        description: item.description,
        category: item.category,
        price: item.price,
        quantity: item.quantity,
        lastUpdated: item.updatedAt,
      },
    },
  });
});

module.exports = { getItemQRCode, downloadItemQRCode, resolveScan };
