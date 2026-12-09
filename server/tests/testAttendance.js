import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import app from '../src/app.js';
import connectDB from '../src/config/db.js';
import User from '../src/modules/auth/models/User.js';
import AuthService from '../src/modules/auth/services/auth.service.js';
import StudentAttendance from '../src/modules/attendance/models/StudentAttendance.js';
import TeacherAttendance from '../src/modules/attendance/models/TeacherAttendance.js';
import Notification from '../src/modules/attendance/models/Notification.js';
import Holiday from '../src/modules/attendance/models/Holiday.js';
import { getTodayISTKey, getISTWeekday } from '../src/utils/dateIST.js';

const PORT = 5065;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function addDaysToKey(dateKey, deltaDays) {
  const d = new Date(`${dateKey}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

function getRecentNonSundayKeys(todayKey, count = 3) {
  const keys = [];
  let offset = 1;
  while (keys.length < count) {
    const candidate = addDaysToKey(todayKey, -offset);
    if (getISTWeekday(candidate) !== 0) {
      keys.push(candidate);
    }
    offset++;
  }
  return keys; // [mostRecentPast, secondMostRecent, thirdMostRecent]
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

async function runAttendanceTests() {
  console.log('='.repeat(80));
  console.log('  STARTING PHASE 4 ATTENDANCE MANAGEMENT API TEST SUITE');
  console.log('='.repeat(80));

  await connectDB();
  const server = app.listen(PORT);
  console.log(`[Test Server] Listening on ${BASE_URL}\n`);

  const ts = Date.now();
  const todayKey = getTodayISTKey();
  const tomorrowKey = addDaysToKey(todayKey, 1);
  const [pastDay1, pastDay2, holidayTestDay] = getRecentNonSundayKeys(todayKey, 3);
  const todayIsSunday = getISTWeekday(todayKey) === 0;

  let token = '';
  let nonAdminUserId = null;
  let sundayOverrideHolidayId = '';
  let createdHolidayId = '';

  let yearId = '';
  let classId = '';
  let secAId = '';
  let secBId = '';
  let stu1Id = ''; // active with guardian email
  let stu2Id = ''; // active without guardian email
  let stuInactiveId = ''; // inactive in same section (excluded from roster)
  let stuSecBId = ''; // active in Section B (for unmarked section check)
  let teacher1Id = '';
  let teacher2Id = '';

  const results = [];
  const logTest = (name, passed, details = '') => {
    const icon = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${icon} | ${name}`);
    if (details) console.log(`       └─ ${details}`);
    results.push({ name, passed, details });
  };

  try {
    // 1. Auth & authorize('admin') enforcement
    {
      const login = await api('/api/v1/auth/login', null, {
        method: 'POST',
        body: JSON.stringify({ email: 'admin@schoolerp.com', password: 'Admin@123456' })
      });
      token = login.body.data?.token || '';

      const unauth = await api('/api/v1/attendance/stats', null);
      const nonAdmin = await User.create({
        name: 'Temp Attendance Viewer',
        email: `att.nonadmin.${ts}@schoolerp.com`,
        password: 'Password@123',
        role: 'teacher'
      });
      nonAdminUserId = nonAdmin._id;
      const nonAdminToken = AuthService.generateToken(nonAdmin);
      const forbidden = await api('/api/v1/attendance/stats', nonAdminToken);

      logTest(
        "Auth & authorize('admin') on /api/v1/attendance/*",
        Boolean(token) && unauth.status === 401 && forbidden.status === 403,
        `Unauth=${unauth.status}, Non-admin=${forbidden.status}`
      );
    }

    // Seed temporary AcademicYear, Class, Sections, Students & Teachers
    {
      const y = await api('/api/v1/academics/academic-years', token, {
        method: 'POST',
        body: JSON.stringify({
          name: `AY-ATT-${ts}`,
          startDate: `${todayKey.slice(0, 4)}-01-01`,
          endDate: `${Number(todayKey.slice(0, 4)) + 1}-03-31`,
          isCurrent: false
        })
      });
      yearId = y.body.data?._id;

      const c = await api('/api/v1/academics/classes', token, {
        method: 'POST',
        body: JSON.stringify({ name: `Grade ATT-${ts}-10`, level: 9200 + (ts % 500) })
      });
      classId = c.body.data?._id;

      const sA = await api('/api/v1/academics/sections', token, {
        method: 'POST',
        body: JSON.stringify({ name: 'A', class: classId, academicYear: yearId, capacity: 40 })
      });
      secAId = sA.body.data?._id;

      const sB = await api('/api/v1/academics/sections', token, {
        method: 'POST',
        body: JSON.stringify({ name: 'B', class: classId, academicYear: yearId, capacity: 40 })
      });
      secBId = sB.body.data?._id;

      const st1 = await api('/api/v1/students', token, {
        method: 'POST',
        body: JSON.stringify({
          admissionNumber: `ADM-ATT-${ts}-1`,
          rollNumber: '01',
          firstName: 'Aarav',
          lastName: 'Sharma',
          dateOfBirth: '2011-03-10',
          gender: 'Male',
          sectionRef: secAId,
          guardian: {
            guardianName: 'Rajesh Sharma',
            relation: 'Father',
            phone: '9876541001',
            email: `parent.aarav.${ts}@example.com`
          }
        })
      });
      stu1Id = st1.body.data?._id;

      const st2 = await api('/api/v1/students', token, {
        method: 'POST',
        body: JSON.stringify({
          admissionNumber: `ADM-ATT-${ts}-2`,
          rollNumber: '02',
          firstName: 'Meera',
          lastName: 'Nair',
          dateOfBirth: '2011-07-21',
          gender: 'Female',
          sectionRef: secAId,
          guardian: {
            guardianName: 'Lakshmi Nair',
            relation: 'Mother',
            phone: '9876541002',
            email: '' // No guardian email -> in-app skipped notification
          }
        })
      });
      stu2Id = st2.body.data?._id;

      const stInactive = await api('/api/v1/students', token, {
        method: 'POST',
        body: JSON.stringify({
          admissionNumber: `ADM-ATT-${ts}-3`,
          rollNumber: '03',
          firstName: 'Inactive',
          lastName: 'Student',
          dateOfBirth: '2011-05-05',
          gender: 'Male',
          status: 'inactive',
          sectionRef: secAId,
          guardian: {
            guardianName: 'Inactive Parent',
            relation: 'Father',
            phone: '9876541003'
          }
        })
      });
      stuInactiveId = stInactive.body.data?._id;

      const stSecB = await api('/api/v1/students', token, {
        method: 'POST',
        body: JSON.stringify({
          admissionNumber: `ADM-ATT-${ts}-4`,
          rollNumber: '01',
          firstName: 'Diya',
          lastName: 'Verma',
          dateOfBirth: '2011-09-14',
          gender: 'Female',
          sectionRef: secBId,
          guardian: {
            guardianName: 'Anil Verma',
            relation: 'Father',
            phone: '9876541004'
          }
        })
      });
      stuSecBId = stSecB.body.data?._id;

      const t1 = await api('/api/v1/teachers', token, {
        method: 'POST',
        body: JSON.stringify({
          employeeId: `EMP-ATT-${ts}-1`,
          firstName: 'Vikram',
          lastName: 'Rao',
          dateOfBirth: '1986-01-15',
          gender: 'Male',
          designation: 'Lecturer',
          department: `DeptATT-${ts}`,
          qualification: 'M.Sc.',
          email: `vikram.att.${ts}@schoolerp.com`,
          phone: '9876591001'
        })
      });
      teacher1Id = t1.body.data?._id;

      const t2 = await api('/api/v1/teachers', token, {
        method: 'POST',
        body: JSON.stringify({
          employeeId: `EMP-ATT-${ts}-2`,
          firstName: 'Anita',
          lastName: 'Desai',
          dateOfBirth: '1989-10-02',
          gender: 'Female',
          designation: 'Teacher',
          department: `DeptATT-${ts}`,
          qualification: 'B.Ed.',
          email: `anita.att.${ts}@schoolerp.com`,
          phone: '9876591002'
        })
      });
      teacher2Id = t2.body.data?._id;

      if (todayIsSunday) {
        const sunHol = await api('/api/v1/attendance/holidays', token, {
          method: 'POST',
          body: JSON.stringify({
            date: todayKey,
            name: 'Sunday Test Override',
            type: 'weekend-override',
            isWorkingDay: true
          })
        });
        sundayOverrideHolidayId = sunHol.body.data?._id || '';
      }
    }

    // 2. Holidays CRUD, holiday block, and future date rejection
    {
      const holCreate = await api('/api/v1/attendance/holidays', token, {
        method: 'POST',
        body: JSON.stringify({
          date: holidayTestDay,
          name: `Test Holiday ${ts}`,
          type: 'school',
          academicYear: yearId
        })
      });
      createdHolidayId = holCreate.body.data?._id;

      const holList = await api(
        `/api/v1/attendance/holidays?startDate=${holidayTestDay}&endDate=${holidayTestDay}`,
        token
      );

      const blockedOnHoliday = await api('/api/v1/attendance/students/bulk', token, {
        method: 'POST',
        body: JSON.stringify({ section: secAId, date: holidayTestDay, markAllPresent: true })
      });

      const blockedFuture = await api('/api/v1/attendance/students/bulk', token, {
        method: 'POST',
        body: JSON.stringify({ section: secAId, date: tomorrowKey, markAllPresent: true })
      });

      const holDel = await api(`/api/v1/attendance/holidays/${createdHolidayId}`, token, {
        method: 'DELETE'
      });
      if (holDel.status === 200) createdHolidayId = '';

      logTest(
        'Holidays CRUD, Holiday Non-Working Guard & Future Date Rejection',
        holCreate.status === 201 &&
          holList.body.data?.holidays?.length === 1 &&
          blockedOnHoliday.status === 400 &&
          blockedFuture.status === 400 &&
          holDel.status === 200,
        `Holiday=${holCreate.status}, OnHoliday=${blockedOnHoliday.status}, Future=${blockedFuture.status}`
      );
    }

    // 3. Roster check, single create, 409 duplicate prevention, & audit trail update
    let singleStuAttId = '';
    {
      const rosterRes = await api(
        `/api/v1/attendance/students/roster?section=${secAId}&date=${pastDay1}`,
        token
      );
      const rosterIds = (rosterRes.body.data?.roster || []).map((r) => String(r.student._id));

      const singleCreate = await api('/api/v1/attendance/students', token, {
        method: 'POST',
        body: JSON.stringify({
          student: stu1Id,
          section: secAId,
          date: pastDay1,
          status: 'present',
          remarks: 'On time'
        })
      });
      singleStuAttId = singleCreate.body.data?._id;

      // Duplicate create for same student + date -> 409
      const dupCreate = await api('/api/v1/attendance/students', token, {
        method: 'POST',
        body: JSON.stringify({
          student: stu1Id,
          section: secAId,
          date: pastDay1,
          status: 'late'
        })
      });

      // Update single record -> records auditTrail
      const singleUpdate = await api(`/api/v1/attendance/students/${singleStuAttId}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'late',
          remarks: 'Arrived 10m late',
          reason: 'Bus delay'
        })
      });

      logTest(
        'Student Roster (Active only), Single Create, Duplicate 409 Guard & Audit Trail Update',
        rosterRes.status === 200 &&
          rosterIds.includes(stu1Id) &&
          rosterIds.includes(stu2Id) &&
          !rosterIds.includes(stuInactiveId) &&
          singleCreate.status === 201 &&
          dupCreate.status === 409 &&
          singleUpdate.status === 200 &&
          singleUpdate.body.data?.auditTrail?.length === 1 &&
          singleUpdate.body.data?.auditTrail?.[0]?.previousStatus === 'present',
        `Roster count=${rosterIds.length} (inactive excluded), Dup=${dupCreate.status}, AuditTrail len=${singleUpdate.body.data?.auditTrail?.length}`
      );
    }

    // 4. Bulk markAllPresent shortcut + overrides + today's attendance + absence notifications
    {
      // Bulk mark pastDay1 on Sec A with stu2 absent (without SMTP configured -> skipped in-app)
      const bulkPast = await api('/api/v1/attendance/students/bulk', token, {
        method: 'POST',
        body: JSON.stringify({
          section: secAId,
          date: pastDay1,
          markAllPresent: true,
          entries: [{ student: stu2Id, status: 'absent', remarks: 'Unplanned absence' }]
        })
      });

      // Re-run bulk mark with stu2 absent on same pastDay1 -> must NOT create duplicate notification
      await api('/api/v1/attendance/students/bulk', token, {
        method: 'POST',
        body: JSON.stringify({
          section: secAId,
          date: pastDay1,
          entries: [{ student: stu2Id, status: 'absent', remarks: 'Updated remark' }]
        })
      });

      // Mark today on Sec A so dashboard stats have today's data (leave Sec B unmarked for unmarkedSectionsToday!)
      const bulkToday = await api('/api/v1/attendance/students/bulk', token, {
        method: 'POST',
        body: JSON.stringify({
          section: secAId,
          date: todayKey,
          markAllPresent: true,
          entries: [{ student: stu1Id, status: 'half-day', remarks: 'Left early' }]
        })
      });

      const stu2Notifs = await api(
        `/api/v1/attendance/notifications?student=${stu2Id}&startDate=${pastDay1}&endDate=${pastDay1}`,
        token
      );

      logTest(
        'Bulk Mark (markAllPresent + Overrides), Unconfigured SMTP Fallback & Notification Deduplication',
        bulkPast.status === 200 &&
          bulkToday.status === 200 &&
          stu2Notifs.status === 200 &&
          stu2Notifs.body.data?.notifications?.length === 1 &&
          stu2Notifs.body.data?.notifications?.[0]?.status === 'skipped',
        `Stu2 notif count=${stu2Notifs.body.data?.notifications?.length}, status=${stu2Notifs.body.data?.notifications?.[0]?.status}`
      );
    }

    // 5. Notification Failure Handling (bad SMTP doesn't block attendance save) + Retry endpoint
    {
      const prevEnv = {
        SMTP_HOST: process.env.SMTP_HOST,
        SMTP_PORT: process.env.SMTP_PORT,
        SMTP_USER: process.env.SMTP_USER,
        SMTP_PASS: process.env.SMTP_PASS,
        SMTP_TIMEOUT_MS: process.env.SMTP_TIMEOUT_MS
      };

      // Configure unreachable localhost port so Nodemailer fails cleanly
      process.env.SMTP_HOST = '127.0.0.1';
      process.env.SMTP_PORT = '1';
      process.env.SMTP_USER = 'test@example.com';
      process.env.SMTP_PASS = 'badpass';
      process.env.SMTP_TIMEOUT_MS = '500';

      let markRes;
      let failedList;
      let retryRes;
      let readRes;

      try {
        markRes = await api('/api/v1/attendance/students/bulk', token, {
          method: 'POST',
          body: JSON.stringify({
            section: secAId,
            date: pastDay2,
            entries: [
              { student: stu1Id, status: 'absent', remarks: 'Fever' },
              { student: stu2Id, status: 'absent', remarks: 'Travel' }
            ]
          })
        });

        failedList = await api(
          `/api/v1/attendance/notifications?student=${stu1Id}&status=failed`,
          token
        );
        const failedId = failedList.body.data?.notifications?.[0]?._id;

        retryRes = await api(`/api/v1/attendance/notifications/${failedId}/retry`, token, {
          method: 'POST'
        });
        readRes = await api(`/api/v1/attendance/notifications/${failedId}/read`, token, {
          method: 'PATCH'
        });
      } finally {
        for (const [k, v] of Object.entries(prevEnv)) {
          if (v === undefined) delete process.env[k];
          else process.env[k] = v;
        }
      }

      logTest(
        'SMTP Failure Isolation (Attendance still saves), Notification List Filter, Retry & Read',
        markRes?.status === 200 &&
          failedList?.body?.data?.notifications?.length === 1 &&
          Boolean(failedList?.body?.data?.notifications?.[0]?.error) &&
          retryRes?.status === 200 &&
          retryRes?.body?.data?.status === 'failed' &&
          readRes?.status === 200 &&
          readRes?.body?.data?.isRead === true,
        `Attendance saved=${markRes?.status}; Failed notif err="${failedList?.body?.data?.notifications?.[0]?.error}"`
      );
    }

    // 6. Teacher Attendance: Roster, Single + Duplicate 409, Bulk, Update + Audit Trail, Summary
    {
      const tRoster = await api(
        `/api/v1/attendance/teachers/roster?date=${todayKey}&department=DeptATT-${ts}`,
        token
      );

      const tSingle = await api('/api/v1/attendance/teachers', token, {
        method: 'POST',
        body: JSON.stringify({
          teacher: teacher1Id,
          date: pastDay1,
          status: 'present',
          checkInTime: '08:45',
          checkOutTime: '15:30'
        })
      });
      const tAttId = tSingle.body.data?._id;

      const tDup = await api('/api/v1/attendance/teachers', token, {
        method: 'POST',
        body: JSON.stringify({
          teacher: teacher1Id,
          date: pastDay1,
          status: 'late'
        })
      });

      const tUpdate = await api(`/api/v1/attendance/teachers/${tAttId}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          status: 'late',
          checkInTime: '09:15',
          reason: 'Traffic'
        })
      });

      const tBulkToday = await api('/api/v1/attendance/teachers/bulk', token, {
        method: 'POST',
        body: JSON.stringify({
          date: todayKey,
          department: `DeptATT-${ts}`,
          markAllPresent: true,
          entries: [{ teacher: teacher2Id, status: 'on-leave', remarks: 'Personal leave' }]
        })
      });

      const tSummary = await api(`/api/v1/attendance/teachers/${teacher1Id}/summary`, token);

      logTest(
        'Teacher Attendance Roster, Duplicate 409 Guard, Audit Trail, Bulk & Summary',
        tRoster.status === 200 &&
          tRoster.body.data?.totalTeachers === 2 &&
          tSingle.status === 201 &&
          tDup.status === 409 &&
          tUpdate.status === 200 &&
          tUpdate.body.data?.auditTrail?.length === 1 &&
          tBulkToday.status === 200 &&
          tSummary.status === 200 &&
          tSummary.body.data?.summary?.percentage === 100,
        `Teacher1 pct=${tSummary.body.data?.summary?.percentage}%, AuditTrail=${tUpdate.body.data?.auditTrail?.length}`
      );
    }

    // 7. Student Summary, History & Percentage Verification (late=1, half-day=0.5, absent=0)
    {
      // stu1 on pastDay1=late(1), pastDay2=absent(0), today=half-day(0.5) => 1.5 / 3 = 50%
      const summary = await api(
        `/api/v1/attendance/students/${stu1Id}/summary?startDate=${pastDay2}&endDate=${todayKey}`,
        token
      );
      const history = await api(
        `/api/v1/attendance/students?student=${stu1Id}&page=1&limit=10`,
        token
      );

      logTest(
        'Student Summary & History Percentage Calculation (late=1, half-day=0.5, absent=0)',
        summary.status === 200 &&
          summary.body.data?.summary?.percentage === 50 &&
          summary.body.data?.summary?.countedDays === 3 &&
          history.status === 200 &&
          history.body.data?.records?.length === 3,
        `Percentage=${summary.body.data?.summary?.percentage}% (${summary.body.data?.summary?.weightedPresent}/${summary.body.data?.summary?.countedDays})`
      );
    }

    // 8. Reports (Daily, Monthly Student x Day Grid, Percentages, Low Attendance, Teacher Summary) & Dashboard Stats
    {
      const daily = await api(
        `/api/v1/attendance/reports/daily?date=${todayKey}&section=${secAId}`,
        token
      );

      const monthNum = Number(todayKey.slice(5, 7));
      const yearNum = Number(todayKey.slice(0, 4));
      const monthly = await api(
        `/api/v1/attendance/reports/monthly?section=${secAId}&month=${monthNum}&year=${yearNum}`,
        token
      );

      const pctReport = await api(
        `/api/v1/attendance/reports/student-percentages?section=${secAId}&startDate=${pastDay2}&endDate=${todayKey}`,
        token
      );

      const lowReport = await api(
        `/api/v1/attendance/reports/low-attendance?section=${secAId}&startDate=${pastDay2}&endDate=${todayKey}&threshold=75`,
        token
      );

      const teacherReport = await api(
        `/api/v1/attendance/reports/teachers?department=DeptATT-${ts}&startDate=${pastDay2}&endDate=${todayKey}`,
        token
      );

      const stats = await api('/api/v1/attendance/stats', token);
      const hasUnmarkedSecB = stats.body.data?.unmarkedSectionsToday?.some(
        (s) => String(s._id) === String(secBId)
      );

      logTest(
        'Reports (Daily, Monthly Grid, Percentages, Low-Attendance <75%, Teachers) & Dashboard Stats',
        daily.status === 200 &&
          daily.body.data?.sections?.[0]?.totalMarked === 2 &&
          monthly.status === 200 &&
          monthly.body.data?.rows?.length === 2 &&
          pctReport.status === 200 &&
          lowReport.status === 200 &&
          lowReport.body.data?.flaggedCount === 2 &&
          teacherReport.status === 200 &&
          teacherReport.body.data?.teachers?.length === 2 &&
          stats.status === 200 &&
          typeof stats.body.data?.students?.attendanceRateToday === 'number' &&
          stats.body.data?.teachers?.presentToday >= 1 &&
          hasUnmarkedSecB,
        `LowAttendance flagged=${lowReport.body.data?.flaggedCount}, Today rate=${stats.body.data?.students?.attendanceRateToday}%, Unmarked SecB=${hasUnmarkedSecB}`
      );
    }
  } catch (err) {
    console.error('[Attendance Test Error]', err);
  } finally {
    // Cleanup all test records cleanly
    const testStudentIds = [stu1Id, stu2Id, stuInactiveId, stuSecBId].filter(Boolean);
    const testTeacherIds = [teacher1Id, teacher2Id].filter(Boolean);

    if (testStudentIds.length > 0) {
      await StudentAttendance.deleteMany({ student: { $in: testStudentIds } });
      await Notification.deleteMany({ 'recipient.student': { $in: testStudentIds } });
    }
    if (testTeacherIds.length > 0) {
      await TeacherAttendance.deleteMany({ teacher: { $in: testTeacherIds } });
    }
    if (createdHolidayId) await Holiday.findByIdAndDelete(createdHolidayId);
    if (sundayOverrideHolidayId) await Holiday.findByIdAndDelete(sundayOverrideHolidayId);

    for (const sId of testStudentIds) {
      await api(`/api/v1/students/${sId}/archive`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: true })
      });
      await api(`/api/v1/students/${sId}`, token, { method: 'DELETE' });
    }
    for (const tId of testTeacherIds) {
      await api(`/api/v1/teachers/${tId}/archive`, token, {
        method: 'PATCH',
        body: JSON.stringify({ isArchived: true })
      });
      await api(`/api/v1/teachers/${tId}`, token, { method: 'DELETE' });
    }
    if (secAId) await api(`/api/v1/academics/sections/${secAId}`, token, { method: 'DELETE' });
    if (secBId) await api(`/api/v1/academics/sections/${secBId}`, token, { method: 'DELETE' });
    if (classId) await api(`/api/v1/academics/classes/${classId}`, token, { method: 'DELETE' });
    if (yearId) await api(`/api/v1/academics/academic-years/${yearId}`, token, { method: 'DELETE' });
    if (nonAdminUserId) await User.findByIdAndDelete(nonAdminUserId);

    server.close();
    await mongoose.connection.close();

    console.log('\n' + '='.repeat(80));
    const passed = results.filter((r) => r.passed).length;
    console.log(`  ATTENDANCE API TEST RESULTS: ${passed}/${results.length} PASSED`);
    console.log('='.repeat(80));
    process.exit(results.length > 0 && passed === results.length ? 0 : 1);
  }
}

runAttendanceTests();
