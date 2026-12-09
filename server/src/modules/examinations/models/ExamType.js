import mongoose from 'mongoose';
import { EXAM_TYPE_STATUSES } from '../constants/examination.constants.js';

const examTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Exam type name is required'],
      unique: true,
      trim: true,
      index: true
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: ''
    },
    weightage: {
      type: Number,
      min: [0, 'Weightage cannot be negative'],
      max: [100, 'Weightage cannot exceed 100'],
      default: null
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: EXAM_TYPE_STATUSES,
        message: '{VALUE} is not a valid exam type status'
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

export const ExamType = mongoose.model('ExamType', examTypeSchema);
export default ExamType;
