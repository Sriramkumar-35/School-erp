import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './modules/auth/models/User.js';

export const seedAdmin = async () => {
  try {
    await connectDB();

    const adminName = process.env.ADMIN_NAME || 'Super Admin';
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@schoolerp.com').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log(`[Seed] Admin already exists with email: ${adminEmail}`);
      process.exit(0);
    }

    const admin = new User({
      name: adminName,
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true
    });

    await admin.save();
    console.log(`[Seed] Initial Admin user seeded successfully!`);
    console.log(`[Seed] Email:    ${adminEmail}`);
    console.log(`[Seed] Password: ${adminPassword}`);
    console.log(`[Seed] Role:     admin`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error during seeding:', error.message);
    process.exit(1);
  }
};

seedAdmin();
