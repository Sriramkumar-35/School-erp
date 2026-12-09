import Subject from '../models/Subject.js';
import ClassSubject from '../models/ClassSubject.js';
import Timetable from '../models/Timetable.js';
import Teacher from '../../teachers/models/Teacher.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class SubjectService {
  static async create(data, userId) {
    const normalizedCode = data.code.trim().toUpperCase();
    const existing = await Subject.findOne({ code: normalizedCode });
    if (existing) {
      throw ApiError.conflict(`Subject code '${normalizedCode}' already exists (${existing.name}).`);
    }

    const subject = new Subject({
      ...data,
      code: normalizedCode,
      createdBy: userId
    });
    await subject.save();
    return subject;
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query, 'name');
    const filter = {};

    if (query.type) filter.type = query.type;
    if (query.status) filter.status = query.status;
    if (query.search?.trim()) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { code: regex }];
    }

    const [subjects, total] = await Promise.all([
      Subject.find(filter).sort(sortOptions).skip(skip).limit(limit),
      Subject.countDocuments(filter)
    ]);

    return {
      subjects,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const subject = await Subject.findById(id);
    if (!subject) {
      throw ApiError.notFound(`Subject with ID ${id} not found`);
    }
    return subject;
  }

  static async update(id, data) {
    const subject = await Subject.findById(id);
    if (!subject) {
      throw ApiError.notFound(`Subject with ID ${id} not found`);
    }

    if (data.code) {
      const normalizedCode = data.code.trim().toUpperCase();
      const dup = await Subject.findOne({ _id: { $ne: id }, code: normalizedCode });
      if (dup) {
        throw ApiError.conflict(`Subject code '${normalizedCode}' already exists (${dup.name}).`);
      }
      data.code = normalizedCode;
    }

    Object.assign(subject, data);
    await subject.save();
    return subject;
  }

  static async updateStatus(id, status) {
    const subject = await Subject.findById(id);
    if (!subject) {
      throw ApiError.notFound(`Subject with ID ${id} not found`);
    }
    subject.status = status;
    await subject.save();
    return subject;
  }

  static async remove(id) {
    const subject = await Subject.findById(id);
    if (!subject) {
      throw ApiError.notFound(`Subject with ID ${id} not found`);
    }

    const [allocationsCount, timetableCount, teachersCount] = await Promise.all([
      ClassSubject.countDocuments({ subject: id }),
      Timetable.countDocuments({ subject: id }),
      Teacher.countDocuments({ subjectRefs: id })
    ]);

    if (allocationsCount > 0 || timetableCount > 0 || teachersCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete subject '${subject.name} (${subject.code})' because it is referenced by ${teachersCount} teacher(s), ${allocationsCount} allocation(s), and ${timetableCount} timetable slot(s). Deactivate it instead.`
      );
    }

    await Subject.findByIdAndDelete(id);
    return { id, code: subject.code, name: subject.name };
  }
}

export default SubjectService;
