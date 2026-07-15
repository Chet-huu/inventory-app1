const mongoose = require('mongoose');
const crypto = require('crypto');

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
      maxlength: [200, 'Name cannot exceed 200 characters'],
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      // Generated server-side by default; never trust a client-supplied SKU on create.
      default: () => `SKU-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Uncategorized',
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      set: (v) => Math.round(v * 100) / 100, // avoid floating point drift on currency
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be a whole number',
      },
    },
    lowStockThreshold: {
      type: Number,
      default: 10,
      min: 0,
    },
    thumbnailUrl: {
      type: String,
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // QR code identity: a stable random token embedded in the QR payload.
    // The QR image itself never needs regenerating when price/quantity change
    // because it only ever encodes a URL pointing at this token.
    qrToken: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(16).toString('hex'),
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

itemSchema.virtual('isLowStock').get(function isLowStock() {
  return this.quantity <= this.lowStockThreshold;
});

itemSchema.set('toJSON', { virtuals: true });
itemSchema.set('toObject', { virtuals: true });

itemSchema.index({ name: 'text', sku: 'text', category: 'text' });

module.exports = mongoose.model('Item', itemSchema);
