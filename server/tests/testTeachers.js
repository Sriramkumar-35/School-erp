import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';
import User from '../src/modules/auth/models/User.js';
import AuthService from '../src/modules/auth/services/auth.service.js';

const PORT = 5058;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function runTeacherTests() {
  console.log('='.repeat(75));
  console.log('  STARTING PHASE 2 TEACHER MANAGEMENT API TEST SUITE');
  console.log('='.repeat(75));

  await connectDB();
  const server = app.listen(PORT);
  console.log(`[Test Server] Listening on ${BASE_URL}\n`);

  let token = '';
  let nonAdminUserId = null;
  let teacher1MongoId = '';
  let teacher2MongoId = '';
  let teacher1CustomId = '';
  let uploadedDocId = '';
  let testYearId = '';
  let testClassId = '';
  let testSectionAId = '';
  let testSectionBId = '';
  let sub1Id = '';
  let sub2Id = '';
  let sub3Id = '';
  const ts = Date.now();
  const emp1 = `EMP-${ts}-01`;
  const emp2 = `EMP-${ts}-02`;
  const email1 = `teacher1.${ts}@schoolerp.com`;
  const email2 = `teacher2.${ts}@schoolerp.com`;

  const results = [];
  const logTest = (name, passed, details = '') => {
    const symbol = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${symbol} | ${name}`);
    if (details) console.log(`       └─ ${details}`);
    results.push({ name, passed, details });
  };

  try {
    // 1. Login as Admin
    {
      const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'Admin@123456' })
      });
      const body = await res.json();
      token = body.data?.token || '';
      logTest('Auth POST /api/v1/auth/login (Admin JWT)', res.status === 200 && Boolean(token));
    }

    // 2. Auth & authorize('admin') enforcement
    {
      const unauthRes = await fetch(`${BASE_URL}/api/v1/teachers`);

      const nonAdmin = await User.create({
        name: 'Temp NonAdmin',
        email: `nonadmin.${ts}@schoolerp.com`,
        password: 'Password@123',
        role: 'teacher'
      });
      nonAdminUserId = nonAdmin._id;
      const nonAdminToken = AuthService.generateToken(nonAdmin);

      const forbiddenRes = await fetch(`${BASE_URL}/api/v1/teachers`, {
        headers: { Authorization: `Bearer ${nonAdminToken}` }
      });
      const forbiddenBody = await forbiddenRes.json();

      logTest(
        "Auth & authorize('admin') guard (401 unauthenticated, 403 non-admin)",
        unauthRes.status === 401 && forbiddenRes.status === 403,
        `Unauth: ${unauthRes.status}, Non-admin: ${forbiddenRes.status} ("${forbiddenBody.message}")`
      );
    }

    // Setup test Subjects, AcademicYear, Class & Sections
    {
      const yr = await (await fetch(`${BASE_URL}/api/v1/academics/academic-years`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: `AY-T2-${ts}`,
          startDate: '2026-04-01',
          endDate: '2027-03-31',
          isCurrent: false
        })
      })).json();
      testYearId = yr.data?._id;

      const cls = await (await fetch(`${BASE_URL}/api/v1/academics/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: `Grade T2-${ts}-10`, level: 9600 + (ts % 300) })
      })).json();
      testClassId = cls.data?._id;

      const secA = await (await fetch(`${BASE_URL}/api/v1/academics/sections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'A', class: testClassId, academicYear: testYearId, capacity: 35 })
      })).json();
      testSectionAId = secA.data?._id;

      const secB = await (await fetch(`${BASE_URL}/api/v1/academics/sections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'B', class: testClassId, academicYear: testYearId, capacity: 35 })
      })).json();
      testSectionBId = secB.data?._id;

      const s1 = await (await fetch(`${BASE_URL}/api/v1/academics/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'Mathematics', code: `MTH-${ts}`, type: 'core' })
      })).json();
      sub1Id = s1.data?._id;

      const s2 = await (await fetch(`${BASE_URL}/api/v1/academics/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'Statistics', code: `STA-${ts}`, type: 'core' })
      })).json();
      sub2Id = s2.data?._id;

      const s3 = await (await fetch(`${BASE_URL}/api/v1/academics/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'Calculus', code: `CAL-${ts}`, type: 'elective' })
      })).json();
      sub3Id = s3.data?._id;
    }

    // 3. Create Teacher 1 (multipart with avatar + initial document)
    {
      const formData = new FormData();
      formData.append('employeeId', emp1);
      formData.append('firstName', 'Evelyn');
      formData.append('lastName', 'Reed');
      formData.append('dateOfBirth', '1988-04-12');
      formData.append('gender', 'Female');
      formData.append('bloodGroup', 'A+');
      formData.append('designation', 'Senior Lecturer');
      formData.append('department', 'Mathematics');
      formData.append('qualification', 'M.Sc., B.Ed.');
      formData.append('specialization', 'Calculus & Linear Algebra');
      formData.append('experienceYears', '8');
      formData.append('joiningDate', '2022-07-01');
      formData.append('employmentType', 'full-time');
      formData.append('subjectRefs', JSON.stringify([sub1Id, sub2Id]));
      formData.append('classTeacherSectionRef', testSectionAId);
      formData.append('assignedSectionRefs', JSON.stringify([testSectionAId, testSectionBId]));
      formData.append('email', email1);
      formData.append('phone', '9876500001');
      formData.append('address', JSON.stringify({
        street: '45 Oak Avenue',
        city: 'Metropolis',
        state: 'State',
        postalCode: '10002'
      }));
      formData.append('emergencyContact', JSON.stringify({
        name: 'Daniel Reed',
        relation: 'Spouse',
        phone: '9876500002'
      }));

      const avatarBlob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
      formData.append('avatar', avatarBlob, 'evelyn.jpg');

      const docBlob = new Blob([new Uint8Array([5, 6, 7, 8])], { type: 'application/pdf' });
      formData.append('documents', docBlob, 'degree_certificate.pdf');

      const res = await fetch(`${BASE_URL}/api/v1/teachers`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const body = await res.json();
      teacher1MongoId = body.data?._id;
      teacher1CustomId = body.data?.teacherId;

      logTest(
        'POST /api/v1/teachers (Create Teacher 1 with auto teacherId, photo, refs & document)',
        res.status === 201 &&
          Boolean(teacher1CustomId?.startsWith('TCH-')) &&
          Boolean(body.data?.avatar?.url) &&
          body.data?.documents?.length === 1 &&
          body.data?.subjectRefs?.length === 2,
        `Generated teacherId: ${teacher1CustomId}, Subjects: ${body.data?.subjectRefs?.map((s) => s.name).join(', ')}`
      );
    }

    // 4. Create Teacher 2 (JSON payload)
    {
      const payload = {
        employeeId: emp2,
        firstName: 'Marcus',
        lastName: 'Chen',
        dateOfBirth: '1991-11-20',
        gender: 'Male',
        bloodGroup: '',
        designation: 'Assistant Professor',
        department: 'Science',
        qualification: 'M.Sc. Physics',
        specialization: 'Quantum Mechanics',
        experienceYears: 5,
        employmentType: 'part-time',
        subjectRefs: [sub3Id],
        classTeacherSectionRef: '',
        assignedSectionRefs: [testSectionBId],
        email: email2,
        phone: '9876500003'
      };

      const res = await fetch(`${BASE_URL}/api/v1/teachers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const body = await res.json();
      teacher2MongoId = body.data?._id;

      logTest(
        'POST /api/v1/teachers (Create Teacher 2 JSON & sequential teacherId)',
        res.status === 201 && Boolean(body.data?.teacherId?.startsWith('TCH-')),
        `Generated teacherId: ${body.data?.teacherId}, Dept: ${body.data?.department}`
      );
    }

    // 5. Duplicate employeeId and email checks
    {
      const dupEmpRes = await fetch(`${BASE_URL}/api/v1/teachers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          employeeId: emp1,
          firstName: 'Dup',
          lastName: 'Teacher',
          dateOfBirth: '1990-01-01',
          gender: 'Male',
          designation: 'Lecturer',
          department: 'Mathematics',
          qualification: 'B.Ed',
          email: `unique.${ts}@schoolerp.com`,
          phone: '9000000000'
        })
      });
      const dupEmpBody = await dupEmpRes.json();

      const dupEmailRes = await fetch(`${BASE_URL}/api/v1/teachers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          employeeId: `EMP-UNIQ-${ts}`,
          firstName: 'Dup',
          lastName: 'Email',
          dateOfBirth: '1990-01-01',
          gender: 'Male',
          designation: 'Lecturer',
          department: 'Mathematics',
          qualification: 'B.Ed',
          email: email1,
          phone: '9000000000'
        })
      });
      const dupEmailBody = await dupEmailRes.json();

      logTest(
        'POST /api/v1/teachers (Duplicate employeeId & email 409 rejections)',
        dupEmpRes.status === 409 && dupEmailRes.status === 409,
        `EmpId msg: "${dupEmpBody.message}" | Email msg: "${dupEmailBody.message}"`
      );
    }

    // 6. List: Search (name, teacherId, employeeId) & Filter (department, designation, status, employmentType), Sort & Pagination
    {
      const byName = await (await fetch(`${BASE_URL}/api/v1/teachers?search=Evelyn`, {
        headers: { Authorization: `Bearer ${token}` }
      })).json();

      const byTeacherId = await (await fetch(`${BASE_URL}/api/v1/teachers?search=${teacher1CustomId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })).json();

      const byEmpId = await (await fetch(`${BASE_URL}/api/v1/teachers?search=${emp1}`, {
        headers: { Authorization: `Bearer ${token}` }
      })).json();

      const byFilters = await (await fetch(
        `${BASE_URL}/api/v1/teachers?department=Science&designation=Assistant%20Professor&status=active&employmentType=part-time&sortBy=firstName&sortOrder=asc&page=1&limit=5`,
        { headers: { Authorization: `Bearer ${token}` } }
      )).json();

      const ok =
        byName.data?.teachers?.some((t) => t._id === teacher1MongoId) &&
        byTeacherId.data?.teachers?.some((t) => t._id === teacher1MongoId) &&
        byEmpId.data?.teachers?.some((t) => t._id === teacher1MongoId) &&
        byFilters.data?.teachers?.some((t) => t._id === teacher2MongoId) &&
        byFilters.data?.pagination?.limit === 5;

      logTest(
        'GET /api/v1/teachers (Search name/teacherId/employeeId, filter dept/designation/status/type, sort, pagination)',
        ok,
        `Matched all searches & filters, limit=${byFilters.data?.pagination?.limit}`
      );
    }

    // 7. Stats endpoint
    {
      const res = await fetch(`${BASE_URL}/api/v1/teachers/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();
      const validStats =
        typeof body.data?.totals?.all === 'number' &&
        typeof body.data?.totals?.active === 'number' &&
        typeof body.data?.totals?.onLeave === 'number' &&
        typeof body.data?.totals?.inactive === 'number' &&
        Array.isArray(body.data?.departmentDistribution) &&
        Array.isArray(body.data?.recentlyJoined);
      logTest(
        'GET /api/v1/teachers/stats (Total, active, on-leave, inactive, recently joined, dept distribution)',
        res.status === 200 && validStats,
        `Total: ${body.data?.totals?.all}, Active: ${body.data?.totals?.active}, OnLeave: ${body.data?.totals?.onLeave}, Inactive: ${body.data?.totals?.inactive}, Depts: ${body.data?.departmentDistribution?.length}`
      );
    }

    // 8. Get by ID
    {
      const res = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();
      logTest(
        'GET /api/v1/teachers/:id',
        res.status === 200 && body.data?.teacherId === teacher1CustomId,
        `Fetched: ${body.data?.fullName} (${body.data?.teacherId})`
      );
    }

    // 9. Update Teacher details
    {
      const res = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          designation: 'Head of Mathematics',
          subjectRefs: [sub1Id, sub2Id, sub3Id]
        })
      });
      const body = await res.json();
      logTest(
        'PUT /api/v1/teachers/:id (Update details)',
        res.status === 200 &&
          body.data?.designation === 'Head of Mathematics' &&
          body.data?.subjectRefs?.length === 3,
        `Designation: "${body.data?.designation}", Subjects: ${body.data?.subjectRefs?.map((s) => s.name).join(', ')}`
      );
    }

    // 10. Dedicated Photo Upload & Delete
    {
      const photoForm = new FormData();
      photoForm.append('avatar', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), 'new_avatar.png');

      const uploadRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/avatar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: photoForm
      });
      const uploadBody = await uploadRes.json();

      const delRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/avatar`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const delBody = await delRes.json();

      logTest(
        'POST & DELETE /api/v1/teachers/:id/avatar (Photo upload & delete via Cloudinary utility)',
        uploadRes.status === 200 &&
          Boolean(uploadBody.data?.avatar?.url) &&
          delRes.status === 200 &&
          delBody.data?.avatar?.url === null,
        `Uploaded URL: ${Boolean(uploadBody.data?.avatar?.url)}, Cleared after delete: ${delBody.data?.avatar?.url === null}`
      );
    }

    // 11. Dedicated Document Upload & Delete
    {
      const docForm = new FormData();
      docForm.append('documents', new Blob([new Uint8Array([9, 10, 11])], { type: 'application/pdf' }), 'teaching_license.pdf');

      const uploadRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/documents`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: docForm
      });
      const uploadBody = await uploadRes.json();
      const docsAfterUpload = uploadBody.data?.documents || [];
      uploadedDocId = docsAfterUpload[docsAfterUpload.length - 1]?._id;

      const delRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/documents/${uploadedDocId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const delBody = await delRes.json();

      logTest(
        'POST & DELETE /api/v1/teachers/:id/documents (Document upload & delete via Cloudinary utility)',
        uploadRes.status === 200 &&
          docsAfterUpload.length === 2 &&
          delRes.status === 200 &&
          delBody.data?.documents?.length === 1,
        `Docs count: 1 -> ${docsAfterUpload.length} -> ${delBody.data?.documents?.length}`
      );
    }

    // 12. Status update (on-leave)
    {
      const res = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'on-leave' })
      });
      const body = await res.json();
      logTest(
        'PATCH /api/v1/teachers/:id/status (on-leave)',
        res.status === 200 && body.data?.status === 'on-leave',
        `Status: ${body.data?.status}`
      );
    }

    // 13. Delete Guard (rejects non-archived)
    {
      const res = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();
      logTest(
        'DELETE /api/v1/teachers/:id (Archive guard rejection)',
        res.status === 400 && body.success === false,
        `Got ${res.status}: "${body.message}"`
      );
    }

    // 14. Archive & Restore
    {
      const archRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/archive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isArchived: true })
      });
      const archBody = await archRes.json();

      const restRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/archive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isArchived: false })
      });
      const restBody = await restRes.json();

      await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}/archive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isArchived: true })
      });

      logTest(
        'PATCH /api/v1/teachers/:id/archive (Archive & Restore)',
        archBody.data?.isArchived === true && restBody.data?.isArchived === false
      );
    }

    // 15. Permanent Delete after archiving + 404 check
    {
      const delRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const checkRes = await fetch(`${BASE_URL}/api/v1/teachers/${teacher1MongoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      logTest(
        'DELETE /api/v1/teachers/:id (Permanent delete archived + 404 verification)',
        delRes.status === 200 && checkRes.status === 404
      );
    }
  } catch (err) {
    console.error('[Teacher Test Error]', err);
  } finally {
    if (teacher2MongoId) {
      await mongoose.connection.collection('teachers').deleteOne({
        _id: new mongoose.Types.ObjectId(teacher2MongoId)
      });
    }
    if (testSectionAId) {
      await fetch(`${BASE_URL}/api/v1/academics/sections/${testSectionAId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    }
    if (testSectionBId) {
      await fetch(`${BASE_URL}/api/v1/academics/sections/${testSectionBId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    }
    if (testClassId) {
      await fetch(`${BASE_URL}/api/v1/academics/classes/${testClassId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    }
    if (testYearId) {
      await fetch(`${BASE_URL}/api/v1/academics/academic-years/${testYearId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
    }
    for (const sId of [sub1Id, sub2Id, sub3Id]) {
      if (sId) {
        await fetch(`${BASE_URL}/api/v1/academics/subjects/${sId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    }
    if (nonAdminUserId) {
      await User.findByIdAndDelete(nonAdminUserId);
    }
    server.close();
    await mongoose.connection.close();

    console.log('\n' + '='.repeat(75));
    const passed = results.filter((r) => r.passed).length;
    console.log(`  TEACHER API TEST RESULTS: ${passed}/${results.length} PASSED`);
    console.log('='.repeat(75));
    process.exit(passed === results.length ? 0 : 1);
  }
}

runTeacherTests();
