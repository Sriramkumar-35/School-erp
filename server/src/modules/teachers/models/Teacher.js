import mongoose from 'mongoose';
import { generateSequenceId } from '../../../utils/counter.js';

const documentSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, 'Document type is required'],
      trim: true
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true
    },
    url: {
      type: String,
      required: [true, 'Document URL is required']
    },
    publicId: {
      type: String,
      default: null
    }
  },
  { _id: true, timestamps: true }
);

const teacherSchema = new mongoose.Schema(
  {
    // Auto-generated Unique Identifier (e.g. TCH-2026-0001)
    teacherId: {
      type: String,
      unique: true,
      index: true
    },

    // Unique Employee ID
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },

    // Personal Info
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true
    },

    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true
    },

    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required']
    },

    gender: {
      type: String,
      enum: {
        values: ['Male', 'Female', 'Other'],
        message: '{VALUE} is not a valid gender'
      },
      required: [true, 'Gender is required']
    },

    bloodGroup: {
      type: String,
      enum: {
        values: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', null],
        message: '{VALUE} is not a valid blood group'
      },
      default: null
    },

    avatar: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }
    },

    // Professional Info
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
      index: true
    },

    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      index: true
    },

    qualification: {
      type: String,
      required: [true, 'Qualification is required'],
      trim: true
    },

    specialization: {
      type: String,
      trim: true,
      default: ''
    },

    experienceYears: {
      type: Number,
      min: [0, 'Experience years cannot be negative'],
      default: 0
    },

    joiningDate: {
      type: Date,
      default: Date.now
    },

    employmentType: {
      type: String,
      enum: {
        values: ['full-time', 'part-time', 'contract'],
        message: '{VALUE} is not a valid employment type'
      },
      default: 'full-time',
      index: true
    },

    // Subjects they can teach (simple string array for Phase 2)
    subjects: [
      {
        type: String,
        trim: true
      }
    ],

    // Assignment preparation placeholders (to be replaced by ObjectId refs in Phase 3)
    classTeacherOf: {
      type: String,
      trim: true,
      default: ''
    },

    assignedClasses: [
      {
        type: String,
        trim: true
      }
    ],

    // Contact & Address
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true
    },

    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' }
    },

    // Emergency Contact
    emergencyContact: {
      name: { type: String, trim: true, default: '' },
      relation: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' }
    },

    // Lifecycle & Status
    status: {
      type: String,
      enum: {
        values: ['active', 'on-leave', 'inactive', 'resigned'],
        message: '{VALUE} is not a valid status'
      },
      default: 'active',
      index: true
    },

    isArchived: {
      type: Boolean,
      default: false,
      index: true
    },

    // Uploaded Documents
    documents: [documentSchema],

    // Optional User reference reserved for linking a teacher login in a later phase
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    // Audit Info
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for full name
teacherSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Text index for fast multi-field search
teacherSchema.index({
  firstName: 'text',
  lastName: 'text',
  teacherId: 'text',
  employeeId: 'text',
  email: 'text',
  department: 'text',
  subjects: 'text'
});

// Auto-generate teacherId before validation if not already present
teacherSchema.pre('validate', async function (next) {
  if (this.isNew && !this.teacherId) {
    try {
      this.teacherId = await generateSequenceId('TCH', 'teacherId');
      next();
    } catch (err) {
      next(err);
    }
  } else {
    next();
  }
});

export const Teacher = mongoose.model('Teacher', teacherSchema);
export default Teacher;
