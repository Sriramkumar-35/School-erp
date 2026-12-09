import Section from '../models/Section.js';
import Class from '../models/Class.js';
import AcademicYear from '../models/AcademicYear.js';
import ClassSubject from '../models/ClassSubject.js';
import Timetable from '../models/Timetable.js';
import Student from '../../student/models/Student.js';
import Teacher from '../../teachers/models/Teacher.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class SectionService {
  static async create(data, userId) {
    const [cls, year] = await Promise.all([
      Class.findById(data.class),
      AcademicYear.findById(data.academicYear)
    ]);

    if (!cls) throw ApiError.notFound('Referenced class not found');
    if (!year) throw ApiError.notFound('Referenced academic year not found');

    const normalizedName = data.name.trim().toUpperCase();
    const existing = await Section.findOne({
      class: data.class,
      academicYear: data.academicYear,
      name: normalizedName
    });
    if (existing) {
      throw ApiError.conflict(
        `Section '${normalizedName}' already exists for ${cls.name} (${year.name}).`
      );
    }

    if (data.classTeacher) {
      const teacher = await Teacher.findById(data.classTeacher);
      if (!teacher || teacher.isArchived) {
        throw ApiError.notFound('Selected class teacher not found or is archived');
      }
    }

    const section = new Section({
      ...data,
      name: normalizedName,
      createdBy: userId
    });
    await section.save();

    if (data.classTeacher) {
      await Teacher.findByIdAndUpdate(data.classTeacher, {
        classTeacherSectionRef: section._id
      });
    }

    return Section.findById(section._id)
      .populate('class', 'name level status')
      .populate('academicYear', 'name isCurrent status')
      .populate('classTeacher', 'teacherId employeeId firstName lastName fullName department');
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query, 'name');
    const filter = {};

    if (query.class) filter.class = query.class;
    if (query.academicYear) filter.academicYear = query.academicYear;
    if (query.status) filter.status = query.status;
    if (query.search?.trim()) {
      filter.name = new RegExp(query.search.trim(), 'i');
    }

    const [sections, total] = await Promise.all([
      Section.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('class', 'name level status')
        .populate('academicYear', 'name isCurrent status')
        .populate('classTeacher', 'teacherId employeeId firstName lastName fullName department')
        .lean(),
      Section.countDocuments(filter)
    ]);

    // Attach student count per section
    const sectionIds = sections.map((s) => s._id);
    const counts = await Student.aggregate([
      { $match: { isArchived: false, sectionRef: { $in: sectionIds } } },
      { $group: { _id: '$sectionRef', count: { $sum: 1 } } }
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = sections.map((sec) => ({
      ...sec,
      enrolledStudents: countMap.get(String(sec._id)) || 0
    }));

    return {
      sections: enriched,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const section = await Section.findById(id)
      .populate('class', 'name level status')
      .populate('academicYear', 'name isCurrent status')
      .populate('classTeacher', 'teacherId employeeId firstName lastName fullName department')
      .lean();

    if (!section) {
      throw ApiError.notFound(`Section with ID ${id} not found`);
    }

    const enrolledStudents = await Student.countDocuments({
      isArchived: false,
      sectionRef: id
    });

    return { ...section, enrolledStudents };
  }

  static async update(id, data) {
    const section = await Section.findById(id);
    if (!section) {
      throw ApiError.notFound(`Section with ID ${id} not found`);
    }

    const targetClassId = data.class || section.class;
    const targetYearId = data.academicYear || section.academicYear;
    const targetName = data.name ? data.name.trim().toUpperCase() : section.name;

    const [cls, year] = await Promise.all([
      Class.findById(targetClassId),
      AcademicYear.findById(targetYearId)
    ]);
    if (!cls) throw ApiError.notFound('Referenced class not found');
    if (!year) throw ApiError.notFound('Referenced academic year not found');

    const dup = await Section.findOne({
      _id: { $ne: id },
      class: targetClassId,
      academicYear: targetYearId,
      name: targetName
    });
    if (dup) {
      throw ApiError.conflict(
        `Section '${targetName}' already exists for ${cls.name} (${year.name}).`
      );
    }

    const previousTeacherId = section.classTeacher ? String(section.classTeacher) : null;
    if (data.classTeacher) {
      const teacher = await Teacher.findById(data.classTeacher);
      if (!teacher || teacher.isArchived) {
        throw ApiError.notFound('Selected class teacher not found or is archived');
      }
    }

    Object.assign(section, { ...data, name: targetName });
    await section.save();

    if ('classTeacher' in data) {
      const nextTeacherId = data.classTeacher ? String(data.classTeacher) : null;
      if (previousTeacherId && previousTeacherId !== nextTeacherId) {
        await Teacher.findByIdAndUpdate(previousTeacherId, {
          classTeacherSectionRef: null
        });
      }
      if (nextTeacherId) {
        await Teacher.findByIdAndUpdate(nextTeacherId, {
          classTeacherSectionRef: section._id
        });
      }
    }

    return SectionService.getById(id);
  }

  static async assignClassTeacher(id, teacherId) {
    return SectionService.update(id, { classTeacher: teacherId || null });
  }

  static async updateStatus(id, status) {
    const section = await Section.findById(id);
    if (!section) {
      throw ApiError.notFound(`Section with ID ${id} not found`);
    }
    section.status = status;
    await section.save();
    return SectionService.getById(id);
  }

  static async remove(id) {
    const section = await Section.findById(id).populate('class', 'name');
    if (!section) {
      throw ApiError.notFound(`Section with ID ${id} not found`);
    }

    const [studentsCount, teachersCount, allocationsCount, timetableCount] = await Promise.all([
      Student.countDocuments({ sectionRef: id }),
      Teacher.countDocuments({
        $or: [{ classTeacherSectionRef: id }, { assignedSectionRefs: id }]
      }),
      ClassSubject.countDocuments({ section: id }),
      Timetable.countDocuments({ section: id })
    ]);

    if (studentsCount > 0 || teachersCount > 0 || allocationsCount > 0 || timetableCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete section '${section.class?.name || ''} - ${section.name}' because it is used by ${studentsCount} student(s), ${teachersCount} teacher(s), ${allocationsCount} allocation(s), and ${timetableCount} timetable slot(s). Deactivate it instead.`
      );
    }

    await Section.findByIdAndDelete(id);
    return { id, name: section.name };
  }
}

export default SectionService;
