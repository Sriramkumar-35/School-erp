import mongoose from 'mongoose';
import TeacherAttendance from '../models/TeacherAttendance.js';
import Teacher from '../../teachers/models/Teacher.js';
import HolidayService from './holiday.service.js';
import ApiError from '../../../utils/apiError.js';
import { toISTDate, toISTDateKey, getTodayISTKey, isFutureISTDate } from '../../../utils/dateIST.js';
import {
  ATTENDANCE_CONFIG,
  calculateAttendanceSummary
} from '../constants/attendance.constants.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class TeacherAttendanceService {
  /**
   * Returns active teachers merged with existing attendance records for a date.
   */
  static async getRoster({ date, department }) {
    const targetDateInput = date || getTodayISTKey();
    const istDate = toISTDate(targetDateInput);
    const dateKey = toISTDateKey(istDate);

    const teacherFilter = { isArchived: false, status: { $in: ['active', 'on-leave'] } };
    if (department) {
      teacherFilter.department = { $regex: new RegExp(`^${department}$`, 'i') };
    }

    const [workingCheck, teachers, existingRecords] = await Promise.all([
      HolidayService.checkWorkingDay(istDate),
      Teacher.find(teacherFilter)
        .select('teacherId employeeId firstName lastName fullName avatar department designation status')
        .sort({ department: 1, firstName: 1 })
        .lean(),
      TeacherAttendance.find({ date: istDate })
        .populate('markedBy', 'name email')
        .populate('updatedBy', 'name email')
        .populate('auditTrail.updatedBy', 'name email')
        .lean()
    ]);

    const recordMap = new Map(existingRecords.map((r) => [String(r.teacher), r]));

    const roster = teachers.map((teacher) => {
      const existing = recordMap.get(String(teacher._id)) || null;
      return {
        teacher,
        attendanceId: existing?._id || null,
        status: existing?.status || null,
        checkInTime: existing?.checkInTime || '',
        checkOutTime: existing?.checkOutTime || '',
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
      totalTeachers: roster.length,
      markedCount: roster.filter((r) => r.attendanceId !== null).length,
      roster
    };
  }

  /**
   * Single teacher attendance create with duplicate check (409 on teacher+date collision).
   */
  static async createSingle(data, userId) {
    const { istDate, dateKey } = await HolidayService.assertValidAttendanceDate(data.date);

    const teacher = await Teacher.findById(data.teacher);
    if (!teacher || teacher.isArchived) {
      throw ApiError.notFound('Teacher not found or is archived');
    }

    const existing = await TeacherAttendance.findOne({
      teacher: teacher._id,
      date: istDate
    });
    if (existing) {
      throw ApiError.conflict(
        `Attendance for '${teacher.firstName} ${teacher.lastName}' on ${dateKey} is already recorded.`
      );
    }

    const record = await TeacherAttendance.create({
      teacher: teacher._id,
      date: istDate,
      status: data.status,
      checkInTime: data.checkInTime || '',
      checkOutTime: data.checkOutTime || '',
      remarks: data.remarks || '',
      markedBy: userId
    });

    return TeacherAttendanceService.getById(record._id);
  }

  /**
   * Bulk mark/update teacher attendance for a date.
   */
  static async bulkMark(data, userId) {
    const { istDate, dateKey } = await HolidayService.assertValidAttendanceDate(data.date);

    const teacherFilter = { isArchived: false, status: { $in: ['active', 'on-leave'] } };
    if (data.department) {
      teacherFilter.department = { $regex: new RegExp(`^${data.department}$`, 'i') };
    }

    const activeTeachers = await Teacher.find(teacherFilter).select('_id status');
    if (activeTeachers.length === 0) {
      throw ApiError.badRequest('No active teachers found matching criteria.');
    }

    const teacherById = new Map(activeTeachers.map((t) => [String(t._id), t]));
    const overrideMap = new Map();

    for (const entry of data.entries || []) {
      const tId = String(entry.teacher);
      if (overrideMap.has(tId)) {
        throw ApiError.conflict('Duplicate teacher entries provided in bulk attendance request.');
      }
      if (!teacherById.has(tId)) {
        throw ApiError.badRequest(`Teacher ${tId} is not active or does not match department.`);
      }
      overrideMap.set(tId, {
        status: entry.status,
        checkInTime: entry.checkInTime || '',
        checkOutTime: entry.checkOutTime || '',
        remarks: entry.remarks || ''
      });
    }

    const finalEntries = new Map();
    if (data.markAllPresent) {
      for (const [tId, teacherDoc] of teacherById.entries()) {
        const defaultStatus = teacherDoc.status === 'on-leave' ? 'on-leave' : 'present';
        finalEntries.set(
          tId,
          overrideMap.get(tId) || {
            status: defaultStatus,
            checkInTime: '',
            checkOutTime: '',
            remarks: ''
          }
        );
      }
    } else {
      for (const [tId, val] of overrideMap.entries()) {
        finalEntries.set(tId, val);
      }
    }

    const existingRecords = await TeacherAttendance.find({
      teacher: { $in: Array.from(finalEntries.keys()) },
      date: istDate
    });
    const existingMap = new Map(existingRecords.map((r) => [String(r.teacher), r]));

    let createdCount = 0;
    let updatedCount = 0;

    for (const [tId, entry] of finalEntries.entries()) {
      const existing = existingMap.get(tId);
      if (!existing) {
        await TeacherAttendance.create({
          teacher: tId,
          date: istDate,
          status: entry.status,
          checkInTime: entry.checkInTime,
          checkOutTime: entry.checkOutTime,
          remarks: entry.remarks,
          markedBy: userId
        });
        createdCount++;
      } else {
        const changed =
          existing.status !== entry.status ||
          (existing.remarks || '') !== (entry.remarks || '') ||
          (existing.checkInTime || '') !== (entry.checkInTime || '') ||
          (existing.checkOutTime || '') !== (entry.checkOutTime || '');

        if (changed) {
          existing.auditTrail.push({
            previousStatus: existing.status,
            newStatus: entry.status,
            previousRemarks: existing.remarks || '',
            newRemarks: entry.remarks || '',
            reason: data.reason || 'Bulk teacher attendance update',
            updatedBy: userId,
            updatedAt: new Date()
          });
          existing.status = entry.status;
          existing.checkInTime = entry.checkInTime;
          existing.checkOutTime = entry.checkOutTime;
          existing.remarks = entry.remarks;
          existing.updatedBy = userId;
          await existing.save();
          updatedCount++;
        }
      }
    }

    return {
      date: dateKey,
      processedCount: finalEntries.size,
      createdCount,
      updatedCount
    };
  }

  /**
   * Updates a single teacher attendance record with audit trail.
   */
  static async updateSingle(id, data, userId) {
    const record = await TeacherAttendance.findById(id);
    if (!record) {
      throw ApiError.notFound(`Teacher attendance record with ID ${id} not found`);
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
    if (data.checkInTime !== undefined) record.checkInTime = data.checkInTime;
    if (data.checkOutTime !== undefined) record.checkOutTime = data.checkOutTime;
    record.remarks = nextRemarks;
    record.updatedBy = userId;
    await record.save();

    return TeacherAttendanceService.getById(record._id);
  }

  static async getById(id) {
    const record = await TeacherAttendance.findById(id)
      .populate('teacher', 'teacherId employeeId firstName lastName department designation')
      .populate('markedBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('auditTrail.updatedBy', 'name email');

    if (!record) {
      throw ApiError.notFound(`Teacher attendance record with ID ${id} not found`);
    }
    return record;
  }

  static async getAll(query) {
    const { page, limit, skip } = parsePaginationAndSort(query, 'date', 'desc');
    const filter = {};

    if (query.teacher) filter.teacher = query.teacher;
    if (query.status) filter.status = query.status;

    if (query.department) {
      const teachers = await Teacher.find({
        department: { $regex: new RegExp(`^${query.department}$`, 'i') }
      }).select('_id');
      filter.teacher = { $in: teachers.map((t) => t._id) };
    }

    if (query.date) {
      filter.date = toISTDate(query.date);
    } else if (query.startDate || query.endDate) {
      filter.date = {};
      if (query.startDate) filter.date.$gte = toISTDate(query.startDate);
      if (query.endDate) filter.date.$lte = toISTDate(query.endDate);
    }

    const [records, total] = await Promise.all([
      TeacherAttendance.find(filter)
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('teacher', 'teacherId employeeId firstName lastName department designation')
        .populate('markedBy', 'name email')
        .populate('updatedBy', 'name email')
        .populate('auditTrail.updatedBy', 'name email'),
      TeacherAttendance.countDocuments(filter)
    ]);

    return {
      records,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  /**
   * Returns overall attendance summary and recent log history for a teacher.
   */
  static async getTeacherSummary(teacherId, query = {}) {
    const teacher = await Teacher.findById(teacherId).select(
      'teacherId employeeId firstName lastName department designation status'
    );
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${teacherId} not found`);
    }

    const match = { teacher: new mongoose.Types.ObjectId(teacherId) };
    if (query.startDate || query.endDate) {
      match.date = {};
      if (query.startDate) match.date.$gte = toISTDate(query.startDate);
      if (query.endDate) match.date.$lte = toISTDate(query.endDate);
    }

    const [statusAgg, recentRecords] = await Promise.all([
      TeacherAttendance.aggregate([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      TeacherAttendance.find(match)
        .sort({ date: -1 })
        .limit(30)
        .populate('markedBy', 'name')
        .populate('updatedBy', 'name')
    ]);

    const statusCounts = {};
    statusAgg.forEach((row) => {
      statusCounts[row._id] = row.count;
    });

    return {
      teacher,
      summary: calculateAttendanceSummary(statusCounts, ATTENDANCE_CONFIG.TEACHER_STATUS_WEIGHTS),
      recentHistory: recentRecords
    };
  }
}

export default TeacherAttendanceService;
