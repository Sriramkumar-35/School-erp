import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';

const PORT = 5057;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function runEndToEndTests() {
  console.log('='.repeat(75));
  console.log('  RUNNING COMPLETE END-TO-END VALIDATION TEST SUITE');
  console.log('='.repeat(75));

  await connectDB();
  const server = app.listen(PORT);
  console.log(`[Test Server] Live on ${BASE_URL}\n`);

  let token = '';
  let studentId = '';
  let mongoId = '';
  let testYearId = '';
  let testClassId = '';
  let testSectionId = '';
  const ts = Date.now();
  const testAdmissionNo = `ADM-TEST-${ts}`;

  const results = [];
  const logStep = (step, title, passed, details = '') => {
    const icon = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`[Step ${step}] ${icon} | ${title}`);
    if (details) console.log(`         └─ ${details}`);
    results.push({ step, title, passed, details });
  };

  try {
    // ----------------------------------------------------
    // 1. LOGIN
    // ----------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'Admin@123456' })
      });
      const body = await res.json();
      token = body.data?.token || '';
      logStep(
        1,
        'Admin Authentication (Login)',
        res.status === 200 && Boolean(token),
        `JWT token received, User: ${body.data?.user?.name} (${body.data?.user?.role})`
      );
    }

    // Setup temp Academic Year, Class & Section
    {
      const yrRes = await fetch(`${BASE_URL}/api/v1/academics/academic-years`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: `AY-E2E-${ts}`,
          startDate: '2026-04-01',
          endDate: '2027-03-31',
          isCurrent: false
        })
      });
      testYearId = (await yrRes.json()).data?._id;

      const clsRes = await fetch(`${BASE_URL}/api/v1/academics/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: `Grade E2E-${ts}-8`, level: 9100 + (ts % 400) })
      });
      testClassId = (await clsRes.json()).data?._id;

      const secRes = await fetch(`${BASE_URL}/api/v1/academics/sections`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: 'A', class: testClassId, academicYear: testYearId, capacity: 40 })
      });
      testSectionId = (await secRes.json()).data?._id;
    }

    // ----------------------------------------------------
    // 2. CREATE STUDENT (Multipart with Avatar & Document)
    // ----------------------------------------------------
    {
      const formData = new FormData();
      formData.append('admissionNumber', testAdmissionNo);
      formData.append('rollNumber', '99');
      formData.append('firstName', 'E2E_First');
      formData.append('lastName', 'E2E_Last');
      formData.append('dateOfBirth', '2012-08-10');
      formData.append('gender', 'Female');
      formData.append('bloodGroup', 'AB+');
      formData.append('classRef', testClassId);
      formData.append('sectionRef', testSectionId);
      formData.append('academicYearRef', testYearId);
      formData.append('guardian', JSON.stringify({
        guardianName: 'E2E Guardian',
        relation: 'Mother',
        phone: '9871112222',
        email: 'guardian.e2e@example.com'
      }));
      formData.append('address', JSON.stringify({
        street: '100 Test Blvd',
        city: 'EduCity',
        state: 'TechState',
        postalCode: '54321'
      }));

      // Fake avatar
      const avatarBlob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' });
      formData.append('avatar', avatarBlob, 'e2e_photo.jpg');

      // Fake doc
      const docBlob = new Blob([new Uint8Array([5, 6, 7, 8])], { type: 'application/pdf' });
      formData.append('documents', docBlob, 'e2e_birth_cert.pdf');

      const res = await fetch(`${BASE_URL}/api/v1/students`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const body = await res.json();
      mongoId = body.data?._id;
      studentId = body.data?.studentId;

      logStep(
        2,
        'Create Student with Avatar & Initial Document',
        res.status === 201 && Boolean(studentId) && body.data?.documents?.length === 1,
        `Created ${studentId} (Admission No: ${testAdmissionNo}), Documents count: ${body.data?.documents?.length}`
      );
    }

    // ----------------------------------------------------
    // 3. DUPLICATE ADMISSION NUMBER REJECTION
    // ----------------------------------------------------
    {
      const payload = {
        admissionNumber: testAdmissionNo, // duplicate
        firstName: 'Impostor',
        lastName: 'Student',
        dateOfBirth: '2012-01-01',
        gender: 'Male',
        classRef: testClassId,
        sectionRef: testSectionId,
        academicYearRef: testYearId,
        guardian: {
          guardianName: 'Fake Guardian',
          relation: 'Father',
          phone: '9000000000'
        }
      };

      const res = await fetch(`${BASE_URL}/api/v1/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const body = await res.json();

      logStep(
        3,
        'Duplicate Admission Number Rejection (409 Conflict)',
        res.status === 409 && body.success === false,
        `Expected 409 Conflict, got ${res.status}: "${body.message}"`
      );
    }

    // ----------------------------------------------------
    // 4. SEARCH, FILTER, AND PAGINATION
    // ----------------------------------------------------
    {
      // 4a: Search
      const searchRes = await fetch(`${BASE_URL}/api/v1/students?search=E2E_First`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const searchBody = await searchRes.json();
      const foundInSearch = searchBody.data?.students?.some((s) => s._id === mongoId);

      // 4b: Filter by classRef and sectionRef
      const filterRes = await fetch(
        `${BASE_URL}/api/v1/students?classRef=${testClassId}&sectionRef=${testSectionId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const filterBody = await filterRes.json();
      const foundInFilter = filterBody.data?.students?.some((s) => s._id === mongoId);

      // 4c: Pagination
      const pageRes = await fetch(`${BASE_URL}/api/v1/students?page=1&limit=5`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const pageBody = await pageRes.json();
      const paginationValid = pageBody.data?.pagination?.page === 1 && pageBody.data?.pagination?.limit === 5;

      logStep(
        4,
        'Search, Filter by Grade/Section, & Pagination',
        foundInSearch && foundInFilter && paginationValid,
        `Search matched: ${foundInSearch}, Filter matched: ${foundInFilter}, Page size: ${pageBody.data?.pagination?.limit}`
      );
    }

    // ----------------------------------------------------
    // 5. EDIT STUDENT
    // ----------------------------------------------------
    {
      const updatePayload = {
        rollNumber: '99-UPDATED',
        phone: '1112223333',
        address: {
          street: '999 New Address Way',
          city: 'UpdatedCity',
          state: 'TechState',
          postalCode: '99999'
        }
      };

      const res = await fetch(`${BASE_URL}/api/v1/students/${mongoId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updatePayload)
      });
      const body = await res.json();

      logStep(
        5,
        'Edit Student Details (PUT /students/:id)',
        res.status === 200 && body.data?.rollNumber === '99-UPDATED' && body.data?.address?.city === 'UpdatedCity',
        `Updated rollNumber: "${body.data?.rollNumber}", address: "${body.data?.address?.street}, ${body.data?.address?.city}"`
      );
    }

    // ----------------------------------------------------
    // 6. STATUS CHANGE
    // ----------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${mongoId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'transferred' })
      });
      const body = await res.json();

      logStep(
        6,
        'Status Change (PATCH /students/:id/status)',
        res.status === 200 && body.data?.status === 'transferred',
        `Status successfully updated to: "${body.data?.status}"`
      );
    }

    // ----------------------------------------------------
    // 7. DOCUMENT UPLOAD (Profile Tab Document Upload UI)
    // ----------------------------------------------------
    {
      const docFormData = new FormData();
      const secondDocBlob = new Blob([new Uint8Array([9, 10, 11, 12])], { type: 'application/pdf' });
      docFormData.append('documents', secondDocBlob, 'medical_clearance.pdf');

      const res = await fetch(`${BASE_URL}/api/v1/students/${mongoId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: docFormData
      });
      const body = await res.json();
      const docCount = body.data?.documents?.length;

      logStep(
        7,
        'Document Upload on Profile (Appended to documents array)',
        res.status === 200 && docCount === 2,
        `Documents count before: 1, now: ${docCount} (Appended: "${body.data?.documents?.[1]?.title}")`
      );
    }

    // ----------------------------------------------------
    // 8. DELETE GUARD (Active Student Rejection)
    // ----------------------------------------------------
    {
      const res = await fetch(`${BASE_URL}/api/v1/students/${mongoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const body = await res.json();

      logStep(
        8,
        'Delete Safety Guard (Rejects deletion of active student)',
        res.status === 400 && body.success === false,
        `Expected 400 rejection, got ${res.status}: "${body.message}"`
      );
    }

    // ----------------------------------------------------
    // 9. ARCHIVE & RESTORE
    // ----------------------------------------------------
    {
      // 9a: Archive
      const archiveRes = await fetch(`${BASE_URL}/api/v1/students/${mongoId}/archive`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isArchived: true })
      });
      const archiveBody = await archiveRes.json();
      const isArchived = archiveBody.data?.isArchived === true;

      logStep(
        9,
        'Archive Student (PATCH /students/:id/archive)',
        archiveRes.status === 200 && isArchived,
        `Student isArchived flag is now: ${isArchived}`
      );
    }

    // ----------------------------------------------------
    // 10. DELETE ARCHIVED STUDENT (Permanent Deletion)
    // ----------------------------------------------------
    {
      const deleteRes = await fetch(`${BASE_URL}/api/v1/students/${mongoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const deleteBody = await deleteRes.json();

      // Verify 404
      const checkRes = await fetch(`${BASE_URL}/api/v1/students/${mongoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      logStep(
        10,
        'Permanent Deletion of Archived Student & 404 Verification',
        deleteRes.status === 200 && checkRes.status === 404,
        `Delete returned 200 OK. Subsequent GET returned 404 Not Found.`
      );
    }
  } catch (err) {
    console.error('\n[E2E Runner Error]', err);
  } finally {
    if (testSectionId) {
      await fetch(`${BASE_URL}/api/v1/academics/sections/${testSectionId}`, {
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

    server.close();
    await mongoose.connection.close();

    console.log('\n' + '='.repeat(75));
    const passedTotal = results.filter((r) => r.passed).length;
    console.log(`  E2E TEST RUN COMPLETED: ${passedTotal}/${results.length} PASSED`);
    console.log('='.repeat(75));

    if (passedTotal === results.length) {
      process.exit(0);
    } else {
      process.exit(1);
    }
  }
}

runEndToEndTests();
