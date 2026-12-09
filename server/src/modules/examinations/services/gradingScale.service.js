import GradingScale from '../models/GradingScale.js';
import Exam from '../models/Exam.js';
import Result from '../models/Result.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class GradingScaleService {
  static async create(data, userId) {
    const existing = await GradingScale.findOne({
      name: new RegExp(`^${data.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
    });
    if (existing) {
      throw ApiError.conflict(`A grading scale named '${data.name}' already exists.`);
    }

    if (data.isDefault) {
      if (data.status === 'inactive' || data.status === 'archived') {
        throw ApiError.badRequest('A default grading scale must have active status.');
      }
      await GradingScale.updateMany({ isDefault: true }, { $set: { isDefault: false } });
    }

    const scale = await GradingScale.create({
      ...data,
      createdBy: userId
    });
    return scale;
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
      filter.name = { $regex: query.search.trim(), $options: 'i' };
    }

    const [gradingScales, total] = await Promise.all([
      GradingScale.find(filter)
        .sort({ isDefault: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      GradingScale.countDocuments(filter)
    ]);

    return {
      gradingScales,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const scale = await GradingScale.findById(id);
    if (!scale) {
      throw ApiError.notFound(`Grading scale with ID ${id} not found`);
    }
    return scale;
  }

  static async update(id, data) {
    const scale = await GradingScale.findById(id);
    if (!scale) {
      throw ApiError.notFound(`Grading scale with ID ${id} not found`);
    }

    if (data.name) {
      const dup = await GradingScale.findOne({
        _id: { $ne: id },
        name: new RegExp(`^${data.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      });
      if (dup) {
        throw ApiError.conflict(`A grading scale named '${data.name}' already exists.`);
      }
    }

    const nextStatus = data.status ?? scale.status;
    const nextIsDefault = data.isDefault ?? scale.isDefault;
    if (nextIsDefault && nextStatus !== 'active') {
      throw ApiError.badRequest('Cannot set an inactive or archived grading scale as default.');
    }

    if (data.isDefault === true) {
      await GradingScale.updateMany(
        { _id: { $ne: id }, isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    Object.assign(scale, data);
    await scale.save();
    return scale;
  }

  static async setDefault(id) {
    const scale = await GradingScale.findById(id);
    if (!scale) {
      throw ApiError.notFound(`Grading scale with ID ${id} not found`);
    }
    if (scale.status === 'archived') {
      throw ApiError.badRequest('Cannot set an archived grading scale as default.');
    }

    await GradingScale.updateMany({ _id: { $ne: id }, isDefault: true }, { $set: { isDefault: false } });
    scale.isDefault = true;
    scale.status = 'active';
    await scale.save();
    return scale;
  }

  static async archive(id) {
    const scale = await GradingScale.findById(id);
    if (!scale) {
      throw ApiError.notFound(`Grading scale with ID ${id} not found`);
    }
    if (scale.isDefault) {
      throw ApiError.badRequest('Cannot archive the default grading scale. Set another default scale first.');
    }
    scale.status = 'archived';
    await scale.save();
    return scale;
  }

  static async remove(id) {
    const scale = await GradingScale.findById(id);
    if (!scale) {
      throw ApiError.notFound(`Grading scale with ID ${id} not found`);
    }

    const [examsCount, resultsCount] = await Promise.all([
      Exam.countDocuments({ gradingScale: id }),
      Result.countDocuments({ gradingScale: id })
    ]);

    if (examsCount > 0 || resultsCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete grading scale '${scale.name}' because it is used by ${examsCount} exam(s) and ${resultsCount} result(s). Archive it instead.`
      );
    }

    if (scale.isDefault) {
      throw ApiError.badRequest('Cannot delete the default grading scale. Set another default scale first.');
    }

    await GradingScale.findByIdAndDelete(id);
    return { id, message: 'Grading scale deleted successfully' };
  }
}

export default GradingScaleService;
