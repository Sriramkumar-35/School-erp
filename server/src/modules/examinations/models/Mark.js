import mongoose from 'mongoose';

const markAuditEntrySchema = new mongoose.Schema(
  {
    previousMarks: { type: Number, default: null },
    newMarks: { type: Number, default: null },
    previousIsAbsent: { type: Boolean, default: false },
    newIsAbsent: { type: Boolean, default: false },
    previousIsExempt: { type: Boolean, default: false },
    newIsExempt: { type: Boolean, default: false },
    reason: { type: String, trim: true, default: '' },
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

const markSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam reference is required'],
      index: true
    },
    examSubject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExamSubject',
      required: [true, 'Exam subject reference is required'],
      index: true
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject reference is required'],
      index: true
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: [true, 'Section reference is required'],
      index: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
      index: true
    },
    marksObtained: {
      type: Number,
      default: null,
      min: [0, 'Marks obtained cannot be negative']
    },
    isAbsent: {
      type: Boolean,
      default: false
    },
    isExempt: {
      type: Boolean,
      default: false
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
    },
    enteredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    auditTrail: {
      type: [markAuditEntrySchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

// Unique mark record per exam + subject + student
markSchema.index({ exam: 1, subject: 1, student: 1 }, { unique: true });

export const Mark = mongoose.model('Mark', markSchema);
export default Mark;
