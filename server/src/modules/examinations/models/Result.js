import mongoose from 'mongoose';
import { RESULT_STATUSES, SUBJECT_RESULT_STATUSES } from '../constants/examination.constants.js';

const subjectResultSnapshotSchema = new mongoose.Schema(
  {
    examSubject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExamSubject',
      required: true
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: true
    },
    subjectName: { type: String, required: true, trim: true },
    subjectCode: { type: String, required: true, trim: true },
    maxMarks: { type: Number, required: true },
    passMarks: { type: Number, required: true },
    rawMarks: { type: Number, default: null },
    graceMarks: { type: Number, default: 0 },
    finalMarks: { type: Number, default: null },
    percentage: { type: Number, default: 0 },
    grade: { type: String, default: 'N/A' },
    gradePoint: { type: Number, default: 0 },
    remark: { type: String, default: '' },
    isAbsent: { type: Boolean, default: false },
    isExempt: { type: Boolean, default: false },
    status: {
      type: String,
      enum: SUBJECT_RESULT_STATUSES,
      required: true
    },
    teacherName: { type: String, default: '' }
  },
  { _id: false }
);

const resultSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
      required: [true, 'Exam reference is required'],
      index: true
    },
    academicYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
      index: true
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
      index: true
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: true,
      index: true
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
      index: true
    },
    gradingScale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GradingScale',
      required: true
    },
    totalObtained: { type: Number, required: true, default: 0 },
    totalMaxMarks: { type: Number, required: true, default: 0 },
    graceAppliedTotal: { type: Number, default: 0 },
    percentage: { type: Number, required: true, default: 0 },
    grade: { type: String, required: true, default: 'N/A' },
    gradePoint: { type: Number, default: 0 },
    overallRemark: { type: String, default: '' },
    rank: { type: Number, default: null }, // Class-wide rank
    sectionRank: { type: Number, default: null }, // Section-wise rank
    isPassed: { type: Boolean, required: true, default: false, index: true },
    resultStatus: {
      type: String,
      enum: RESULT_STATUSES,
      required: true,
      index: true
    },
    subjectResults: {
      type: [subjectResultSnapshotSchema],
      default: []
    },
    attendanceSnapshot: {
      totalMarked: { type: Number, default: 0 },
      countedDays: { type: Number, default: 0 },
      weightedPresent: { type: Number, default: 0 },
      absent: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 },
      threshold: { type: Number, default: 75 }
    },
    publishedAt: { type: Date, default: Date.now },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  {
    timestamps: true
  }
);

// One frozen result document per student per exam
resultSchema.index({ exam: 1, student: 1 }, { unique: true });
resultSchema.index({ exam: 1, percentage: -1, totalObtained: -1 });

export const Result = mongoose.model('Result', resultSchema);
export default Result;
