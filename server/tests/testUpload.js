import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';

const PORT = 5056;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function testUpload() {
  console.log('--- Testing Multipart / File Upload Flow ---');
  await connectDB();
  const server = app.listen(PORT);

  try {
    // 1. Login
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'Admin@123456' })
    });
    const { data: { token } } = await loginRes.json();

    // 2. Prepare FormData with simulated avatar & document
    const formData = new FormData();
    formData.append('admissionNumber', 'ADM-2026-UPLOAD');
    formData.append('firstName', 'Marcus');
    formData.append('lastName', 'Vance');
    formData.append('dateOfBirth', '2011-03-15');
    formData.append('gender', 'Male');
    formData.append('grade', 'Grade 9');
    formData.append('section', 'C');
    formData.append('academicYear', '2026-2027');
    formData.append('guardian', JSON.stringify({
      guardianName: 'Arthur Vance',
      relation: 'Father',
      phone: '9888877777'
    }));

    // Dummy avatar file
    const fakeImageBuffer = new Uint8Array([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46]);
    const avatarBlob = new Blob([fakeImageBuffer], { type: 'image/jpeg' });
    formData.append('avatar', avatarBlob, 'avatar.jpg');

    // Dummy document file
    const fakeDocBuffer = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31, 0x2E, 0x34]);
    const docBlob = new Blob([fakeDocBuffer], { type: 'application/pdf' });
    formData.append('documents', docBlob, 'birth_certificate.pdf');

    const res = await fetch(`${BASE_URL}/api/v1/students`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    });

    const body = await res.json();
    console.log('Upload response status:', res.status);
    console.log('Student created:', {
      studentId: body.data?.studentId,
      admissionNumber: body.data?.admissionNumber,
      avatar: body.data?.avatar,
      documents: body.data?.documents
    });

    if (res.status === 201 && body.data?.avatar?.url && body.data?.documents?.length > 0) {
      console.log('✅ File upload handling and graceful fallback verified successfully!');
      // Clean up test student
      await mongoose.connection.collection('students').deleteOne({ admissionNumber: 'ADM-2026-UPLOAD' });
    } else {
      console.error('❌ Upload test failed:', body);
    }
  } catch (err) {
    console.error('Upload test error:', err);
  } finally {
    server.close();
    await mongoose.connection.close();
  }
}

testUpload();
