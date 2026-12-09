import mongoose from 'mongoose';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_STATUSES
} from '../constants/attendance.constants.js';

const notificationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      default: 'student_absence',
      index: true
    },
    recipient: {
      name: { type: String, trim: true, default: '' },
      email: { type: String, lowercase: true, trim: true, default: '' },
      student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Student',
        default: null,
        index: true
      }
    },
    date: {
      type: Date,
      default: null,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    message: {
      type: String,
      required: true,
      trim: true
    },
    channel: {
      type: String,
      enum: NOTIFICATION_CHANNELS,
      default: 'email',
      index: true
    },
    status: {
      type: String,
      enum: NOTIFICATION_STATUSES,
      default: 'pending',
      index: true
    },
    error: {
      type: String,
      default: null
    },
    metadata: {
      dateKey: { type: String, default: '' },
      section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', default: null },
      attendanceId: { type: mongoose.Schema.Types.ObjectId, ref: 'StudentAttendance', default: null }
    },
    isRead: {
      type: Boolean,
      default: false
    },
    sentAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

notificationSchema.index({ type: 1, 'recipient.student': 1, date: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
