import mongoose from 'mongoose';

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required (e.g. Grade 10)'],
      unique: true,
      trim: true,
      index: true
    },
    level: {
      type: Number,
      required: [true, 'Class level/order is required'],
      unique: true,
      min: [0, 'Level must be 0 or greater'],
      index: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: '{VALUE} is not a valid class status'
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

export const Class = mongoose.model('Class', classSchema);
export default Class;
