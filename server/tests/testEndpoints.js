import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';

const PORT = 5055;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function runTests() {
  console.log('='.repeat(70));
  console.log('  STARTING SCHOOL ERP PHASE 1 BACKEND API TEST SUITE');
  console.log('='.repeat(70));

  await connectDB();
  const server = app.listen(PORT);
  console.log(`[Test Server] Listening on ${BASE_URL}\n`);

  let authToken = '';
  let student1Id = '';
  let student2Id = '';
  let student1CustomStudentId = '';

  const results = [];

  const logTest = (name, passed, details = '') => {
    const symbol = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${symbol} | ${name}`);
    if (details) console.log(`       └─ ${details}`);
    results.push({ name, passed, details });
  };

  try {
    // 1. Health check
    {
      const res = await fetch(`${BASE_URL}/api/health`);
      const body = await res.json();
      logTest('Health Check GET /api/health', res.status === 200 && body.status === 'ok', `Status: ${res.status}`);
    }

    // 2. Auth: Failed Login
    {
      const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'WrongPassword123' })
      });
      const body = await res.json();
      logTest(
        'Auth POST /api/v1/auth/login (Invalid credentials rejection)',
        res.status === 401 && body.success === false,
        `Expected 401, got ${res.status}: "${body.message}"`
      );
    }

    // 3. Auth: Successful Login
    {
      const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'Admin@123456' })
      });
      const body = await res.json();
      authToken = body.data?.token || '';
      logTest(
        'Auth POST /api/v1/auth/login (Valid admin login)',
        res.status === 200 && Boolean(authToken) && body.data.user.role === 'admin',
        `JWT Token acquired, Role: ${body.data?.user?.role}`
      );
    }

    // 4. Auth: GET /me without token
    {
      const res = await fetch(`${BASE_URL}/api/v1/auth/me`);
      const body = await res.json();
      logTest(
        'Auth GET /api/v1/auth/me (Unauthorized access rejection)',
        res.status === 401,
        `Expected 401, got ${res.status}: "${body.message}"`
      );
    }

    // 5. Auth: GET /me with token
    {
      const res = await fetch(`${BASE_URL}/api/v1/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      logTest(
        'Auth GET /api/v1/auth/me (Get authenticated admin profile)',
        res.status === 200 && body.data.email === 'admin@schoolerp.com',
        `Email: ${body.data?.email}, Name: ${body.data?.name}`
      );
    }

    // Clean up any existing students from previous test runs
    await mongoose.connection.collection('students').deleteMany({
      admissionNumber: { $in: ['ADM-2026-001', 'ADM-2026-002'] }
    });

    // 6. Student: POST /api/v1/students (Create Student 1)
    {
      const payload = {
        admissionNumber: 'ADM-2026-001',
        rollNumber: '101',
        firstName: 'Alexander',
        lastName: 'Wright',
        dateOfBirth: '2010-05-14',
        gender: 'Male',
        bloodGroup: 'O+',
        grade: 'Grade 10',
        section: 'A',
        academicYear: '2026-2027',
        email: 'alex.wright@example.com',
        phone: '1234567890',
        address: {
          street: '124 Elm Street',
          city: 'Metropolis',
          state: 'State',
          postalCode: '10001'
        },
        guardian: {
          guardianName: 'Robert Wright',
          relation: 'Father',
          phone: '9876543210',
          email: 'robert.wright@example.com',
          occupation: 'Engineer'
        },
        emergencyContact: {
          name: 'Mary Wright',
          relation: 'Mother',
          phone: '9876543211'
        }
      };

      const res = await fetch(`${BASE_URL}/api/v1/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(payload)
      });
      const body = await res.json();
      student1Id = body.data?._id;
      student1CustomStudentId = body.data?.studentId;

      logTest(
        'Student POST /api/v1/students (Create Student 1 with auto studentId)',
        res.status === 201 && Boolean(body.data?.studentId?.startsWith('STU-')),
        `Generated studentId: ${body.data?.studentId}, AdmissionNo: ${body.data?.admissionNumber}`
      );
    }

    // 7. Student: POST /api/v1/students (Create Student 2)
    {
      const payload = {
        admissionNumber: 'ADM-2026-002',
        rollNumber: '102',
        firstName: 'Sophia',
        lastName: 'Martinez',
        dateOfBirth: '2010-09-22',
        gender: 'Female',
        bloodGroup: 'B+',
        grade: 'Grade 10',
        section: 'B',
        academicYear: '2026-2027',
        guardian: {
          guardianName: 'Elena Martinez',
          relation: 'Mother',
          phone: '9123456780',
          email: 'elena.martinez@example.com'
        }
      };

      const res = await fetch(`${BASE_URL}/api/v1/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(payload)
      });
      const body = await res.json();
      student2Id = body.data?._id;

      logTest(
        'Student POST /api/v1/students (Create Student 2 - sequential studentId)',
        res.status === 201 && Boolean(body.data?.studentId?.startsWith('STU-')),
        `Generated studentId: ${body.data?.studentId}, AdmissionNo: ${body.data?.admissionNumber}`
      );
    }

    // 8. Student: Duplicate Admission Number Conflict
    {
      const payload = {
        admissionNumber: 'ADM-2026-001', // Duplicate!
        firstName: 'Duplicate',
        lastName: 'Test',
        dateOfBirth: '2010-01-01',
        gender: 'Male',
        grade: 'Grade 10',
        section: 'A',
        academicYear: '2026-2027',
        guardian: {
          guardianName: 'Test Parent',
          relation: 'Father',
          phone: '9000000000'
        }
      };

      const res = await fetch(`${BASE_URL}/api/v1/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify(payload)
      });
      const body = await res.json();
      logTest(
        'Student POST /api/v1/students (Duplicate admissionNumber guard)',
        res.status === 409,
        `Expected 409 Conflict, got ${res.status}: "${body.message}"`
      );
    }

    // 9. Student: GET /api/v1/students (List with pagination)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students?page=1&limit=10`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      logTest(
        'Student GET /api/v1/students (List pagination)',
        res.status === 200 && Array.isArray(body.data?.students) && body.data.pagination.total >= 2,
        `Total: ${body.data?.pagination?.total}, Students in page: ${body.data?.students?.length}`
      );
    }

    // 10. Student: GET /api/v1/students (Search by firstName)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students?search=Alexander`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      const match = body.data?.students?.some((s) => s.firstName === 'Alexander');
      logTest(
        'Student GET /api/v1/students?search=Alexander (Search filter)',
        res.status === 200 && match,
        `Found ${body.data?.students?.length} matching student(s)`
      );
    }

    // 11. Student: GET /api/v1/students (Filter by grade & section)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students?grade=Grade%2010&section=B`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      const matches = body.data?.students?.every((s) => s.section === 'B');
      logTest(
        'Student GET /api/v1/students?grade=Grade 10&section=B (Class/Section filter)',
        res.status === 200 && matches && body.data.students.length > 0,
        `Returned ${body.data?.students?.length} student(s) in Grade 10 Section B`
      );
    }

    // 12. Student: GET /api/v1/students/stats (Dashboard statistics)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/stats`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      const hasTotals = body.data?.totals?.all >= 2;
      const hasGender = 'Male' in (body.data?.genderRatio || {});
      const hasClasses = Array.isArray(body.data?.classSectionDistribution);
      logTest(
        'Student GET /api/v1/students/stats (Dashboard metrics & distribution)',
        res.status === 200 && hasTotals && hasGender && hasClasses,
        `Active: ${body.data?.totals?.active}, Male: ${body.data?.genderRatio?.Male}, Female: ${body.data?.genderRatio?.Female}`
      );
    }

    // 13. Student: GET /api/v1/students/:id (Get by ID)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      logTest(
        'Student GET /api/v1/students/:id (Get single student profile)',
        res.status === 200 && body.data?.studentId === student1CustomStudentId,
        `Retrieved: ${body.data?.fullName} (${body.data?.studentId})`
      );
    }

    // 14. Student: PUT /api/v1/students/:id (Update student info)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          rollNumber: '101-UPDATED',
          phone: '9998887776'
        })
      });
      const body = await res.json();
      logTest(
        'Student PUT /api/v1/students/:id (Update student info)',
        res.status === 200 && body.data?.rollNumber === '101-UPDATED',
        `Updated rollNumber to: ${body.data?.rollNumber}, phone: ${body.data?.phone}`
      );
    }

    // 15. Student: PATCH /api/v1/students/:id/status (Update status to inactive)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ status: 'inactive' })
      });
      const body = await res.json();
      logTest(
        'Student PATCH /api/v1/students/:id/status (Status update to inactive)',
        res.status === 200 && body.data?.status === 'inactive',
        `New status: ${body.data?.status}`
      );
    }

    // 16. Student: DELETE /api/v1/students/:id (Guarded deletion check on active/unarchived)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      logTest(
        'Student DELETE /api/v1/students/:id (Archive Guard rejection)',
        res.status === 400 && body.success === false,
        `Expected 400 Guard Rejection, got ${res.status}: "${body.message}"`
      );
    }

    // 17. Student: PATCH /api/v1/students/:id/archive (Archive student)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}/archive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({ isArchived: true })
      });
      const body = await res.json();
      logTest(
        'Student PATCH /api/v1/students/:id/archive (Archive student)',
        res.status === 200 && body.data?.isArchived === true,
        `isArchived flag: ${body.data?.isArchived}`
      );
    }

    // 18. Student: DELETE /api/v1/students/:id (Delete archived student)
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      logTest(
        'Student DELETE /api/v1/students/:id (Delete archived student succeeds)',
        res.status === 200 && body.data?.deleted === undefined,
        `Deleted message: "${body.message}"`
      );
    }

    // 19. Verify deleted student returns 404
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${student1Id}`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      const body = await res.json();
      logTest(
        'Student GET /api/v1/students/:id (Verify 404 on deleted student)',
        res.status === 404,
        `Expected 404, got ${res.status}: "${body.message}"`
      );
    }
  } catch (error) {
    console.error('\n[Test Suite Error]', error);
  } finally {
    server.close();
    await mongoose.connection.close();
    console.log('\n' + '='.repeat(70));
    const passedCount = results.filter((r) => r.passed).length;
    console.log(`  TEST RESULTS SUMMARY: ${passedCount}/${results.length} PASSED`);
    console.log('='.repeat(70));
    if (passedCount === results.length) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  }
}

runTests();
