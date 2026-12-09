import mongoose from 'mongoose';
import StudentAttendance from '../models/StudentAttendance.js';
import TeacherAttendance from '../models/TeacherAttendance.js';
import Holiday from '../models/Holiday.js';
import Notification from '../models/Notification.js';
import Student from '../../student/models/Student.js';
import Teacher from '../../teachers/models/Teacher.js';
import Section from '../../academics/models/Section.js';
import AcademicYear from '../../academics/models/AcademicYear.js';
import HolidayService from './holiday.service.js';
import ApiError from '../../../utils/apiError.js';
import {
  toISTDate,
  toISTDateKey,
  getTodayISTDate,
  getTodayISTKey,
  getISTMonthRange,
  getISTWeekday,
  listISTDateKeysBetween
} from '../../../utils/dateIST.js';
import {
  ATTENDANCE_CONFIG,
  calculateAttendanceSummary
} from '../constants/attendance.constants.js';

function tallyStatusCounts(rows) {
  const counts = {};
  for (const r of rows) {
    counts[r._id] = r.count;
  }
  return counts;
}

async function resolveDefaultDateRange(startDateInput, endDateInput) {
  const endDate = endDateInput ? toISTDate(endDateInput) : getTodayISTDate();
  if (startDateInput) {
    const startDate = toISTDate(startDateInput);
    if (endDate < startDate) {
      throw ApiError.badRequest('endDate must be on or after startDate.');
    }
    return { startDate, endDate };
  }

  const currentYear = await AcademicYear.findOne({ isCurrent: true }).lean();
  const startDate = currentYear?.startDate
    ? toISTDate(currentYear.startDate)
    : new Date(endDate.getTime() - 29 * 24 * 60 * 60 * 1000);

  return {
    startDate: startDate > endDate ? endDate : startDate,
    endDate
  };
}

