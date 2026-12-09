import Class from '../models/Class.js';
import Section from '../models/Section.js';
import ClassSubject from '../models/ClassSubject.js';
import Timetable from '../models/Timetable.js';
import Student from '../../student/models/Student.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class ClassService {
  static async create(data, userId) {
    const existingByName = await Class.findOne({ name: new RegExp(`^${data.name.trim()}$`, 'i') });
    if (existingByName) {
      throw ApiError.conflict(`A class named '${data.name}' already exists.`);
    }

    const existingByLevel = await Class.findOne({ level: data.level });
    if (existingByLevel) {
      throw ApiError.conflict(`Level ${data.level} is already assigned to class '${existingByLevel.name}'.`);
    }

    const cls = new Class({ ...data, createdBy: userId });
    await cls.save();
    return cls;
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query, 'level');
    const filter = {};

    if (query.status) filter.status = query.status;
    if (query.search?.trim()) {
      filter.name = new RegExp(query.search.trim(), 'i');
    }

    const [classes, total] = await Promise.all([
      Class.find(filter).sort(sortOptions).skip(skip).limit(limit),
      Class.countDocuments(filter)
    ]);

    return {
      classes,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const cls = await Class.findById(id);
    if (!cls) {
      throw ApiError.notFound(`Class with ID ${id} not found`);
    }
    return cls;
  }

  static async update(id, data) {
    const cls = await Class.findById(id);
    if (!cls) {
      throw ApiError.notFound(`Class with ID ${id} not found`);
    }

    if (data.name) {
      const dupName = await Class.findOne({
        _id: { $ne: id },
        name: new RegExp(`^${data.name.trim()}$`, 'i')
      });
      if (dupName) {
        throw ApiError.conflict(`A class named '${data.name}' already exists.`);
      }
    }

    if (data.level !== undefined) {
      const dupLevel = await Class.findOne({ _id: { $ne: id }, level: data.level });
      if (dupLevel) {
        throw ApiError.conflict(`Level ${data.level} is already assigned to class '${dupLevel.name}'.`);
      }
    }

    Object.assign(cls, data);
    await cls.save();
    return cls;
  }

  static async updateStatus(id, status) {
    const cls = await Class.findById(id);
    if (!cls) {
      throw ApiError.notFound(`Class with ID ${id} not found`);
    }
    cls.status = status;
    await cls.save();
    return cls;
  }

  static async remove(id) {
    const cls = await Class.findById(id);
    if (!cls) {
      throw ApiError.notFound(`Class with ID ${id} not found`);
    }

    const [sectionsCount, allocationsCount, timetableCount, studentsCount] = await Promise.all([
      Section.countDocuments({ class: id }),
      ClassSubject.countDocuments({ class: id }),
      Timetable.countDocuments({ class: id }),
      Student.countDocuments({ classRef: id })
    ]);

    if (sectionsCount > 0 || allocationsCount > 0 || timetableCount > 0 || studentsCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete class '${cls.name}' because it is referenced by ${sectionsCount} section(s), ${studentsCount} student(s), ${allocationsCount} allocation(s), and ${timetableCount} timetable slot(s). Deactivate it instead.`
      );
    }

    await Class.findByIdAndDelete(id);
    return { id, name: cls.name };
  }
}

export default ClassService;
