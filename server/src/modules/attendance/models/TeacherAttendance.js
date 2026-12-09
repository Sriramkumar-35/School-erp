import mongoose from 'mongoose';
import { TEACHER_ATTENDANCE_STATUSES } from '../constants/attendance.constants.js';
import { auditEntrySchema } from './auditTrail.schema.js';

const teacherAttendanceSchema = new mongoose.Schema(
  {
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher reference is required'],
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
        values: TEACHER_ATTENDANCE_STATUSES,
        message: '{VALUE} is not a valid teacher attendance status'
      },
      required: [true, 'Attendance status is required'],
      index: true
    },
    checkInTime: {
      type: String,
      trim: true,
      default: ''
    },
    checkOutTime: {
      type: String,
      trim: true,
      default: ''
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

// Prevent duplicate attendance records for the same teacher on the same date
teacherAttendanceSchema.index({ teacher: 1, date: 1 }, { unique: true });

export const TeacherAttendance = mongoose.model('TeacherAttendance', teacherAttendanceSchema);
export default TeacherAttendance;
