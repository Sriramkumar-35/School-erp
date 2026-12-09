import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';
import User from '../src/modules/auth/models/User.js';
import AuthService from '../src/modules/auth/services/auth.service.js';
import AcademicYear from '../src/modules/academics/models/AcademicYear.js';
import Class from '../src/modules/academics/models/Class.js';
import Section from '../src/modules/academics/models/Section.js';
import Subject from '../src/modules/academics/models/Subject.js';
import ClassSubject from '../src/modules/academics/models/ClassSubject.js';
import Student from '../src/modules/student/models/Student.js';
import Teacher from '../src/modules/teachers/models/Teacher.js';
import StudentAttendance from '../src/modules/attendance/models/StudentAttendance.js';
import GradingScale from '../src/modules/examinations/models/GradingScale.js';
import ExamType from '../src/modules/examinations/models/ExamType.js';
import Exam from '../src/modules/examinations/models/Exam.js';
import ExamSubject from '../src/modules/examinations/models/ExamSubject.js';
import Mark from '../src/modules/examinations/models/Mark.js';
import Result from '../src/modules/examinations/models/Result.js';
import { DEFAULT_GRADING_BANDS } from '../src/modules/examinations/constants/examination.constants.js';
import { getTodayISTKey, getISTWeekday } from '../src/utils/dateIST.js';

