import mongoose from 'mongoose';
import { EXAM_STATUSES } from '../constants/examination.constants.js';

const examAuditEntrySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ['lock', 'unlock', 'publish', 'unpublish', 'status_change', 'archive'],
      required: true
    },
    reason: {
      type: String,
      trim: true,
      default: ''
    },
    previousState: {
      type: String,
      trim: true,
      default: ''
    },
    newState: {
      type: String,
      trim: true,
      default: ''
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    performedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const examSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Exam name is required'],
      trim: true,
      index: true
    },
    examType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExamType',
      required: [true, 'Exam type reference is required'],
      index: true
    },
    academicYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: [true, 'Academic year reference is required'],
      index: true
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class reference is required'],
      index: true
    },
    gradingScale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GradingScale',
      required: [true, 'Grading scale reference is required']
    },
    startDate: {
      type: Date,
      required: [true, 'Exam start date is required']
    },
    endDate: {
      type: Date,
      required: [true, 'Exam end date is required']
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: EXAM_STATUSES,
        message: '{VALUE} is not a valid exam status'
      },
      default: 'draft',
      index: true
    },
    isMarksLocked: {
      type: Boolean,
      default: false,
      index: true
    },
    published: {
      type: Boolean,
      default: false,
      index: true
    },
    publishedAt: {
      type: Date,
      default: null
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    auditTrail: {
      type: [examAuditEntrySchema],
      default: []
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

// Prevent duplicate exam names for the same class and academic year
examSchema.index({ name: 1, academicYear: 1, class: 1 }, { unique: true });

export const Exam = mongoose.model('Exam', examSchema);
export default Exam;
