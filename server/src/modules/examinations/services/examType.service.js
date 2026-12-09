import ExamType from '../models/ExamType.js';
import Exam from '../models/Exam.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class ExamTypeService {
  static async create(data, userId) {
    const existing = await ExamType.findOne({
      name: new RegExp(`^${data.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
    });
    if (existing) {
      throw ApiError.conflict(`An exam type named '${data.name}' already exists.`);
    }

    return ExamType.create({
      ...data,
      createdBy: userId
    });
  }

  static async getAll(query = {}) {
    const { page, limit, skip } = parsePaginationAndSort(query, 'createdAt');
    const filter = {};
    if (query.status) {
      filter.status = query.status;
    } else {
      filter.status = { $ne: 'archived' };
    }
    if (query.search) {
      filter.$or = [
        { name: { $regex: query.search.trim(), $options: 'i' } },
        { code: { $regex: query.search.trim(), $options: 'i' } }
      ];
    }

    const [examTypes, total] = await Promise.all([
      ExamType.find(filter).sort({ createdAt: 1 }).skip(skip).limit(limit),
      ExamType.countDocuments(filter)
    ]);

    return {
      examTypes,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const examType = await ExamType.findById(id);
    if (!examType) {
      throw ApiError.notFound(`Exam type with ID ${id} not found`);
    }
    return examType;
  }

  static async update(id, data) {
    const examType = await ExamType.findById(id);
    if (!examType) {
      throw ApiError.notFound(`Exam type with ID ${id} not found`);
    }

    if (data.name) {
      const dup = await ExamType.findOne({
        _id: { $ne: id },
        name: new RegExp(`^${data.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      });
      if (dup) {
        throw ApiError.conflict(`An exam type named '${data.name}' already exists.`);
      }
    }

    Object.assign(examType, data);
    await examType.save();
    return examType;
  }

  static async archive(id) {
    const examType = await ExamType.findById(id);
    if (!examType) {
      throw ApiError.notFound(`Exam type with ID ${id} not found`);
    }
    examType.status = 'archived';
    await examType.save();
    return examType;
  }

  static async remove(id) {
    const examType = await ExamType.findById(id);
    if (!examType) {
      throw ApiError.notFound(`Exam type with ID ${id} not found`);
    }

    const examsCount = await Exam.countDocuments({ examType: id });
    if (examsCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete exam type '${examType.name}' because it is referenced by ${examsCount} exam(s). Archive it instead.`
      );
    }

    await ExamType.findByIdAndDelete(id);
    return { id, message: 'Exam type deleted successfully' };
  }
}

export default ExamTypeService;
