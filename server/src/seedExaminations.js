import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import connectDB from './config/db.js';
import GradingScale from './modules/examinations/models/GradingScale.js';
import ExamType from './modules/examinations/models/ExamType.js';
import User from './modules/auth/models/User.js';
import {
  DEFAULT_GRADING_BANDS,
  DEFAULT_EXAM_TYPES
} from './modules/examinations/constants/examination.constants.js';

const seedExaminations = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Refusing to run development examination seed in production mode.');
    process.exit(1);
  }

  try {
    await connectDB();
    const admin = await User.findOne({ role: 'admin' }).select('_id');

    const scaleName = 'Standard Percentage Scale';
    const existingDefault = await GradingScale.findOne({ isDefault: true });
    let scale = await GradingScale.findOne({ name: scaleName });

    if (!scale) {
      scale = await GradingScale.create({
        name: scaleName,
        description: 'Default percentage-based grading scale (A+ to F)',
        bands: DEFAULT_GRADING_BANDS,
        isDefault: !existingDefault,
        status: 'active',
        createdBy: admin?._id
      });
      console.log(`✅ Created grading scale: ${scale.name} (default: ${scale.isDefault})`);
    } else {
      console.log(`ℹ️  Grading scale already exists: ${scale.name}`);
    }

    let createdTypes = 0;
    for (const item of DEFAULT_EXAM_TYPES) {
      const exists = await ExamType.findOne({ name: new RegExp(`^${item.name}$`, 'i') });
      if (!exists) {
        await ExamType.create({
          ...item,
          status: 'active',
          createdBy: admin?._id
        });
        createdTypes++;
      }
    }

    console.log(`✅ Exam types checked (${createdTypes} created, ${DEFAULT_EXAM_TYPES.length} total defaults).`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding examinations:', error.message);
    process.exit(1);
  }
};

seedExaminations();
