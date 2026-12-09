import mongoose from 'mongoose';
import Counter from './Counter.js';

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

const studentSchema = new mongoose.Schema(
  {
    // Auto-generated Unique Identifier
    studentId: {
      type: String,
      unique: true,
      index: true
    },

    // School Admission Number
    admissionNumber: {
      type: String,
      required: [true, 'Admission number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      index: true
    },

    rollNumber: {
      type: String,
      trim: true,
      default: ''
    },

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

    // Profile photo (Cloudinary)
    avatar: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }
    },

    // Normalized Academic References
    classRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class reference is required'],
      index: true
    },

    sectionRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Section',
      required: [true, 'Section reference is required'],
      index: true
    },

    academicYearRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: [true, 'Academic year reference is required'],
      index: true
    },

    admissionDate: {
      type: Date,
      default: Date.now
    },

    status: {
      type: String,
      enum: {
        values: ['active', 'inactive', 'transferred'],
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

    // Contact Information
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: ''
    },

    phone: {
      type: String,
      trim: true,
      default: ''
    },

    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' }
    },

    // Parent / Guardian Information
    guardian: {
      fatherName: { type: String, trim: true, default: '' },
      motherName: { type: String, trim: true, default: '' },
      guardianName: { type: String, required: [true, 'Guardian name is required'], trim: true },
      relation: { type: String, required: [true, 'Guardian relation is required'], trim: true },
      phone: { type: String, required: [true, 'Guardian phone number is required'], trim: true },
      email: { type: String, lowercase: true, trim: true, default: '' },
      occupation: { type: String, trim: true, default: '' }
    },

    // Emergency Contact
    emergencyContact: {
      name: { type: String, trim: true, default: '' },
      relation: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' }
    },

    // Uploaded Documents
    documents: [documentSchema],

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
studentSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Text index for fast multi-field search
studentSchema.index({
  firstName: 'text',
  lastName: 'text',
  studentId: 'text',
  admissionNumber: 'text'
});

// Auto-generate studentId before validation if not already present
studentSchema.pre('validate', async function (next) {
  if (this.isNew && !this.studentId) {
    try {
      const year = new Date().getFullYear();
      const counterId = `studentId_${year}`;

      const counter = await Counter.findByIdAndUpdate(
        counterId,
        { $inc: { seq: 1 } },
        { new: true, upsert: true }
      );

      const sequenceNumber = String(counter.seq).padStart(4, '0');
      this.studentId = `STU-${year}-${sequenceNumber}`;
      next();
    } catch (err) {
      next(err);
    }
  } else {
    next();
  }
});

export const Student = mongoose.model('Student', studentSchema);
export default Student;
