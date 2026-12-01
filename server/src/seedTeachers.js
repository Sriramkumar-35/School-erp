import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import connectDB from './config/db.js';
import Teacher from './modules/teachers/models/Teacher.js';
import User from './modules/auth/models/User.js';

const SAMPLE_TEACHERS = [
  {
    employeeId: 'EMP-2026-101',
    firstName: 'Dr. Clara',
    lastName: 'Vance',
    dateOfBirth: new Date('1982-03-18'),
    gender: 'Female',
    bloodGroup: 'A+',
    designation: 'Head of Department',
    department: 'Mathematics',
    qualification: 'Ph.D. Mathematics, M.Sc.',
    specialization: 'Calculus & Differential Equations',
    experienceYears: 14,
    joiningDate: new Date('2018-06-15'),
    employmentType: 'full-time',
    subjects: ['Mathematics', 'Advanced Calculus', 'Statistics'],
    classTeacherOf: 'Grade 12 - A',
    assignedClasses: ['Grade 11 - A', 'Grade 12 - A'],
    email: 'clara.vance@schoolerp.com',
    phone: '9876501001',
    address: {
      street: '102 Maple Avenue',
      city: 'Metropolis',
      state: 'NY',
      postalCode: '10001'
    },
    emergencyContact: {
      name: 'Thomas Vance',
      relation: 'Spouse',
      phone: '9876501002'
    },
    status: 'active'
  },
  {
    employeeId: 'EMP-2026-102',
    firstName: 'Rajesh',
    lastName: 'Sharma',
    dateOfBirth: new Date('1987-08-25'),
    gender: 'Male',
    bloodGroup: 'O+',
    designation: 'Senior Lecturer',
    department: 'Science',
    qualification: 'M.Sc. Physics, B.Ed.',
    specialization: 'Electromagnetism & Optics',
    experienceYears: 9,
    joiningDate: new Date('2020-07-01'),
    employmentType: 'full-time',
    subjects: ['Physics', 'General Science'],
    classTeacherOf: 'Grade 10 - B',
    assignedClasses: ['Grade 9 - A', 'Grade 10 - B'],
    email: 'rajesh.sharma@schoolerp.com',
    phone: '9876501003',
    address: {
      street: '45 Cedar Lane',
      city: 'Metropolis',
      state: 'NY',
      postalCode: '10002'
    },
    emergencyContact: {
      name: 'Priya Sharma',
      relation: 'Spouse',
      phone: '9876501004'
    },
    status: 'active'
  },
  {
    employeeId: 'EMP-2026-103',
    firstName: 'Hannah',
    lastName: 'Alvarez',
    dateOfBirth: new Date('1990-11-09'),
    gender: 'Female',
    bloodGroup: 'B+',
    designation: 'PGT English',
    department: 'English',
    qualification: 'M.A. English Literature, B.Ed.',
    specialization: 'Modern Literature & Rhetoric',
    experienceYears: 6,
    joiningDate: new Date('2021-08-10'),
    employmentType: 'full-time',
    subjects: ['English Literature', 'Creative Writing'],
    classTeacherOf: 'Grade 9 - A',
    assignedClasses: ['Grade 9 - A', 'Grade 10 - A'],
    email: 'hannah.alvarez@schoolerp.com',
    phone: '9876501005',
    address: {
      street: '78 Pine Street',
      city: 'Metropolis',
      state: 'NY',
      postalCode: '10003'
    },
    emergencyContact: {
      name: 'Carlos Alvarez',
      relation: 'Brother',
      phone: '9876501006'
    },
    status: 'on-leave'
  },
  {
    employeeId: 'EMP-2026-104',
    firstName: 'David',
    lastName: 'Kim',
    dateOfBirth: new Date('1993-02-14'),
    gender: 'Male',
    bloodGroup: 'AB+',
    designation: 'Lab Instructor',
    department: 'Computer Science',
    qualification: 'B.Tech Computer Science',
    specialization: 'Web Development & Algorithms',
    experienceYears: 4,
    joiningDate: new Date('2023-01-12'),
    employmentType: 'part-time',
    subjects: ['Computer Science', 'Python Programming'],
    classTeacherOf: '',
    assignedClasses: ['Grade 8 - A', 'Grade 9 - B'],
    email: 'david.kim@schoolerp.com',
    phone: '9876501007',
    address: {
      street: '19 Birch Road',
      city: 'Metropolis',
      state: 'NY',
      postalCode: '10004'
    },
    emergencyContact: {
      name: 'Grace Kim',
      relation: 'Mother',
      phone: '9876501008'
    },
    status: 'active'
  },
  {
    employeeId: 'EMP-2026-105',
    firstName: 'Miriam',
    lastName: 'Okafor',
    dateOfBirth: new Date('1985-06-30'),
    gender: 'Female',
    bloodGroup: 'O-',
    designation: 'Visiting Faculty',
    department: 'Social Studies',
    qualification: 'M.A. History',
    specialization: 'World History & Civics',
    experienceYears: 11,
    joiningDate: new Date('2024-04-01'),
    employmentType: 'contract',
    subjects: ['World History', 'Civics'],
    classTeacherOf: '',
    assignedClasses: ['Grade 7 - A', 'Grade 8 - B'],
    email: 'miriam.okafor@schoolerp.com',
    phone: '9876501009',
    address: {
      street: '210 Elm Court',
      city: 'Metropolis',
      state: 'NY',
      postalCode: '10005'
    },
    emergencyContact: {
      name: 'Samuel Okafor',
      relation: 'Spouse',
      phone: '9876501010'
    },
    status: 'inactive'
  }
];

async function seedTeachers() {
  if (process.env.NODE_ENV === 'production') {
    console.error('[Seed:Teachers] Refusing to seed sample teachers in production environment.');
    process.exit(1);
  }

  try {
    await connectDB();
    const adminUser = await User.findOne({ role: 'admin' }).select('_id');

    let createdCount = 0;
    let skippedCount = 0;

    for (const sample of SAMPLE_TEACHERS) {
      const exists = await Teacher.findOne({
        $or: [{ employeeId: sample.employeeId }, { email: sample.email }]
      });

      if (exists) {
        console.log(`[Seed:Teachers] Skipping existing teacher: ${sample.employeeId} (${sample.email})`);
        skippedCount++;
        continue;
      }

      const teacher = new Teacher({
        ...sample,
        createdBy: adminUser?._id || null
      });
      await teacher.save();
      console.log(
        `[Seed:Teachers] Seeded ${teacher.teacherId} | ${teacher.fullName} (${teacher.department} - ${teacher.status})`
      );
      createdCount++;
    }

    console.log(
      `\n[Seed:Teachers] Done! Created: ${createdCount}, Skipped: ${skippedCount}`
    );
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('[Seed:Teachers] Error seeding teachers:', error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seedTeachers();
