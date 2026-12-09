import Holiday from '../models/Holiday.js';
import AcademicYear from '../../academics/models/AcademicYear.js';
import ApiError from '../../../utils/apiError.js';
import {
  toISTDate,
  toISTDateKey,
  isFutureISTDate,
  getISTWeekday
} from '../../../utils/dateIST.js';
import { ATTENDANCE_CONFIG } from '../constants/attendance.constants.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class HolidayService {
  /**
   * Checks whether the given date is a working school day in Asia/Kolkata.
   */
  static async checkWorkingDay(dateInput) {
    const istDate = toISTDate(dateInput);
    const dateKey = toISTDateKey(istDate);
    const weekday = getISTWeekday(istDate);

    const holiday = await Holiday.findOne({ date: istDate }).lean();
    if (holiday && !holiday.isWorkingDay) {
      return {
        dateKey,
        istDate,
        isWorkingDay: false,
        isHoliday: true,
        holiday,
        reason: `${holiday.name} (${holiday.type} holiday)`
      };
    }

    if (
      ATTENDANCE_CONFIG.NON_WORKING_WEEKDAYS.includes(weekday) &&
      !(holiday && holiday.isWorkingDay)
    ) {
      return {
        dateKey,
        istDate,
        isWorkingDay: false,
        isHoliday: false,
        holiday: null,
        reason: 'Configured non-working weekend day'
      };
    }

    return {
      dateKey,
      istDate,
      isWorkingDay: true,
      isHoliday: false,
      holiday: holiday || null,
      reason: null
    };
  }

  /**
   * Rejects future IST dates and non-working holidays/weekends unless overridden.
   */
  static async assertValidAttendanceDate(dateInput) {
    const istDate = toISTDate(dateInput);
    const dateKey = toISTDateKey(istDate);

    if (isFutureISTDate(istDate)) {
      throw ApiError.badRequest(
        `Cannot mark attendance for future date '${dateKey}' (Asia/Kolkata).`
      );
    }

    const workingCheck = await HolidayService.checkWorkingDay(istDate);
    if (!workingCheck.isWorkingDay) {
      throw ApiError.badRequest(
        `Attendance cannot be marked on '${dateKey}': ${workingCheck.reason}.`
      );
    }

    return { istDate, dateKey };
  }

  static async create(data, userId) {
    const istDate = toISTDate(data.date);
    const dateKey = toISTDateKey(istDate);

    if (data.academicYear) {
      const year = await AcademicYear.findById(data.academicYear);
      if (!year) throw ApiError.notFound('Referenced academic year not found');
    }

    const existing = await Holiday.findOne({ date: istDate });
    if (existing) {
      throw ApiError.conflict(
        `A holiday or calendar rule ('${existing.name}') already exists for date '${dateKey}'.`
      );
    }

    const holiday = new Holiday({
      ...data,
      date: istDate,
      createdBy: userId
    });
    await holiday.save();
    return Holiday.findById(holiday._id).populate('academicYear', 'name isCurrent');
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query, 'date', 'asc');
    const filter = {};

    if (query.academicYear) filter.academicYear = query.academicYear;
    if (query.type) filter.type = query.type;
    if (query.startDate || query.endDate) {
      filter.date = {};
      if (query.startDate) filter.date.$gte = toISTDate(query.startDate);
      if (query.endDate) filter.date.$lte = toISTDate(query.endDate);
    }

    const [holidays, total] = await Promise.all([
      Holiday.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('academicYear', 'name isCurrent'),
      Holiday.countDocuments(filter)
    ]);

    return {
      holidays,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async remove(id) {
    const holiday = await Holiday.findById(id);
    if (!holiday) {
      throw ApiError.notFound(`Holiday with ID ${id} not found`);
    }
    await Holiday.findByIdAndDelete(id);
    return { id, date: toISTDateKey(holiday.date), name: holiday.name };
  }
}

export default HolidayService;
