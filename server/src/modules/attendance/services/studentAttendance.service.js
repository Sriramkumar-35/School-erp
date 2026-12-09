import mongoose from 'mongoose';
import StudentAttendance from '../models/StudentAttendance.js';
import Student from '../../student/models/Student.js';
import Section from '../../academics/models/Section.js';
import HolidayService from './holiday.service.js';
import NotificationService from './notification.service.js';
import ApiError from '../../../utils/apiError.js';
import { toISTDate, toISTDateKey, getTodayISTKey, isFutureISTDate } from '../../../utils/dateIST.js';
import {
  ATTENDANCE_CONFIG,
  calculateAttendanceSummary
} from '../constants/attendance.constants.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class StudentAttendanceService {
  /**
   * Returns active enrolled students in a section merged with existing marks for a date.
   */
  static async getRoster({ section: sectionId, date }) {
    const targetDateInput = date || getTodayISTKey();
    const istDate = toISTDate(targetDateInput);
    const dateKey = toISTDateKey(istDate);

    const section = await Section.findById(sectionId)
      .populate('class', 'name level')
      .populate('academicYear', 'name isCurrent')
      .lean();
    if (!section) {
      throw ApiError.notFound(`Section with ID ${sectionId} not found`);
    }

    const [workingCheck, students, existingRecords] = await Promise.all([
      HolidayService.checkWorkingDay(istDate),
      Student.find({
        sectionRef: sectionId,
        isArchived: false,
        status: 'active'
      })
        .select('studentId admissionNumber rollNumber firstName lastName fullName avatar guardian')
        .sort({ rollNumber: 1, firstName: 1 })
        .lean(),
      StudentAttendance.find({
        section: sectionId,
        date: istDate
      })
        .populate('markedBy', 'name email')
        .populate('updatedBy', 'name email')
        .populate('auditTrail.updatedBy', 'name email')
        .lean()
    ]);

    const recordMap = new Map(existingRecords.map((r) => [String(r.student), r]));

    const roster = students.map((stu) => {
      const existing = recordMap.get(String(stu._id)) || null;
      return {
        student: stu,
        attendanceId: existing?._id || null,
        status: existing?.status || null,
        remarks: existing?.remarks || '',
        markedBy: existing?.markedBy || null,
        updatedBy: existing?.updatedBy || null,
        auditTrail: existing?.auditTrail || []
      };
    });

    return {
      date: dateKey,
      isFutureDate: isFutureISTDate(istDate),
      workingDay: workingCheck,
      section,
      totalStudents: roster.length,
      markedCount: existingRecords.length,
      roster
    };
  }

  /**
   * Single-student attendance create with duplicate check (409 on student+date collision).
   */
  static async createSingle(data, userId) {
    const { istDate, dateKey } = await HolidayService.assertValidAttendanceDate(data.date);

    const student = await Student.findById(data.student).populate({
      path: 'sectionRef',
      select: 'name class academicYear status',
      populate: { path: 'class', select: 'name' }
    });
    if (!student || student.isArchived) {
      throw ApiError.notFound('Active student not found');
    }
    if (student.status !== 'active') {
      throw ApiError.badRequest(
        `Cannot mark attendance for student with status '${student.status}'.`
      );
    }

    const sectionId = data.section || String(student.sectionRef?._id || student.sectionRef);
    if (String(student.sectionRef?._id || student.sectionRef) !== String(sectionId)) {
      throw ApiError.badRequest('Student is not enrolled in the specified section.');
    }

    const existing = await StudentAttendance.findOne({
      student: student._id,
      date: istDate
    });
    if (existing) {
      throw ApiError.conflict(
        `Attendance for '${student.firstName} ${student.lastName}' on ${dateKey} is already recorded.`
      );
    }

    const record = await StudentAttendance.create({
      student: student._id,
      section: sectionId,
      class: student.classRef,
      academicYear: student.academicYearRef,
      date: istDate,
      status: data.status,
      remarks: data.remarks || '',
      markedBy: userId
    });

    if (data.status === 'absent') {
      const sectionLabel = student.sectionRef?.class?.name
        ? `${student.sectionRef.class.name} - ${student.sectionRef.name}`
        : '';
      await NotificationService.dispatchAbsenceNotifications(
        [{ student, attendanceId: record._id, sectionId }],
        istDate,
        sectionLabel
      );
    }

    return StudentAttendanceService.getById(record._id);
  }

  /**
   * Bulk mark/update attendance for a whole section on a date (with markAllPresent shortcut).
   */
  static async bulkMark(data, userId) {
    const { istDate, dateKey } = await HolidayService.assertValidAttendanceDate(data.date);

    const section = await Section.findById(data.section).populate('class', 'name');
    if (!section) {
      throw ApiError.notFound(`Section with ID ${data.section} not found`);
    }
    if (section.status !== 'active') {
      throw ApiError.badRequest('Cannot mark attendance for an inactive section.');
    }

    const activeStudents = await Student.find({
      sectionRef: section._id,
      isArchived: false,
      status: 'active'
    });
    if (activeStudents.length === 0) {
      throw ApiError.badRequest('No active enrolled students found in this section.');
    }

    const studentById = new Map(activeStudents.map((s) => [String(s._id), s]));
    const overrideMap = new Map();

    for (const entry of data.entries || []) {
      const sId = String(entry.student);
      if (overrideMap.has(sId)) {
        throw ApiError.conflict('Duplicate student entries provided in bulk attendance request.');
      }
      if (!studentById.has(sId)) {
        throw ApiError.badRequest(
          `Student ${sId} is not currently active and enrolled in section '${section.name}'.`
        );
      }
      overrideMap.set(sId, {
        status: entry.status,
        remarks: entry.remarks || ''
      });
    }

    // Build final entry map: markAllPresent fills unmentioned roster students as 'present'
    const finalEntries = new Map();
    if (data.markAllPresent) {
      for (const sId of studentById.keys()) {
        finalEntries.set(sId, overrideMap.get(sId) || { status: 'present', remarks: '' });
      }
    } else {
      for (const [sId, val] of overrideMap.entries()) {
        finalEntries.set(sId, val);
      }
    }

    const existingRecords = await StudentAttendance.find({
      student: { $in: Array.from(finalEntries.keys()) },
      date: istDate
    });
    const existingMap = new Map(existingRecords.map((r) => [String(r.student), r]));

    let createdCount = 0;
    let updatedCount = 0;
    const newlyAbsent = [];

    for (const [sId, entry] of finalEntries.entries()) {
      const existing = existingMap.get(sId);
      const studentDoc = studentById.get(sId);

      if (!existing) {
        const created = await StudentAttendance.create({
          student: sId,
          section: section._id,
          class: section.class?._id || section.class,
          academicYear: section.academicYear,
          date: istDate,
          status: entry.status,
          remarks: entry.remarks,
          markedBy: userId
        });
        createdCount++;
        if (entry.status === 'absent') {
          newlyAbsent.push({ student: studentDoc, attendanceId: created._id, sectionId: section._id });
        }
      } else {
        const statusChanged = existing.status !== entry.status;
        const remarksChanged = (existing.remarks || '') !== (entry.remarks || '');
        if (statusChanged || remarksChanged) {
          const prevStatus = existing.status;
          existing.auditTrail.push({
            previousStatus: existing.status,
            newStatus: entry.status,
            previousRemarks: existing.remarks || '',
            newRemarks: entry.remarks || '',
            reason: data.reason || 'Bulk attendance update',
            updatedBy: userId,
            updatedAt: new Date()
          });
          existing.status = entry.status;
          existing.remarks = entry.remarks;
          existing.updatedBy = userId;
          await existing.save();
          updatedCount++;

          if (prevStatus !== 'absent' && entry.status === 'absent') {
            newlyAbsent.push({
              student: studentDoc,
              attendanceId: existing._id,
              sectionId: section._id
            });
          }
        }
      }
    }

    const sectionLabel = `${section.class?.name || ''} - ${section.name}`.trim();
    const notifications = await NotificationService.dispatchAbsenceNotifications(
      newlyAbsent,
      istDate,
      sectionLabel
    );

    return {
      date: dateKey,
      sectionId: section._id,
      processedCount: finalEntries.size,
      createdCount,
      updatedCount,
      notificationsTriggered: notifications.length
    };
  }

  /**
   * Updates a single student attendance record and appends an audit trail entry.
   */
  static async updateSingle(id, data, userId) {
    const record = await StudentAttendance.findById(id).populate('student');
    if (!record) {
      throw ApiError.notFound(`Student attendance record with ID ${id} not found`);
    }

    if (isFutureISTDate(record.date)) {
      throw ApiError.badRequest('Cannot edit future attendance records.');
    }

    const prevStatus = record.status;
    const prevRemarks = record.remarks || '';
    const nextRemarks = data.remarks !== undefined ? data.remarks : prevRemarks;

    record.auditTrail.push({
      previousStatus: prevStatus,
      newStatus: data.status,
      previousRemarks: prevRemarks,
      newRemarks: nextRemarks,
      reason: data.reason || 'Admin status adjustment',
      updatedBy: userId,
      updatedAt: new Date()
    });
    record.status = data.status;
    record.remarks = nextRemarks;
    record.updatedBy = userId;
    await record.save();

    if (prevStatus !== 'absent' && data.status === 'absent' && record.student) {
      const sectionDoc = await Section.findById(record.section).populate('class', 'name');
      const sectionLabel = sectionDoc
        ? `${sectionDoc.class?.name || ''} - ${sectionDoc.name}`
        : '';
      await NotificationService.dispatchAbsenceNotifications(
        [{ student: record.student, attendanceId: record._id, sectionId: record.section }],
        record.date,
        sectionLabel
      );
    }

    return StudentAttendanceService.getById(record._id);
  }

  static async getById(id) {
    const record = await StudentAttendance.findById(id)
      .populate('student', 'studentId admissionNumber rollNumber firstName lastName')
      .populate('section', 'name')
      .populate('class', 'name level')
      .populate('academicYear', 'name')
      .populate('markedBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('auditTrail.updatedBy', 'name email');

    if (!record) {
      throw ApiError.notFound(`Student attendance record with ID ${id} not found`);
    }
    return record;
  }

  static async getAll(query) {
    const { page, limit, skip } = parsePaginationAndSort(query, 'date', 'desc');
    const filter = {};

    if (query.section) filter.section = query.section;
    if (query.class) filter.class = query.class;
    if (query.academicYear) filter.academicYear = query.academicYear;
    if (query.student) filter.student = query.student;
    if (query.status) filter.status = query.status;

    if (query.date) {
      filter.date = toISTDate(query.date);
    } else if (query.startDate || query.endDate) {
      filter.date = {};
      if (query.startDate) filter.date.$gte = toISTDate(query.startDate);
      if (query.endDate) filter.date.$lte = toISTDate(query.endDate);
    }

    const [records, total] = await Promise.all([
      StudentAttendance.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('student', 'studentId admissionNumber rollNumber firstName lastName')
        .populate('section', 'name')
        .populate('class', 'name level')
        .populate('academicYear', 'name')
        .populate('markedBy', 'name email')
        .populate('updatedBy', 'name email')
        .populate('auditTrail.updatedBy', 'name email'),
      StudentAttendance.countDocuments(filter)
    ]);

    return {
      records,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  /**
   * Returns overall attendance summary and recent log history for a student.
   */
  static async getStudentSummary(studentId, query = {}) {
    const student = await Student.findById(studentId)
      .select('studentId admissionNumber rollNumber firstName lastName classRef sectionRef academicYearRef')
      .populate('classRef', 'name')
      .populate('sectionRef', 'name')
      .populate('academicYearRef', 'name');
    if (!student) {
      throw ApiError.notFound(`Student with ID ${studentId} not found`);
    }

    const match = { student: new mongoose.Types.ObjectId(studentId) };
    if (query.academicYear) {
      match.academicYear = new mongoose.Types.ObjectId(query.academicYear);
    }
    if (query.startDate || query.endDate) {
      match.date = {};
      if (query.startDate) match.date.$gte = toISTDate(query.startDate);
      if (query.endDate) match.date.$lte = toISTDate(query.endDate);
    }

    const [statusAgg, recentRecords] = await Promise.all([
      StudentAttendance.aggregate([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      StudentAttendance.find(match)
        .sort({ date: -1 })
        .limit(30)
        .populate('section', 'name')
        .populate('class', 'name')
        .populate('markedBy', 'name')
        .populate('updatedBy', 'name')
    ]);

    const statusCounts = {};
    statusAgg.forEach((row) => {
      statusCounts[row._id] = row.count;
    });

    return {
      student,
      threshold: ATTENDANCE_CONFIG.LOW_ATTENDANCE_THRESHOLD,
      summary: calculateAttendanceSummary(statusCounts, ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS),
      recentHistory: recentRecords
    };
  }
}

export default StudentAttendanceService;
