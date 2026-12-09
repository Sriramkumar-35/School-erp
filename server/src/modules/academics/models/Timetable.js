import mongoose from 'mongoose';

const timetableSchema = new mongoose.Schema(
  {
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
    day: {
      type: String,
      enum: {
        values: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        message: '{VALUE} is not a valid school day'
      },
      required: [true, 'Day of week is required'],
      index: true
    },
    periodNumber: {
      type: Number,
      required: [true, 'Period number is required'],
      min: [1, 'Period number must be at least 1'],
      max: [12, 'Period number cannot exceed 12']
    },
    startTime: {
      type: String,
      required: [true, 'Start time (HH:mm) is required'],
      trim: true
    },
    endTime: {
      type: String,
      required: [true, 'End time (HH:mm) is required'],
      trim: true
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject reference is required']
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher reference is required'],
      index: true
    },
    room: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: '{VALUE} is not a valid timetable status'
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

// Conflict check 1: A section cannot have two subjects in the same period on the same day & year
timetableSchema.index(
  { academicYear: 1, section: 1, day: 1, periodNumber: 1 },
  { unique: true }
);

// Conflict check 2: A teacher cannot be booked in two sections in the same period on the same day & year
timetableSchema.index(
  { academicYear: 1, teacher: 1, day: 1, periodNumber: 1 },
  { unique: true }
);

export const Timetable = mongoose.model('Timetable', timetableSchema);
export default Timetable;
