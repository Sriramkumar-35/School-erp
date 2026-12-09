import mongoose from 'mongoose';
import { STUDENT_ATTENDANCE_STATUSES } from '../constants/attendance.constants.js';
import { auditEntrySchema } from './auditTrail.schema.js';

const studentAttendanceSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
      index: true
    },
    section: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: [true, 'Section reference is required'],
      index: true
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class reference is required'],
      index: true
    },
    academicYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: [true, 'Academic year reference is required'],
      index: true
    },
    date: {
      type: Date,
      required: [true, 'Attendance date is required'],
      index: true
    },
    status: {
      type: String,
      enum: {
        values: STUDENT_ATTENDANCE_STATUSES,
        message: '{VALUE} is not a valid student attendance status'
      },
      required: [true, 'Attendance status is required'],
      index: true
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
    },
    markedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    auditTrail: [auditEntrySchema]
  },
  {
    timestamps: true
  }
);

// Prevent duplicate attendance records for the same student on the same date
studentAttendanceSchema.index({ student: 1, date: 1 }, { unique: true });
studentAttendanceSchema.index({ section: 1, date: 1 });
studentAttendanceSchema.index({ academicYear: 1, date: 1 });

export const StudentAttendance = mongoose.model('StudentAttendance', studentAttendanceSchema);
export default StudentAttendance;
