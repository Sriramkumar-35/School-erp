import AcademicYear from '../models/AcademicYear.js';
import Section from '../models/Section.js';
import ClassSubject from '../models/ClassSubject.js';
import Timetable from '../models/Timetable.js';
import Student from '../../student/models/Student.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class AcademicYearService {
  static async create(data, userId) {
    const existing = await AcademicYear.findOne({ name: data.name.trim() });
    if (existing) {
      throw ApiError.conflict(`Academic year '${data.name}' already exists.`);
    }

    if (data.isCurrent) {
      await AcademicYear.updateMany({ isCurrent: true }, { $set: { isCurrent: false } });
    }

    const year = new AcademicYear({
      ...data,
      status: data.isCurrent ? 'active' : data.status,
      createdBy: userId
    });
    await year.save();
    return year;
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query, 'startDate');
    const filter = {};

    if (query.status) filter.status = query.status;
    if (query.search?.trim()) {
      filter.name = new RegExp(query.search.trim(), 'i');
    }

    const [academicYears, total] = await Promise.all([
      AcademicYear.find(filter).sort(sortOptions).skip(skip).limit(limit),
      AcademicYear.countDocuments(filter)
    ]);

    return {
      academicYears,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const year = await AcademicYear.findById(id);
    if (!year) {
      throw ApiError.notFound(`Academic year with ID ${id} not found`);
    }
    return year;
  }

  static async update(id, data) {
    const year = await AcademicYear.findById(id);
    if (!year) {
      throw ApiError.notFound(`Academic year with ID ${id} not found`);
    }

    if (data.name && data.name.trim() !== year.name) {
      const dup = await AcademicYear.findOne({ name: data.name.trim(), _id: { $ne: id } });
      if (dup) {
        throw ApiError.conflict(`Academic year '${data.name}' already exists.`);
      }
    }

    const nextStart = data.startDate || year.startDate;
    const nextEnd = data.endDate || year.endDate;
    if (new Date(nextEnd) <= new Date(nextStart)) {
      throw ApiError.badRequest('End date must be after start date.');
    }

    if (data.isCurrent === true) {
      await AcademicYear.updateMany(
        { _id: { $ne: id }, isCurrent: true },
        { $set: { isCurrent: false } }
      );
      if (!data.status) data.status = 'active';
    }

    Object.assign(year, data);
    await year.save();
    return year;
  }

  static async setCurrent(id) {
    const year = await AcademicYear.findById(id);
    if (!year) {
      throw ApiError.notFound(`Academic year with ID ${id} not found`);
    }

    if (year.status === 'archived') {
      throw ApiError.badRequest('Cannot set an archived academic year as current.');
    }

    await AcademicYear.updateMany(
      { _id: { $ne: id }, isCurrent: true },
      { $set: { isCurrent: false } }
    );

    year.isCurrent = true;
    year.status = 'active';
    await year.save();
    return year;
  }

  static async updateStatus(id, status) {
    const year = await AcademicYear.findById(id);
    if (!year) {
      throw ApiError.notFound(`Academic year with ID ${id} not found`);
    }

    if (year.isCurrent && status === 'archived') {
      throw ApiError.badRequest('Cannot archive the current active academic year. Set another year as current first.');
    }

    year.status = status;
    await year.save();
    return year;
  }

  static async remove(id) {
    const year = await AcademicYear.findById(id);
    if (!year) {
      throw ApiError.notFound(`Academic year with ID ${id} not found`);
    }

    if (year.isCurrent) {
      throw ApiError.badRequest('Cannot delete the current academic year. Archive it after activating another year.');
    }

    const [sectionsCount, allocationsCount, timetableCount, studentsCount] = await Promise.all([
      Section.countDocuments({ academicYear: id }),
      ClassSubject.countDocuments({ academicYear: id }),
      Timetable.countDocuments({ academicYear: id }),
      Student.countDocuments({ academicYearRef: id })
    ]);

    if (sectionsCount > 0 || allocationsCount > 0 || timetableCount > 0 || studentsCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete academic year '${year.name}' because it is referenced by ${sectionsCount} section(s), ${studentsCount} student(s), ${allocationsCount} allocation(s), and ${timetableCount} timetable slot(s). Deactivate or archive it instead.`
      );
    }

    await AcademicYear.findByIdAndDelete(id);
    return { id, name: year.name };
  }
}

export default AcademicYearService;
