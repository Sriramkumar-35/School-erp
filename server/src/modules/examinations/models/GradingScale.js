import mongoose from 'mongoose';
import { EXAM_SCALE_STATUSES } from '../constants/examination.constants.js';

const gradingBandSchema = new mongoose.Schema(
  {
    minPercent: {
      type: Number,
      required: [true, 'Minimum percentage is required'],
      min: [0, 'Minimum percentage cannot be below 0'],
      max: [100, 'Minimum percentage cannot exceed 100']
    },
    maxPercent: {
      type: Number,
      required: [true, 'Maximum percentage is required'],
      min: [0, 'Maximum percentage cannot be below 0'],
      max: [100, 'Maximum percentage cannot exceed 100']
    },
    grade: {
      type: String,
      required: [true, 'Grade label is required'],
      trim: true,
      uppercase: true
    },
    gradePoint: {
      type: Number,
      min: [0, 'Grade point cannot be negative'],
      default: 0
    },
    remark: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { _id: false }
);

const gradingScaleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Grading scale name is required'],
      unique: true,
      trim: true,
      index: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    bands: {
      type: [gradingBandSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Grading scale must contain at least one band'
      }
    },
    isDefault: {
      type: Boolean,
      default: false
    },
    status: {
      type: String,
      enum: {
        values: EXAM_SCALE_STATUSES,
        message: '{VALUE} is not a valid grading scale status'
      },
      default: 'active',
      index: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true
  }
);

// Enforce at DB level that at most one grading scale is marked isDefault: true
gradingScaleSchema.index(
  { isDefault: 1 },
  { unique: true, partialFilterExpression: { isDefault: true } }
);

export const GradingScale = mongoose.model('GradingScale', gradingScaleSchema);
export default GradingScale;