export class AttendanceStatsService {
  /**
   * Dashboard summary metrics for today (Asia/Kolkata).
   */
  static async getDashboardStats() {
    const todayDate = getTodayISTDate();
    const todayKey = getTodayISTKey();

    const currentYear =
      (await AcademicYear.findOne({ isCurrent: true }).lean()) ||
      (await AcademicYear.findOne({ status: 'active' }).sort({ startDate: -1 }).lean());

    const activeSectionsFilter = {
      status: 'active',
      ...(currentYear ? { academicYear: currentYear._id } : {})
    };

    const sevenDaysAgo = new Date(todayDate.getTime() - 6 * 24 * 60 * 60 * 1000);
    const last7Keys = listISTDateKeysBetween(sevenDaysAgo, todayDate);

    const [
      workingDay,
      totalActiveStudents,
      todayStudentAgg,
      totalActiveTeachers,
      todayTeacherAgg,
      activeSections,
      enrolledPerSection,
      markedSectionsToday,
      notificationAgg,
      trendAgg
    ] = await Promise.all([
      HolidayService.checkWorkingDay(todayDate),
      Student.countDocuments({ isArchived: false, status: 'active' }),
      StudentAttendance.aggregate([
        { $match: { date: todayDate } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Teacher.countDocuments({ isArchived: false, status: { $in: ['active', 'on-leave'] } }),
      TeacherAttendance.aggregate([
        { $match: { date: todayDate } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Section.find(activeSectionsFilter)
        .populate('class', 'name level')
        .populate('academicYear', 'name')
        .lean(),
      Student.aggregate([
        { $match: { isArchived: false, status: 'active' } },
        { $group: { _id: '$sectionRef', count: { $sum: 1 } } }
      ]),
      StudentAttendance.distinct('section', { date: todayDate }),
      Notification.aggregate([
        { $match: { date: todayDate } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      StudentAttendance.aggregate([
        { $match: { date: { $gte: sevenDaysAgo, $lte: todayDate } } },
        {
          $group: {
            _id: { date: '$date', status: '$status' },
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const trendMap = new Map();
    for (const row of trendAgg) {
      const key = toISTDateKey(row._id.date);
      if (!trendMap.has(key)) trendMap.set(key, {});
      trendMap.get(key)[row._id.status] = row.count;
    }

    const last7DaysTrend = last7Keys.map((key) => {
      const counts = trendMap.get(key) || {};
      const daySummary = calculateAttendanceSummary(
        counts,
        ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS
      );
      const d = new Date(`${key}T00:00:00.000Z`);
      const shortLabel = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC'
      });
      return {
        date: key,
        label: shortLabel,
        rate: daySummary.percentage,
        present: daySummary.present,
        absent: daySummary.absent,
        late: daySummary.late,
        halfDay: daySummary.halfDay,
        totalMarked: daySummary.totalMarked
      };
    });

    const studentCounts = tallyStatusCounts(todayStudentAgg);
    const studentSummary = calculateAttendanceSummary(
      studentCounts,
      ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS
    );

    const teacherCounts = tallyStatusCounts(todayTeacherAgg);
    const teacherSummary = calculateAttendanceSummary(
      teacherCounts,
      ATTENDANCE_CONFIG.TEACHER_STATUS_WEIGHTS
    );

    const enrolledMap = new Map(enrolledPerSection.map((e) => [String(e._id), e.count]));
    const markedSet = new Set(markedSectionsToday.map((id) => String(id)));

    const unmarkedSectionsToday = activeSections
      .filter((sec) => (enrolledMap.get(String(sec._id)) || 0) > 0 && !markedSet.has(String(sec._id)))
      .map((sec) => ({
        _id: sec._id,
        name: sec.name,
        className: sec.class?.name || '',
        academicYearName: sec.academicYear?.name || '',
        enrolledStudents: enrolledMap.get(String(sec._id)) || 0
      }));

    const notifCounts = tallyStatusCounts(notificationAgg);

    return {
      today: {
        date: todayKey,
        ...workingDay
      },
      students: {
        totalActive: totalActiveStudents,
        markedToday: studentSummary.totalMarked,
        attendanceRateToday: studentSummary.percentage,
        presentToday: studentSummary.present,
        absentToday: studentSummary.absent,
        lateToday: studentSummary.late,
        halfDayToday: studentSummary.halfDay,
        excusedToday: studentSummary.excused
      },
      teachers: {
        totalActive: totalActiveTeachers,
        markedToday: teacherSummary.totalMarked,
        attendanceRateToday: teacherSummary.percentage,
        presentToday: teacherSummary.present + teacherSummary.late,
        absentToday: teacherSummary.absent,
        lateToday: teacherSummary.late,
        halfDayToday: teacherSummary.halfDay,
        onLeaveToday: teacherSummary.onLeave
      },
      unmarkedSectionsCount: unmarkedSectionsToday.length,
      unmarkedSectionsToday,
      last7DaysTrend,
      notificationsToday: {
        sent: notifCounts.sent || 0,
        pending: notifCounts.pending || 0,
        skipped: notifCounts.skipped || 0,
        failed: notifCounts.failed || 0
      }
    };
  }

  /**
   * Daily attendance report grouped by section/class for a date.
   */
  static async getDailyReport(query = {}) {
    const targetDate = query.date ? toISTDate(query.date) : getTodayISTDate();
    const dateKey = toISTDateKey(targetDate);

    const sectionFilter = { status: 'active' };
    if (query.section) sectionFilter._id = query.section;
    if (query.class) sectionFilter.class = query.class;
    if (query.academicYear) sectionFilter.academicYear = query.academicYear;

    const [workingDay, sections, enrolledCounts, attendanceAgg] = await Promise.all([
      HolidayService.checkWorkingDay(targetDate),
      Section.find(sectionFilter)
        .populate('class', 'name level')
        .populate('academicYear', 'name')
        .lean(),
      Student.aggregate([
        { $match: { isArchived: false, status: 'active' } },
        { $group: { _id: '$sectionRef', count: { $sum: 1 } } }
      ]),
      StudentAttendance.aggregate([
        {
          $match: {
            date: targetDate,
            ...(query.section ? { section: new mongoose.Types.ObjectId(query.section) } : {}),
            ...(query.class ? { class: new mongoose.Types.ObjectId(query.class) } : {}),
            ...(query.academicYear
              ? { academicYear: new mongoose.Types.ObjectId(query.academicYear) }
              : {})
          }
        },
        {
          $group: {
            _id: { section: '$section', status: '$status' },
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const enrolledMap = new Map(enrolledCounts.map((c) => [String(c._id), c.count]));
    const secStatusMap = new Map();

    for (const row of attendanceAgg) {
      const secId = String(row._id.section);
      if (!secStatusMap.has(secId)) secStatusMap.set(secId, {});
      secStatusMap.get(secId)[row._id.status] = row.count;
    }

    const totalTallies = {};
    const sectionsReport = sections
      .map((sec) => {
        const counts = secStatusMap.get(String(sec._id)) || {};
        for (const [k, v] of Object.entries(counts)) {
          totalTallies[k] = (totalTallies[k] || 0) + v;
        }
        const summary = calculateAttendanceSummary(counts, ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS);
        return {
          sectionId: sec._id,
          sectionName: sec.name,
          classId: sec.class?._id || sec.class,
          className: sec.class?.name || '',
          classLevel: sec.class?.level ?? 999,
          academicYearName: sec.academicYear?.name || '',
          enrolledStudents: enrolledMap.get(String(sec._id)) || 0,
          isMarked: summary.totalMarked > 0,
          ...summary
        };
      })
      .sort((a, b) => a.classLevel - b.classLevel || a.sectionName.localeCompare(b.sectionName));

    return {
      date: dateKey,
      workingDay,
      overall: calculateAttendanceSummary(totalTallies, ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS),
      sections: sectionsReport
    };
  }

  /**
   * Monthly attendance report per section (student x day grid data).
   */
  static async getMonthlyReport({ section: sectionId, month, year }) {
    const section = await Section.findById(sectionId)
      .populate('class', 'name level')
      .populate('academicYear', 'name')
      .lean();
    if (!section) {
      throw ApiError.notFound(`Section with ID ${sectionId} not found`);
    }

    const { startDate, endDate } = getISTMonthRange(year, month);
    const dateKeys = listISTDateKeysBetween(startDate, endDate);

    const [students, records, holidays] = await Promise.all([
      Student.find({ sectionRef: sectionId, isArchived: false, status: 'active' })
        .select('studentId admissionNumber rollNumber firstName lastName')
        .sort({ rollNumber: 1, firstName: 1 })
        .lean(),
      StudentAttendance.find({
        section: sectionId,
        date: { $gte: startDate, $lte: endDate }
      }).lean(),
      Holiday.find({ date: { $gte: startDate, $lte: endDate } }).lean()
    ]);

    const holidayByKey = new Map(holidays.map((h) => [toISTDateKey(h.date), h]));

    const days = dateKeys.map((key) => {
      const hol = holidayByKey.get(key);
      const weekday = getISTWeekday(key);
      const isNonWorking =
        (hol && !hol.isWorkingDay) ||
        (ATTENDANCE_CONFIG.NON_WORKING_WEEKDAYS.includes(weekday) && !(hol && hol.isWorkingDay));

      return {
        date: key,
        dayOfMonth: Number(key.slice(-2)),
        weekday,
        isNonWorking,
        holidayName: hol?.name || null
      };
    });

    const recordByStudentAndKey = new Map();
    for (const rec of records) {
      const sId = String(rec.student);
      const key = toISTDateKey(rec.date);
      if (!recordByStudentAndKey.has(sId)) recordByStudentAndKey.set(sId, new Map());
      recordByStudentAndKey.get(sId).set(key, rec.status);
    }

    const rows = students.map((stu) => {
      const dayMap = recordByStudentAndKey.get(String(stu._id)) || new Map();
      const dailyMarks = {};
      const statusCounts = {};

      for (const key of dateKeys) {
        const status = dayMap.get(key) || null;
        dailyMarks[key] = status;
        if (status) {
          statusCounts[status] = (statusCounts[status] || 0) + 1;
        }
      }

      return {
        student: stu,
        dailyMarks,
        summary: calculateAttendanceSummary(statusCounts, ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS)
      };
    });

    return {
      section,
      month,
      year,
      days,
      rows
    };
  }

  /**
   * Student attendance percentages by date range (reused by low-attendance report).
   */
  static async getStudentPercentages(query = {}) {
    const { startDate, endDate } = await resolveDefaultDateRange(query.startDate, query.endDate);

    const studentFilter = { isArchived: false, status: 'active' };
    if (query.section) studentFilter.sectionRef = query.section;
    if (query.class) studentFilter.classRef = query.class;
    if (query.academicYear) studentFilter.academicYearRef = query.academicYear;

    const students = await Student.find(studentFilter)
      .select('studentId admissionNumber rollNumber firstName lastName classRef sectionRef academicYearRef guardian')
      .populate('classRef', 'name level')
      .populate('sectionRef', 'name')
      .populate('academicYearRef', 'name')
      .sort({ rollNumber: 1, firstName: 1 })
      .lean();

    const studentIds = students.map((s) => s._id);
    const agg = await StudentAttendance.aggregate([
      {
        $match: {
          student: { $in: studentIds },
          date: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: { student: '$student', status: '$status' },
          count: { $sum: 1 }
        }
      }
    ]);

    const tallyMap = new Map();
    for (const row of agg) {
      const sId = String(row._id.student);
      if (!tallyMap.has(sId)) tallyMap.set(sId, {});
      tallyMap.get(sId)[row._id.status] = row.count;
    }

    const items = students.map((stu) => {
      const counts = tallyMap.get(String(stu._id)) || {};
      return {
        student: stu,
        summary: calculateAttendanceSummary(counts, ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS)
      };
    });

    return {
      startDate: toISTDateKey(startDate),
      endDate: toISTDateKey(endDate),
      totalStudents: items.length,
      students: items
    };
  }

  /**
   * Students whose attendance percentage falls below threshold (default 75%).
   */
  static async getLowAttendanceReport(query = {}) {
    const threshold = Number(query.threshold ?? ATTENDANCE_CONFIG.LOW_ATTENDANCE_THRESHOLD);
    const report = await AttendanceStatsService.getStudentPercentages(query);

    const flagged = report.students
      .filter((item) => item.summary.countedDays > 0 && item.summary.percentage < threshold)
      .sort((a, b) => a.summary.percentage - b.summary.percentage);

    return {
      startDate: report.startDate,
      endDate: report.endDate,
      threshold,
      flaggedCount: flagged.length,
      students: flagged
    };
  }

  /**
   * Teacher attendance summary over a date range.
   */
  static async getTeacherSummaryReport(query = {}) {
    const { startDate, endDate } = await resolveDefaultDateRange(query.startDate, query.endDate);

    const teacherFilter = { isArchived: false, status: { $in: ['active', 'on-leave'] } };
    if (query.department) {
      teacherFilter.department = { $regex: new RegExp(`^${query.department}$`, 'i') };
    }

    const teachers = await Teacher.find(teacherFilter)
      .select('teacherId employeeId firstName lastName department designation status')
      .sort({ department: 1, firstName: 1 })
      .lean();

    const teacherIds = teachers.map((t) => t._id);
    const agg = await TeacherAttendance.aggregate([
      {
        $match: {
          teacher: { $in: teacherIds },
          date: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: { teacher: '$teacher', status: '$status' },
          count: { $sum: 1 }
        }
      }
    ]);

    const tallyMap = new Map();
    for (const row of agg) {
      const tId = String(row._id.teacher);
      if (!tallyMap.has(tId)) tallyMap.set(tId, {});
      tallyMap.get(tId)[row._id.status] = row.count;
    }

    const items = teachers.map((teacher) => {
      const counts = tallyMap.get(String(teacher._id)) || {};
      return {
        teacher,
        summary: calculateAttendanceSummary(counts, ATTENDANCE_CONFIG.TEACHER_STATUS_WEIGHTS)
      };
    });

    return {
      startDate: toISTDateKey(startDate),
      endDate: toISTDateKey(endDate),
      totalTeachers: items.length,
      teachers: items
    };
  }
}

export default AttendanceStatsService;
