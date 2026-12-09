import mongoose from 'mongoose';
import { EXAM_SUBJECT_STATUSES } from '../constants/examination.constants.js';

const examSubjectSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam reference is required'],
      index: true
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject reference is required'],
      index: true
    },
    // Empty array indicates the schedule applies to all active sections of exam.class
    sections: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Section'
      }
    ],
    examDate: {
      type: Date,
      required: [true, 'Exam date is required'],
      index: true
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true
    },
    maxMarks: {
      type: Number,
      required: [true, 'Maximum marks are required'],
      min: [1, 'Maximum marks must be at least 1']
    },
    passMarks: {
      type: Number,
      required: [true, 'Pass marks are required'],
      min: [0, 'Pass marks cannot be negative']
    },
    room: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: EXAM_SUBJECT_STATUSES,
        message: '{VALUE} is not a valid exam schedule status'
      },
      default: 'scheduled',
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

// Prevent scheduling the same subject twice within the same exam
examSubjectSchema.index({ exam: 1, subject: 1 }, { unique: true });

export const ExamSubject = mongoose.model('ExamSubject', examSubjectSchema);
export default ExamSubject;