const PORT = 5066;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function getRecentNonSundayKey() {
  const d = new Date(`${getTodayISTKey()}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  if (getISTWeekday(d.toISOString().slice(0, 10)) === 0) {
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return d.toISOString().slice(0, 10);
}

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

async function runExaminationsTests() {
  console.log('='.repeat(80));
  console.log('  STARTING PHASE 5 EXAMINATION & RESULTS API TEST SUITE');
  console.log('='.repeat(80));

  await connectDB();
  const server = app.listen(PORT);
  console.log(`[Test Server] Listening on ${BASE_URL}\n`);

  const ts = Date.now();
  const pastDay = getRecentNonSundayKey();

  let token = '';
  let nonAdminUserId = null;
  let yearId = '';
  let classId = '';
  let secAId = '';
  let mathId = '';
  let sciId = '';
  let teacherId = '';
  let allocationMathId = '';

  const studentIds = [];
  let aliceId = '';
  let bobId = '';
  let charlieId = '';
  let dianaId = '';
  let evanId = '';
  let inactiveStuId = '';

  let customScaleId = '';
  let archiveTestScaleId = '';
  let examTypeId = '';
  let archiveTestTypeId = '';
  let examId = '';
  let secondExamId = '';
  let mathSlotId = '';
  let sciSlotId = '';

  const results = [];
  function record(name, passed, details = '') {
    results.push({ name, passed, details });
    const icon = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${icon} | ${name}`);
    if (details) console.log(`       └─ ${details}`);
  }

  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@schoolerp.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
    const loginRes = await api('/api/v1/auth/login', '', {
      method: 'POST',
      body: JSON.stringify({ email: adminEmail, password: adminPassword })
    });
    token = loginRes.body?.data?.token || '';
    if (!token) throw new Error('Failed to authenticate admin');

    // Non-admin user for RBAC test
    const nonAdminUser = await User.create({
      name: 'Temp Exam Staff',
      email: `examstaff_${ts}@schoolerp.com`,
      password: 'Password@123',
      role: 'teacher',
      isActive: true
    });
    nonAdminUserId = nonAdminUser._id;
    const nonAdminToken = AuthService.generateToken(nonAdminUser._id);

    // 1. Auth & RBAC Guard
    const unauthRes = await api('/api/v1/examinations/exams', '');
    const forbiddenRes = await api('/api/v1/examinations/exams', nonAdminToken);
    record(
      'Auth & Role Guard (401 Unauthenticated, 403 Non-Admin)',
      unauthRes.status === 401 && forbiddenRes.status === 403,
      `Unauth=${unauthRes.status}, NonAdmin=${forbiddenRes.status}`
    );

    // Seed academic hierarchy & students directly via Phase 1-4 APIs/models
    const yrRes = await api('/api/v1/academics/academic-years', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `EXAM-YR-${ts}`,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        status: 'active',
        isCurrent: false
      })
    });
    yearId = yrRes.body.data._id;

    const clsRes = await api('/api/v1/academics/classes', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Exam Class ${ts}`,
        level: Number(String(ts).slice(-5)) + 600,
        status: 'active'
      })
    });
    classId = clsRes.body.data._id;

    const secRes = await api('/api/v1/academics/sections', token, {
      method: 'POST',
      body: JSON.stringify({
        name: 'A',
        class: classId,
        academicYear: yearId,
        capacity: 40,
        status: 'active'
      })
    });
    secAId = secRes.body.data._id;

    const subMathRes = await api('/api/v1/academics/subjects', token, {
      method: 'POST',
      body: JSON.stringify({ name: `Mathematics ${ts}`, code: `EMTH${String(ts).slice(-4)}`, type: 'core' })
    });
    mathId = subMathRes.body.data._id;

    const subSciRes = await api('/api/v1/academics/subjects', token, {
      method: 'POST',
      body: JSON.stringify({ name: `Science ${ts}`, code: `ESCI${String(ts).slice(-4)}`, type: 'core' })
    });
    sciId = subSciRes.body.data._id;

    const tDoc = await Teacher.create({
      employeeId: `EXEMP-${ts}`,
      firstName: 'Exam',
      lastName: 'Instructor',
      dateOfBirth: new Date('1985-05-10'),
      gender: 'Male',
      designation: 'Lecturer',
      department: 'Mathematics',
      qualification: 'M.Sc.',
      email: `examtch_${ts}@schoolerp.com`,
      phone: '9888877777',
      status: 'active'
    });
    teacherId = tDoc._id;

    const alloc = await ClassSubject.create({
      class: classId,
      section: secAId,
      subject: mathId,
      teacher: teacherId,
      academicYear: yearId,
      periodsPerWeek: 5
    });
    allocationMathId = alloc._id;

    const mkStudent = async (firstName, lastName, rollNumber, status = 'active') => {
      const stu = await Student.create({
        admissionNumber: `EXADM-${ts}-${rollNumber}`,
        rollNumber,
        firstName,
        lastName,
        dateOfBirth: new Date('2011-03-10'),
        gender: 'Female',
        classRef: classId,
        sectionRef: secAId,
        academicYearRef: yearId,
        status,
        guardian: {
          guardianName: `Parent ${firstName}`,
          relation: 'Father',
          phone: '9999900001'
        }
      });
      studentIds.push(stu._id);
      return String(stu._id);
    };

    aliceId = await mkStudent('Alice', 'TopperA', '01');
    bobId = await mkStudent('Bob', 'TopperB', '02');
    charlieId = await mkStudent('Charlie', 'Mid', '03');
    dianaId = await mkStudent('Diana', 'Absent', '04');
    evanId = await mkStudent('Evan', 'Exempt', '05');
    inactiveStuId = await mkStudent('Inactive', 'Student', '99', 'inactive');

    // Add 1 Phase 4 attendance record for Alice so attendanceSnapshot is exercised
    await StudentAttendance.create({
      student: aliceId,
      section: secAId,
      class: classId,
      academicYear: yearId,
      date: new Date(`${pastDay}T00:00:00.000Z`),
      status: 'present',
      markedBy: adminUserIdFallback(loginRes)
    });

    function adminUserIdFallback(res) {
      return res.body?.data?.user?._id || nonAdminUserId;
    }

    // 2. Grading Scale CRUD & Overlap Validation
    const overlapScaleRes = await api('/api/v1/examinations/grading-scales', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Overlap Scale ${ts}`,
        bands: [
          { minPercent: 80, maxPercent: 100, grade: 'A', gradePoint: 9 },
          { minPercent: 60, maxPercent: 85, grade: 'B', gradePoint: 7 }
        ]
      })
    });
    const validScaleRes = await api('/api/v1/examinations/grading-scales', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Scale ${ts}`,
        bands: DEFAULT_GRADING_BANDS,
        isDefault: false
      })
    });
    customScaleId = validScaleRes.body?.data?._id || '';
    const scaleListRes = await api('/api/v1/examinations/grading-scales', token);
    const scaleGetRes = await api(`/api/v1/examinations/grading-scales/${customScaleId}`, token);
    const scalePatchRes = await api(`/api/v1/examinations/grading-scales/${customScaleId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ description: 'Updated scale description' })
    });

    const tempScaleRes = await api('/api/v1/examinations/grading-scales', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Temp Archive Scale ${ts}`,
        bands: [{ minPercent: 0, maxPercent: 100, grade: 'P', gradePoint: 5 }]
      })
    });
    archiveTestScaleId = tempScaleRes.body?.data?._id || '';
    const archScaleRes = await api(`/api/v1/examinations/grading-scales/${archiveTestScaleId}/archive`, token, {
      method: 'PATCH'
    });

    record(
      'Grading Scale CRUD, Overlapping Band Rejection & Archive',
      overlapScaleRes.status === 400 &&
        validScaleRes.status === 201 &&
        scaleListRes.status === 200 &&
        scaleGetRes.status === 200 &&
        scalePatchRes.status === 200 &&
        scalePatchRes.body.data.description === 'Updated scale description' &&
        archScaleRes.status === 200 &&
        archScaleRes.body.data.status === 'archived',
      `Overlap=${overlapScaleRes.status}, Created=${validScaleRes.status}, Patched=${scalePatchRes.status}, Archived=${archScaleRes.body?.data?.status}`
    );

    // 3. Exam Type CRUD & Duplicate Prevention
    const etRes = await api('/api/v1/examinations/exam-types', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `ExamType ${ts}`,
        code: `ET${String(ts).slice(-4)}`,
        weightage: 50
      })
    });
    examTypeId = etRes.body?.data?._id || '';
    const etListRes = await api('/api/v1/examinations/exam-types', token);
    const etGetRes = await api(`/api/v1/examinations/exam-types/${examTypeId}`, token);
    const etPatchRes = await api(`/api/v1/examinations/exam-types/${examTypeId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ weightage: 45 })
    });
    const dupEtRes = await api('/api/v1/examinations/exam-types', token, {
      method: 'POST',
      body: JSON.stringify({ name: `ExamType ${ts}` })
    });
    const tempEtRes = await api('/api/v1/examinations/exam-types', token, {
      method: 'POST',
      body: JSON.stringify({ name: `TempType ${ts}` })
    });
    archiveTestTypeId = tempEtRes.body?.data?._id || '';
    const archEtRes = await api(`/api/v1/examinations/exam-types/${archiveTestTypeId}/archive`, token, {
      method: 'PATCH'
    });

    record(
      'Exam Type CRUD, Duplicate 409 & Archive',
      etRes.status === 201 &&
        etListRes.status === 200 &&
        etGetRes.status === 200 &&
        etPatchRes.status === 200 &&
        etPatchRes.body.data.weightage === 45 &&
        dupEtRes.status === 409 &&
        archEtRes.status === 200,
      `Created=${etRes.status}, Patched=${etPatchRes.status}, Dup=${dupEtRes.status}, Archived=${archEtRes.status}`
    );

    // 4. Exam & Schedule Validation (endDate >= startDate, passMarks <= maxMarks)
    const badDatesExam = await api('/api/v1/examinations/exams', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Bad Dates Exam ${ts}`,
        examType: examTypeId,
        academicYear: yearId,
        class: classId,
        gradingScale: customScaleId,
        startDate: pastDay,
        endDate: '2025-01-01'
      })
    });

    const createExamRes = await api('/api/v1/examinations/exams', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Mid-Term Exam ${ts}`,
        examType: examTypeId,
        academicYear: yearId,
        class: classId,
        gradingScale: customScaleId,
        startDate: '2026-02-01',
        endDate: '2026-12-20',
        status: 'ongoing'
      })
    });
    examId = createExamRes.body?.data?._id || '';

    const badPassMarksRes = await api(`/api/v1/examinations/exams/${examId}/subjects`, token, {
      method: 'POST',
      body: JSON.stringify({
        subject: mathId,
        examDate: '2026-03-01',
        startTime: '09:00',
        endTime: '12:00',
        maxMarks: 100,
        passMarks: 120
      })
    });

    const addMathRes = await api(`/api/v1/examinations/exams/${examId}/subjects`, token, {
      method: 'POST',
      body: JSON.stringify({
        subject: mathId,
        examDate: '2026-03-01',
        startTime: '09:00',
        endTime: '12:00',
        maxMarks: 100,
        passMarks: 33,
        room: 'Hall A'
      })
    });
    mathSlotId = addMathRes.body?.data?._id || '';

    const dupSubjRes = await api(`/api/v1/examinations/exams/${examId}/subjects`, token, {
      method: 'POST',
      body: JSON.stringify({
        subject: mathId,
        examDate: '2026-03-02',
        startTime: '09:00',
        endTime: '12:00',
        maxMarks: 100,
        passMarks: 33
      })
    });

    const addSciRes = await api(`/api/v1/examinations/exams/${examId}/subjects`, token, {
      method: 'POST',
      body: JSON.stringify({
        subject: sciId,
        sections: [secAId],
        examDate: '2026-03-03',
        startTime: '09:00',
        endTime: '12:00',
        maxMarks: 100,
        passMarks: 33
      })
    });
    sciSlotId = addSciRes.body?.data?._id || '';

    const patchExamRes = await api(`/api/v1/examinations/exams/${examId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ description: 'Mid-Term official schedule' })
    });
    const patchSlotRes = await api(
      `/api/v1/examinations/exams/${examId}/subjects/${sciSlotId}`,
      token,
      {
        method: 'PATCH',
        body: JSON.stringify({ room: 'Lab 102' })
      }
    );

    record(
      'Exam & Schedule Validation (Date bounds, passMarks <= maxMarks, Duplicate subject, PATCH)',
      badDatesExam.status === 400 &&
        createExamRes.status === 201 &&
        badPassMarksRes.status === 400 &&
        addMathRes.status === 201 &&
        dupSubjRes.status === 409 &&
        addSciRes.status === 201 &&
        patchExamRes.status === 200 &&
        patchSlotRes.status === 200 &&
        patchSlotRes.body.data.room === 'Lab 102',
      `BadDates=${badDatesExam.status}, BadPass=${badPassMarksRes.status}, DupSubj=${dupSubjRes.status}, PatchExam=${patchExamRes.status}, PatchSlot=${patchSlotRes.status}`
    );

    // 5. Marks Roster & Validation (Active only, range validation, absent+exempt conflict)
    const rosterRes = await api(
      `/api/v1/examinations/marks/roster?exam=${examId}&examSubject=${mathSlotId}&section=${secAId}`,
      token
    );
    const outOfRangeRes = await api('/api/v1/examinations/marks/bulk', token, {
      method: 'POST',
      body: JSON.stringify({
        exam: examId,
        examSubject: mathSlotId,
        entries: [{ student: aliceId, marksObtained: 105 }]
      })
    });
    const bothFlagsRes = await api('/api/v1/examinations/marks/bulk', token, {
      method: 'POST',
      body: JSON.stringify({
        exam: examId,
        examSubject: mathSlotId,
        entries: [{ student: aliceId, isAbsent: true, isExempt: true }]
      })
    });
    const dupStuRes = await api('/api/v1/examinations/marks/bulk', token, {
      method: 'POST',
      body: JSON.stringify({
        exam: examId,
        examSubject: mathSlotId,
        entries: [
          { student: aliceId, marksObtained: 90 },
          { student: aliceId, marksObtained: 90 }
        ]
      })
    });

    const saveMathRes = await api('/api/v1/examinations/marks/bulk', token, {
      method: 'POST',
      body: JSON.stringify({
        exam: examId,
        examSubject: mathSlotId,
        entries: [
          { student: aliceId, marksObtained: 90 },
          { student: bobId, marksObtained: 85 },
          { student: charlieId, marksObtained: 80 },
          { student: dianaId, marksObtained: 80 },
          { student: evanId, marksObtained: 80 }
        ]
      })
    });
    const saveSciRes = await api('/api/v1/examinations/marks/bulk', token, {
      method: 'POST',
      body: JSON.stringify({
        exam: examId,
        examSubject: sciSlotId,
        section: secAId,
        entries: [
          { student: aliceId, marksObtained: 90 },   // Total 180/200 = 90%, Rank 1
          { student: bobId, marksObtained: 95 },     // Total 180/200 = 90%, Rank 1 (tie)
          { student: charlieId, marksObtained: 70 }, // Total 150/200 = 75%, Rank 4
          { student: dianaId, isAbsent: true },      // Total 80/200 = 40%, Fail, Rank null
          { student: evanId, isExempt: true }        // Total 80/100 = 80%, Pass, Rank 3
        ]
      })
    });

    const rosterStudentIds = (rosterRes.body?.data?.roster || []).map((r) => String(r.student._id));
    record(
      'Marks Roster (Active Filter), Range Validation, Flags & Bulk Save',
      rosterRes.status === 200 &&
        rosterStudentIds.length === 5 &&
        !rosterStudentIds.includes(inactiveStuId) &&
        outOfRangeRes.status === 400 &&
        bothFlagsRes.status === 400 &&
        dupStuRes.status === 409 &&
        saveMathRes.status === 200 &&
        saveSciRes.status === 200,
      `Roster=${rosterStudentIds.length} (inactive excluded), OutOfRange=${outOfRangeRes.status}, BothFlags=${bothFlagsRes.status}, Dup=${dupStuRes.status}`
    );

    // 6. Preview Calculation & Hand Verification (Ties, Absent, Exempt)
    const previewRes = await api(`/api/v1/examinations/results/exams/${examId}/preview`, token, {
      method: 'POST'
    });
    const prevRows = previewRes.body?.data?.results || [];
    const byId = new Map(prevRows.map((r) => [String(r.student), r]));
    const alicePrev = byId.get(aliceId);
    const bobPrev = byId.get(bobId);
    const evanPrev = byId.get(evanId);
    const charliePrev = byId.get(charlieId);
    const dianaPrev = byId.get(dianaId);

    const handMathOk =
      alicePrev?.totalObtained === 180 &&
      alicePrev?.totalMaxMarks === 200 &&
      alicePrev?.percentage === 90 &&
      alicePrev?.rank === 1 &&
      alicePrev?.attendanceSnapshot?.weightedPresent === 1 &&
      alicePrev?.attendanceSnapshot?.percentage === 100 &&
      bobPrev?.percentage === 90 &&
      bobPrev?.rank === 1 &&
      evanPrev?.totalObtained === 80 &&
      evanPrev?.totalMaxMarks === 100 &&
      evanPrev?.percentage === 80 &&
      evanPrev?.isPassed === true &&
      evanPrev?.rank === 3 &&
      charliePrev?.percentage === 75 &&
      charliePrev?.rank === 4 &&
      dianaPrev?.totalObtained === 80 &&
      dianaPrev?.totalMaxMarks === 200 &&
      dianaPrev?.percentage === 40 &&
      dianaPrev?.isPassed === false &&
      dianaPrev?.rank === null;

    record(
      'Preview Calculation & Hand Verification (Tie 1/1/3/4, Absent 80/200 Fail, Exempt 80/100 Pass)',
      previewRes.status === 200 && previewRes.body.data.isReadyToPublish && handMathOk,
      `Alice=${alicePrev?.percentage}% (R${alicePrev?.rank}), Bob=${bobPrev?.percentage}% (R${bobPrev?.rank}), Evan=${evanPrev?.percentage}%/${evanPrev?.totalMaxMarks}max (R${evanPrev?.rank}), Charlie=${charliePrev?.percentage}% (R${charliePrev?.rank}), Diana=${dianaPrev?.percentage}% Pass=${dianaPrev?.isPassed} (R${dianaPrev?.rank})`
    );

    // 7. Lock / Unlock Rejection & Single Mark Audit Trail
    const lockRes = await api(`/api/v1/examinations/exams/${examId}/lock`, token, {
      method: 'PATCH',
      body: JSON.stringify({ reason: 'Pre-publish check' })
    });
    const lockedBulkReject = await api('/api/v1/examinations/marks/bulk', token, {
      method: 'POST',
      body: JSON.stringify({
        exam: examId,
        examSubject: mathSlotId,
        entries: [{ student: charlieId, marksObtained: 82 }]
      })
    });

    const unlockNoReason = await api(`/api/v1/examinations/exams/${examId}/unlock`, token, {
      method: 'PATCH',
      body: JSON.stringify({ reason: 'ok' })
    });
    const unlockOk = await api(`/api/v1/examinations/exams/${examId}/unlock`, token, {
      method: 'PATCH',
      body: JSON.stringify({ reason: 'Correcting Charlie tally' })
    });

    // Get Charlie's math markId to test single PATCH & auditTrail
    const rosterAfterUnlock = await api(
      `/api/v1/examinations/marks/roster?exam=${examId}&examSubject=${mathSlotId}`,
      token
    );
    const charlieMarkId = rosterAfterUnlock.body.data.roster.find(
      (r) => String(r.student._id) === charlieId
    )?.markId;

    const patchMarkRes = await api(`/api/v1/examinations/marks/${charlieMarkId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ marksObtained: 82, reason: 'Re-totaling correction' })
    });
    // Revert back to 80 for consistent summary checks
    await api(`/api/v1/examinations/marks/${charlieMarkId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ marksObtained: 80, reason: 'Restore original score' })
    });

    record(
      'Lock/Unlock Enforcement & Single Mark Audit Trail',
      lockRes.status === 200 &&
        lockedBulkReject.status === 400 &&
        unlockNoReason.status === 400 &&
        unlockOk.status === 200 &&
        patchMarkRes.status === 200 &&
        patchMarkRes.body.data.auditTrail?.length >= 1,
      `LockedReject=${lockedBulkReject.status}, ShortReasonReject=${unlockNoReason.status}, AuditEntries=${patchMarkRes.body?.data?.auditTrail?.length}`
    );

    // 8. Incomplete Publish Rejection + Full Publish + Deletion Guards
    const incExamRes = await api('/api/v1/examinations/exams', token, {
      method: 'POST',
      body: JSON.stringify({
        name: `Incomplete Exam ${ts}`,
        examType: examTypeId,
        academicYear: yearId,
        class: classId,
        gradingScale: customScaleId,
        startDate: '2026-04-01',
        endDate: '2026-04-10',
        status: 'scheduled'
      })
    });
    secondExamId = incExamRes.body.data._id;
    await api(`/api/v1/examinations/exams/${secondExamId}/subjects`, token, {
      method: 'POST',
      body: JSON.stringify({
        subject: mathId,
        examDate: '2026-04-02',
        startTime: '09:00',
        endTime: '12:00',
        maxMarks: 100,
        passMarks: 33
      })
    });
    const incPublishReject = await api(
      `/api/v1/examinations/results/exams/${secondExamId}/publish`,
      token,
      { method: 'POST', body: JSON.stringify({}) }
    );

    const publishOk = await api(`/api/v1/examinations/results/exams/${examId}/publish`, token, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Final exam results approved' })
    });
    const postPublishMarkReject = await api(`/api/v1/examinations/marks/${charlieMarkId}`, token, {
      method: 'PATCH',
      body: JSON.stringify({ marksObtained: 99, reason: 'Should fail while published' })
    });

    const delScaleGuard = await api(`/api/v1/examinations/grading-scales/${customScaleId}`, token, {
      method: 'DELETE'
    });
    const delTypeGuard = await api(`/api/v1/examinations/exam-types/${examTypeId}`, token, {
      method: 'DELETE'
    });
    const delExamGuard = await api(`/api/v1/examinations/exams/${examId}`, token, {
      method: 'DELETE'
    });
    const delSlotGuard = await api(`/api/v1/examinations/exams/${examId}/subjects/${mathSlotId}`, token, {
      method: 'DELETE'
    });

    record(
      'Publish Completeness Guard, Result Snapshot Lock & Deletion Guards',
      incPublishReject.status === 400 &&
        publishOk.status === 200 &&
        publishOk.body.data.publishedCount === 5 &&
        postPublishMarkReject.status === 400 &&
        delScaleGuard.status === 400 &&
        delTypeGuard.status === 400 &&
        delExamGuard.status === 400 &&
        delSlotGuard.status === 400,
      `IncompleteReject=${incPublishReject.status}, Published=${publishOk.body?.data?.publishedCount}, Guards=[${delScaleGuard.status},${delTypeGuard.status},${delExamGuard.status},${delSlotGuard.status}]`
    );

    // 9. Dashboard Stats, Analytics Reports & Report Cards
    const [
      statsRes,
      examListRes,
      examGetRes,
      schedListRes,
      sheetRes,
      summaryRes,
      toppersRes,
      tieToppersRes,
      subjectRes,
      gradeDistRes,
      failedRes,
      stuHistoryRes,
      singleCardRes,
      bulkCardsRes
    ] = await Promise.all([
      api('/api/v1/examinations/exams/stats', token),
      api('/api/v1/examinations/exams', token),
      api(`/api/v1/examinations/exams/${examId}`, token),
      api(`/api/v1/examinations/exams/${examId}/subjects`, token),
      api(`/api/v1/examinations/results/exams/${examId}`, token),
      api(`/api/v1/examinations/reports/summary?examId=${examId}`, token),
      api(`/api/v1/examinations/reports/toppers?examId=${examId}&limit=3`, token),
      api(`/api/v1/examinations/reports/toppers?examId=${examId}&limit=1`, token),
      api(`/api/v1/examinations/reports/subject-analysis?examId=${examId}`, token),
      api(`/api/v1/examinations/reports/grade-distribution?examId=${examId}`, token),
      api(`/api/v1/examinations/reports/failed-students?examId=${examId}`, token),
      api(`/api/v1/examinations/results/students/${aliceId}`, token),
      api(`/api/v1/examinations/results/exams/${examId}/students/${evanId}`, token),
      api(`/api/v1/examinations/results/exams/${examId}/report-cards?sectionId=${secAId}`, token)
    ]);

    const reportsOk =
      statsRes.status === 200 &&
      examListRes.status === 200 &&
      examGetRes.status === 200 &&
      schedListRes.status === 200 &&
      statsRes.body.data.latestPublishedExam?.overallPassPercentage === 80 &&
      sheetRes.status === 200 &&
      sheetRes.body.data.results.length === 5 &&
      summaryRes.status === 200 &&
      summaryRes.body.data.summary.passPercentage === 80 &&
      toppersRes.status === 200 &&
      toppersRes.body.data.toppers.length === 3 &&
      tieToppersRes.status === 200 &&
      tieToppersRes.body.data.toppers.length === 2 &&
      subjectRes.status === 200 &&
      subjectRes.body.data.subjects.length === 2 &&
      gradeDistRes.status === 200 &&
      failedRes.status === 200 &&
      failedRes.body.data.totalFailed === 1 &&
      stuHistoryRes.status === 200 &&
      stuHistoryRes.body.data.results.length === 1 &&
      singleCardRes.status === 200 &&
      singleCardRes.body.data.reportCard.percentage === 80 &&
      bulkCardsRes.status === 200 &&
      bulkCardsRes.body.data.totalCards === 5;

    record(
      'Dashboard Stats, All Performance Reports & Single/Bulk Report Card Payloads',
      reportsOk,
      `PassRate=${summaryRes.body?.data?.summary?.passPercentage}%, Toppers=${toppersRes.body?.data?.toppers?.length}, Failed=${failedRes.body?.data?.totalFailed}, BulkCards=${bulkCardsRes.body?.data?.totalCards}`
    );

    // 10. Unpublish with Reason & Audit Trail Verification
    const unpubNoReason = await api(
      `/api/v1/examinations/results/exams/${examId}/unpublish`,
      token,
      { method: 'POST', body: JSON.stringify({ reason: 'no' }) }
    );
    const unpubOk = await api(
      `/api/v1/examinations/results/exams/${examId}/unpublish`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ reason: 'Re-checking science marks sheet', unlockMarks: true })
      }
    );
    const remainingResultsCount = await Result.countDocuments({ exam: examId });

    record(
      'Unpublish with Mandatory Reason, Audit Trail & Result Snapshot Cleanup',
      unpubNoReason.status === 400 &&
        unpubOk.status === 200 &&
        unpubOk.body.data.published === false &&
        unpubOk.body.data.isMarksLocked === false &&
        remainingResultsCount === 0,
      `ShortReasonReject=${unpubNoReason.status}, Unpublished=${unpubOk.body?.data?.published === false}, ResultsRemaining=${remainingResultsCount}`
    );
  } finally {
    // Cleanup temporary test data cleanly
    const cleanupExams = [examId, secondExamId].filter(Boolean);
    await Result.deleteMany({ exam: { $in: cleanupExams } });
    await Mark.deleteMany({ exam: { $in: cleanupExams } });
    await ExamSubject.deleteMany({ exam: { $in: cleanupExams } });
    await Exam.deleteMany({ _id: { $in: cleanupExams } });
    await GradingScale.deleteMany({ _id: { $in: [customScaleId, archiveTestScaleId].filter(Boolean) } });
    await ExamType.deleteMany({ _id: { $in: [examTypeId, archiveTestTypeId].filter(Boolean) } });

    await StudentAttendance.deleteMany({ student: { $in: studentIds } });
    if (studentIds.length > 0) await Student.deleteMany({ _id: { $in: studentIds } });
    if (allocationMathId) await ClassSubject.deleteOne({ _id: allocationMathId });
    if (teacherId) await Teacher.deleteOne({ _id: teacherId });
    await Subject.deleteMany({ _id: { $in: [mathId, sciId].filter(Boolean) } });
    if (secAId) await Section.deleteOne({ _id: secAId });
    if (classId) await Class.deleteOne({ _id: classId });
    if (yearId) await AcademicYear.deleteOne({ _id: yearId });
    if (nonAdminUserId) await User.deleteOne({ _id: nonAdminUserId });

    server.close();
    await mongoose.connection.close();
  }

  console.log('\n' + '='.repeat(80));
  const passedCount = results.filter((r) => r.passed).length;
  console.log(`  EXAMINATION API TEST RESULTS: ${passedCount}/${results.length} PASSED`);
  console.log('='.repeat(80));

  if (passedCount !== results.length) {
    process.exit(1);
  }
}

runExaminationsTests().catch((err) => {
  console.error('❌ Test suite crashed:', err);
  process.exit(1);
});
