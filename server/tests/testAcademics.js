import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';
import User from '../src/modules/auth/models/User.js';
import AuthService from '../src/modules/auth/services/auth.service.js';

const PORT = 5059;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function api(path, token, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const body = await res.json();
  return { status: res.status, body };
}

async function runAcademicsTests() {
  console.log('='.repeat(78));
  console.log('  STARTING PHASE 3 ACADEMIC MANAGEMENT API TEST SUITE');
  console.log('='.repeat(78));

  await connectDB();
  const server = app.listen(PORT);
  console.log(`[Test Server] Listening on ${BASE_URL}\n`);

  const ts = Date.now();
  let token = '';
  let nonAdminUserId = null;

  // Created IDs for cleanup
  let year1Id = '';
  let year2Id = '';
  let class1Id = '';
  let class2Id = '';
  let sectionAId = '';
  let sectionBId = '';
  let subject1Id = '';
  let subject2Id = '';
  let teacher1Id = '';
  let teacher2Id = '';
  let allocation1Id = '';
  let slot1Id = '';
  let slot2Id = '';
  let studentRefId = '';

  const results = [];
  const logTest = (name, passed, details = '') => {
    const icon = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${icon} | ${name}`);
    if (details) console.log(`       └─ ${details}`);
    results.push({ name, passed, details });
  };

  try {
    // 1. Login as Admin & verify authorize('admin')
    {
      const login = await api('/api/v1/auth/login', null, {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'Admin@123456' })
      });
      token = login.body.data?.token || '';

      const unauth = await api('/api/v1/academics/stats', null);
      const nonAdmin = await User.create({
        name: 'Temp Teacher',
        email: `acad.nonadmin.${ts}@schoolerp.com`,
        password: 'Password@123',
        role: 'teacher'
      });
      nonAdminUserId = nonAdmin._id;
      const nonAdminToken = AuthService.generateToken(nonAdmin);
      const forbidden = await api('/api/v1/academics/stats', nonAdminToken);

      logTest(
        "Auth & authorize('admin') on /api/v1/academics/*",
        Boolean(token) && unauth.status === 401 && forbidden.status === 403,
        `Unauth=${unauth.status}, Non-admin=${forbidden.status}`
      );
    }

    // Create 2 temporary teachers for allocations, classTeacher, and timetable conflict checks
    {
      const t1 = await api('/api/v1/teachers', token, {
        method: 'POST',
        body: JSON.stringify({
          employeeId: `EMP-AC-${ts}-1`,
          firstName: 'Alan',
          lastName: 'Turing',
          dateOfBirth: '1985-06-23',
          gender: 'Male',
          designation: 'Senior Lecturer',
          department: 'Mathematics',
          qualification: 'Ph.D.',
          email: `alan.acad.${ts}@schoolerp.com`,
          phone: '9876511101'
        })
      });
      teacher1Id = t1.body.data?._id;

      const t2 = await api('/api/v1/teachers', token, {
        method: 'POST',
        body: JSON.stringify({
          employeeId: `EMP-AC-${ts}-2`,
          firstName: 'Grace',
          lastName: 'Hopper',
          dateOfBirth: '1986-12-09',
          gender: 'Female',
          designation: 'Lecturer',
          department: 'Computer Science',
          qualification: 'M.Tech.',
          email: `grace.acad.${ts}@schoolerp.com`,
          phone: '9876511102'
        })
      });
      teacher2Id = t2.body.data?._id;
    }

    // 2. Academic Years: single isCurrent rule, date validation, duplicate rejection
    {
      const y1 = await api('/api/v1/academics/academic-years', token, {
        method: 'POST',
        body: JSON.stringify({
          name: `AY-1-${ts}`,
          startDate: '2026-04-01',
          endDate: '2027-03-31',
          isCurrent: true
        })
      });
      year1Id = y1.body.data?._id;

      const y2 = await api('/api/v1/academics/academic-years', token, {
        method: 'POST',
        body: JSON.stringify({
          name: `AY-2-${ts}`,
          startDate: '2027-04-01',
          endDate: '2028-03-31',
          isCurrent: true
        })
      });
      year2Id = y2.body.data?._id;

      // Verify year1 is no longer current
      const checkY1 = await api(`/api/v1/academics/academic-years/${year1Id}`, token);
      // Switch current back to year1 via PATCH /:id/set-current
      const setCurr = await api(`/api/v1/academics/academic-years/${year1Id}/set-current`, token, {
        method: 'PATCH'
      });
      const checkY2 = await api(`/api/v1/academics/academic-years/${year2Id}`, token);

      // Invalid dates & duplicate
      const badDate = await api('/api/v1/academics/academic-years', token, {
        method: 'POST',
        body: JSON.stringify({
          name: `AY-BAD-${ts}`,
          startDate: '2027-04-01',
          endDate: '2026-03-31'
        })
      });
      const dupYear = await api('/api/v1/academics/academic-years', token, {
        method: 'POST',
        body: JSON.stringify({
          name: `AY-1-${ts}`,
          startDate: '2026-04-01',
          endDate: '2027-03-31'
        })
      });

      logTest(
        'AcademicYears CRUD, single isCurrent invariant, date validation & duplicate guard',
        y1.status === 201 &&
          y2.status === 201 &&
          checkY1.body.data?.isCurrent === false &&
          setCurr.body.data?.isCurrent === true &&
          checkY2.body.data?.isCurrent === false &&
          badDate.status === 400 &&
          dupYear.status === 409,
        `Only 1 isCurrent active at a time; badDate=${badDate.status}; dupYear=${dupYear.status}`
      );
    }

    // 3. Classes: create, unique name & level check, list, update
    {
      const c1 = await api('/api/v1/academics/classes', token, {
        method: 'POST',
        body: JSON.stringify({ name: `Grade AC-${ts}-10`, level: 910 + (ts % 1000) })
      });
      class1Id = c1.body.data?._id;

      const c2 = await api('/api/v1/academics/classes', token, {
        method: 'POST',
        body: JSON.stringify({ name: `Grade AC-${ts}-9`, level: 1909 + (ts % 1000) })
      });
      class2Id = c2.body.data?._id;

      const dupName = await api('/api/v1/academics/classes', token, {
        method: 'POST',
        body: JSON.stringify({ name: `Grade AC-${ts}-10`, level: 2999 + (ts % 1000) })
      });

      const listCls = await api('/api/v1/academics/classes', token);
      logTest(
        'Classes CRUD & unique name enforcement',
        c1.status === 201 && c2.status === 201 && dupName.status === 409 && listCls.status === 200,
        `Created 2 classes; dupName=${dupName.status}`
      );
    }

    // 4. Sections: create, unique per class+year, assign classTeacher
    {
      const sA = await api('/api/v1/academics/sections', token, {
        method: 'POST',
        body: JSON.stringify({
          name: 'a',
          class: class1Id,
          academicYear: year1Id,
          capacity: 35,
          classTeacher: teacher1Id,
          roomNumber: '101'
        })
      });
      sectionAId = sA.body.data?._id;

      const sB = await api('/api/v1/academics/sections', token, {
        method: 'POST',
        body: JSON.stringify({
          name: 'B',
          class: class1Id,
          academicYear: year1Id,
          capacity: 40
        })
      });
      sectionBId = sB.body.data?._id;

      const dupSec = await api('/api/v1/academics/sections', token, {
        method: 'POST',
        body: JSON.stringify({
          name: 'A',
          class: class1Id,
          academicYear: year1Id
        })
      });

      const assignCT = await api(`/api/v1/academics/sections/${sectionBId}/assign-class-teacher`, token, {
        method: 'PATCH',
        body: JSON.stringify({ classTeacher: teacher2Id })
      });

      logTest(
        'Sections CRUD, unique (class, academicYear, name), & assignClassTeacher',
        sA.status === 201 &&
          sA.body.data?.name === 'A' &&
          sB.status === 201 &&
          dupSec.status === 409 &&
          assignCT.status === 200 &&
          assignCT.body.data?.classTeacher?._id === teacher2Id,
        `dupSec=${dupSec.status}, ClassTeacher assigned on Sec B`
      );
    }

    // 5. Subjects: create, unique code enforcement, filter by type
    {
      const sub1 = await api('/api/v1/academics/subjects', token, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Discrete Mathematics',
          code: `MATH-${ts}`,
          type: 'core'
        })
      });
      subject1Id = sub1.body.data?._id;

      const sub2 = await api('/api/v1/academics/subjects', token, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Robotics Lab',
          code: `ROB-${ts}`,
          type: 'elective'
        })
      });
      subject2Id = sub2.body.data?._id;

      const dupCode = await api('/api/v1/academics/subjects', token, {
        method: 'POST',
        body: JSON.stringify({
          name: 'Another Math',
          code: `math-${ts}`, // same code lowercase
          type: 'core'
        })
      });

      const filtered = await api(`/api/v1/academics/subjects?type=elective&search=ROB-${ts}`, token);

      logTest(
        'Subjects CRUD, unique code guard, & type/search filters',
        sub1.status === 201 &&
          sub2.status === 201 &&
          dupCode.status === 409 &&
          filtered.body.data?.subjects?.length === 1,
        `dupCode=${dupCode.status}, filtered count=${filtered.body.data?.subjects?.length}`
      );
    }

    // 6. Allocations (ClassSubject): create & prevent duplicate allocations
    {
      const alloc1 = await api('/api/v1/academics/allocations', token, {
        method: 'POST',
        body: JSON.stringify({
          class: class1Id,
          section: sectionAId,
          subject: subject1Id,
          teacher: teacher1Id,
          academicYear: year1Id,
          periodsPerWeek: 6
        })
      });
      allocation1Id = alloc1.body.data?._id;

      // Duplicate allocation (same section + subject + year)
      const dupAlloc = await api('/api/v1/academics/allocations', token, {
        method: 'POST',
        body: JSON.stringify({
          class: class1Id,
          section: sectionAId,
          subject: subject1Id,
          teacher: teacher2Id,
          academicYear: year1Id
        })
      });

      // Mismatched class & section
      const mismatchAlloc = await api('/api/v1/academics/allocations', token, {
        method: 'POST',
        body: JSON.stringify({
          class: class2Id,
          section: sectionAId,
          subject: subject2Id,
          teacher: teacher2Id,
          academicYear: year1Id
        })
      });

      logTest(
        'Allocations CRUD, duplicate allocation 409 guard, & class/section mismatch guard',
        alloc1.status === 201 && dupAlloc.status === 409 && mismatchAlloc.status === 400,
        `dupAlloc=${dupAlloc.status} ("${dupAlloc.body.message}"), mismatch=${mismatchAlloc.status}`
      );
    }

    // 7. Timetable & Conflict Checks (Section clash, Teacher double-booking, Time overlap)
    {
      const slot1 = await api('/api/v1/academics/timetable', token, {
        method: 'POST',
        body: JSON.stringify({
          section: sectionAId,
          academicYear: year1Id,
          day: 'Monday',
          periodNumber: 1,
          startTime: '09:00',
          endTime: '09:45',
          subject: subject1Id,
          teacher: teacher1Id,
          room: '101'
        })
      });
      slot1Id = slot1.body.data?._id;

      // Section conflict: same section, Monday Period 1
      const secClash = await api('/api/v1/academics/timetable', token, {
        method: 'POST',
        body: JSON.stringify({
          section: sectionAId,
          academicYear: year1Id,
          day: 'Monday',
          periodNumber: 1,
          startTime: '09:00',
          endTime: '09:45',
          subject: subject2Id,
          teacher: teacher2Id
        })
      });

      // Teacher double-booking: different section (Sec B), same Monday Period 1, SAME teacher1
      const teacherClash = await api('/api/v1/academics/timetable', token, {
        method: 'POST',
        body: JSON.stringify({
          section: sectionBId,
          academicYear: year1Id,
          day: 'Monday',
          periodNumber: 1,
          startTime: '09:00',
          endTime: '09:45',
          subject: subject2Id,
          teacher: teacher1Id
        })
      });

      // Time overlap check: different period number (2), overlapping time 09:30-10:15 for teacher1
      const timeClash = await api('/api/v1/academics/timetable', token, {
        method: 'POST',
        body: JSON.stringify({
          section: sectionBId,
          academicYear: year1Id,
          day: 'Monday',
          periodNumber: 2,
          startTime: '09:30',
          endTime: '10:15',
          subject: subject2Id,
          teacher: teacher1Id
        })
      });

      // Non-conflicting slot: Sec B, Monday Period 2, 09:50-10:35, teacher1
      const slot2 = await api('/api/v1/academics/timetable', token, {
        method: 'POST',
        body: JSON.stringify({
          section: sectionBId,
          academicYear: year1Id,
          day: 'Monday',
          periodNumber: 2,
          startTime: '09:50',
          endTime: '10:35',
          subject: subject2Id,
          teacher: teacher1Id
        })
      });
      slot2Id = slot2.body.data?._id;

      logTest(
        'Timetable CRUD & Conflict Checks (Section clash, Teacher double-booking, Time overlap)',
        slot1.status === 201 &&
          secClash.status === 409 &&
          teacherClash.status === 409 &&
          timeClash.status === 409 &&
          slot2.status === 201,
        `secClash=${secClash.status}, teacherClash=${teacherClash.status}, timeClash=${timeClash.status}`
      );
    }

    // 8. Student & Teacher Reference Integration (Accept refs & auto-sync legacy strings)
    {
      const stRes = await api('/api/v1/students', token, {
        method: 'POST',
        body: JSON.stringify({
          admissionNumber: `ADM-REF-${ts}`,
          firstName: 'Ref',
          lastName: 'Student',
          dateOfBirth: '2011-05-10',
          gender: 'Female',
          sectionRef: sectionAId, // only sectionRef passed -> auto-populates classRef, academicYearRef, grade, section, academicYear
          guardian: {
            guardianName: 'Ref Parent',
            relation: 'Mother',
            phone: '9876540000'
          }
        })
      });
      studentRefId = stRes.body.data?._id;

      const tUpdate = await api(`/api/v1/teachers/${teacher1Id}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          subjectRefs: [subject1Id, subject2Id],
          assignedSectionRefs: [sectionAId, sectionBId]
        })
      });

      const studentOk =
        stRes.status === 201 &&
        stRes.body.data?.classRef?.name === `Grade AC-${ts}-10` &&
        stRes.body.data?.sectionRef?.name === 'A' &&
        stRes.body.data?.academicYearRef?.name === `AY-1-${ts}`;

      const teacherOk =
        tUpdate.status === 200 &&
        tUpdate.body.data?.subjectRefs?.some((s) => s.name === 'Discrete Mathematics') &&
        tUpdate.body.data?.assignedSectionRefs?.length === 2;

      logTest(
        'Student & Teacher Academic Reference Sync (Populated Class/Section/Year & Subject/Section Refs)',
        studentOk && teacherOk,
        `Student synced: ${stRes.body.data?.classRef?.name}-${stRes.body.data?.sectionRef?.name}; Teacher subjects: ${tUpdate.body.data?.subjectRefs?.map((s) => s.name).join(', ')}`
      );
    }

    // 9. Deletion Guards (Prevent deleting referenced Year, Class, Section, Subject)
    {
      const delYear = await api(`/api/v1/academics/academic-years/${year2Id}`, token, { method: 'DELETE' });
      const delYearCurrent = await api(`/api/v1/academics/academic-years/${year1Id}`, token, { method: 'DELETE' });
      const delClass = await api(`/api/v1/academics/classes/${class1Id}`, token, { method: 'DELETE' });
      const delSection = await api(`/api/v1/academics/sections/${sectionAId}`, token, { method: 'DELETE' });
      const delSubject = await api(`/api/v1/academics/subjects/${subject1Id}`, token, { method: 'DELETE' });

      logTest(
        'Deletion Guards (Reject delete when referenced by students/teachers/allocations/timetable)',
        delYearCurrent.status === 400 &&
          delClass.status === 400 &&
          delSection.status === 400 &&
          delSubject.status === 400 &&
          delYear.status === 200,
        `Refused: Year=${delYearCurrent.status}, Class=${delClass.status}, Section=${delSection.status}, Subject=${delSubject.status}; Unused Year2 deleted=${delYear.status}`
      );
    }

    // 10. Academics Dashboard Stats & Edit Student Section Reassignment
    {
      const statsRes = await api('/api/v1/academics/stats', token);
      const data = statsRes.body.data;
      const secASummary = data?.sectionStudentCounts?.find((s) => String(s._id) === String(sectionAId));

      const editRes = await api(`/api/v1/students/${studentRefId}`, token, {
        method: 'PUT',
        body: JSON.stringify({ sectionRef: sectionBId, rollNumber: '007' })
      });
      const statsAfter = await api('/api/v1/academics/stats', token);
      const secAAfter = statsAfter.body.data?.sectionStudentCounts?.find((s) => String(s._id) === String(sectionAId));
      const secBAfter = statsAfter.body.data?.sectionStudentCounts?.find((s) => String(s._id) === String(sectionBId));

      logTest(
        'GET /api/v1/academics/stats & Student Section Edit Reassignment',
        statsRes.status === 200 &&
          data?.currentAcademicYear?._id === year1Id &&
          data?.totals?.classes >= 2 &&
          data?.totals?.sections >= 2 &&
          data?.totals?.subjects >= 2 &&
          data?.totals?.allocations >= 1 &&
          secASummary?.enrolledStudents === 1 &&
          editRes.status === 200 &&
          editRes.body.data?.sectionRef?._id === sectionBId &&
          secAAfter?.enrolledStudents === 0 &&
          secBAfter?.enrolledStudents === 1,
        `CurrentYear=${data?.currentAcademicYear?.name}, Sec A: 1->${secAAfter?.enrolledStudents}, Sec B: 0->${secBAfter?.enrolledStudents}`
      );
    }
  } catch (err) {
    console.error('[Academics Test Error]', err);
  } finally {
    // Cleanup in reverse dependency order
    if (slot1Id) await api(`/api/v1/academics/timetable/${slot1Id}`, token, { method: 'DELETE' });
    if (slot2Id) await api(`/api/v1/academics/timetable/${slot2Id}`, token, { method: 'DELETE' });
    if (allocation1Id) await api(`/api/v1/academics/allocations/${allocation1Id}`, token, { method: 'DELETE' });
    if (studentRefId) {
      await api(`/api/v1/students/${studentRefId}/archive`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: true })
      });
      await api(`/api/v1/students/${studentRefId}`, token, { method: 'DELETE' });
    }
    if (teacher1Id) {
      await api(`/api/v1/teachers/${teacher1Id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ subjectRefs: [], assignedSectionRefs: [], classTeacherSectionRef: null })
      });
      await api(`/api/v1/teachers/${teacher1Id}/archive`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: true })
      });
      await api(`/api/v1/teachers/${teacher1Id}`, token, { method: 'DELETE' });
    }
    if (teacher2Id) {
      await api(`/api/v1/teachers/${teacher2Id}`, token, {
        method: 'PUT',
        body: JSON.stringify({ subjectRefs: [], assignedSectionRefs: [], classTeacherSectionRef: null })
      });
      await api(`/api/v1/teachers/${teacher2Id}/archive`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: true })
      });
      await api(`/api/v1/teachers/${teacher2Id}`, token, { method: 'DELETE' });
    }
    if (sectionAId) await api(`/api/v1/academics/sections/${sectionAId}`, token, { method: 'DELETE' });
    if (sectionBId) await api(`/api/v1/academics/sections/${sectionBId}`, token, { method: 'DELETE' });
    if (class1Id) await api(`/api/v1/academics/classes/${class1Id}`, token, { method: 'DELETE' });
    if (class2Id) await api(`/api/v1/academics/classes/${class2Id}`, token, { method: 'DELETE' });
    if (subject1Id) await api(`/api/v1/academics/subjects/${subject1Id}`, token, { method: 'DELETE' });
    if (subject2Id) await api(`/api/v1/academics/subjects/${subject2Id}`, token, { method: 'DELETE' });
    if (year1Id) {
      // Unset isCurrent directly for test cleanup
      await mongoose.connection.collection('academicyears').updateOne(
        { _id: new mongoose.Types.ObjectId(year1Id) },
        { $set: { isCurrent: false } }
      );
      await api(`/api/v1/academics/academic-years/${year1Id}`, token, { method: 'DELETE' });
    }
    if (nonAdminUserId) {
      await User.findByIdAndDelete(nonAdminUserId);
    }

    server.close();
    await mongoose.connection.close();

    console.log('\n' + '='.repeat(78));
    const passed = results.filter((r) => r.passed).length;
    console.log(`  ACADEMICS API TEST RESULTS: ${passed}/${results.length} PASSED`);
    console.log('='.repeat(78));
    process.exit(passed === results.length ? 0 : 1);
  }
}

runAcademicsTests();
