const mongoose = require('mongoose');

// One document per changed field, per save, so history reads as a clean
// timeline: "Priya changed quantity 50 -> 42 at 09:14".
const changeLogSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userSnapshot: {
      // Denormalized so history still reads sensibly if the user is later deleted/renamed.
      name: { type: String, required: true },
      email: { type: String, required: true },
    },
    action: {
      type: String,
      enum: ['create', 'update', 'archive', 'restore'],
      required: true,
    },
    field: {
      type: String, // e.g. 'price', 'quantity', 'description'; null for create/archive
    },
    oldValue: mongoose.Schema.Types.Mixed,
    newValue: mongoose.Schema.Types.Mixed,
    ipAddress: {
      type: String,
    },
  },
  { timestamps: true }
);

changeLogSchema.index({ item: 1, createdAt: -1 });

// Audit records are append-only: block mutation and deletion at the model layer.
changeLogSchema.pre(['updateOne', 'findOneAndUpdate', 'updateMany'], function blockMutation(next) {
  next(new Error('ChangeLog entries are immutable and cannot be updated.'));
});
changeLogSchema.pre(['deleteOne', 'findOneAndDelete', 'deleteMany'], function blockDeletion(next) {
  next(new Error('ChangeLog entries are immutable and cannot be deleted.'));
});

module.exports = mongoose.model('ChangeLog', changeLogSchema);
