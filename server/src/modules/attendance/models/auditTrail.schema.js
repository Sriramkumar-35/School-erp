import mongoose from 'mongoose';

export const auditEntrySchema = new mongoose.Schema(
  {
    previousStatus: {
      type: String,
      required: true,
      trim: true
    },
    newStatus: {
      type: String,
      required: true,
      trim: true
    },
    previousRemarks: {
      type: String,
      default: ''
    },
    newRemarks: {
      type: String,
      default: ''
    },
    reason: {
      type: String,
      trim: true,
      default: ''
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);
