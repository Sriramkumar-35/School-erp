import mongoose from 'mongoose';
import { HOLIDAY_TYPES } from '../constants/attendance.constants.js';

const holidaySchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Holiday date is required'],
      unique: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Holiday name is required'],
      trim: true
    },
    type: {
      type: String,
      enum: {
        values: HOLIDAY_TYPES,
        message: '{VALUE} is not a valid holiday type'
      },
      default: 'school',
      index: true
    },
    isWorkingDay: {
      type: Boolean,
      default: false
    },
    academicYear: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      default: null,
      index: true
    },
    remarks: {
      type: String,
      trim: true,
      default: ''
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

export const Holiday = mongoose.model('Holiday', holidaySchema);
export default Holiday;
