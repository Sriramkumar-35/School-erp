import ClassSubject from '../models/ClassSubject.js';
import Class from '../models/Class.js';
import Section from '../models/Section.js';
import Subject from '../models/Subject.js';
import AcademicYear from '../models/AcademicYear.js';
import Teacher from '../../teachers/models/Teacher.js';
import ApiError from '../../../utils/apiError.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class AllocationService {
  static async validateRefs({ class: classId, section: sectionId, subject: subjectId, teacher: teacherId, academicYear: yearId }) {
    const [cls, section, subject, teacher, year] = await Promise.all([
      Class.findById(classId),
      Section.findById(sectionId),
      Subject.findById(subjectId),
      Teacher.findById(teacherId),
      AcademicYear.findById(yearId)
    ]);

    if (!cls) throw ApiError.notFound('Referenced class not found');
    if (!section) throw ApiError.notFound('Referenced section not found');
    if (!subject) throw ApiError.notFound('Referenced subject not found');
    if (!teacher || teacher.isArchived) throw ApiError.notFound('Referenced teacher not found or is archived');
    if (!year) throw ApiError.notFound('Referenced academic year not found');

    if (String(section.class) !== String(cls._id)) {
      throw ApiError.badRequest(`Section '${section.name}' does not belong to class '${cls.name}'.`);
    }
    if (String(section.academicYear) !== String(year._id)) {
      throw ApiError.badRequest(`Section '${section.name}' does not belong to academic year '${year.name}'.`);
    }

    return { cls, section, subject, teacher, year };
  }

  static async create(data, userId) {
    const { section, subject, year } = await AllocationService.validateRefs(data);

    const duplicate = await ClassSubject.findOne({
      section: data.section,
      subject: data.subject,
      academicYear: data.academicYear
    });

    if (duplicate) {
      throw ApiError.conflict(
        `Subject '${subject.name}' is already allocated to section '${section.name}' for academic year '${year.name}'.`
      );
    }

    const allocation = new ClassSubject({ ...data, createdBy: userId });
    await allocation.save();

    return ClassSubject.findById(allocation._id)
      .populate('class', 'name level')
      .populate('section', 'name capacity')
      .populate('subject', 'name code type')
      .populate('teacher', 'teacherId employeeId firstName lastName fullName department')
      .populate('academicYear', 'name isCurrent');
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query);
    const filter = {};

    if (query.academicYear) filter.academicYear = query.academicYear;
    if (query.class) filter.class = query.class;
    if (query.section) filter.section = query.section;
    if (query.subject) filter.subject = query.subject;
    if (query.teacher) filter.teacher = query.teacher;
    if (query.status) filter.status = query.status;

    const [allocations, total] = await Promise.all([
      ClassSubject.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('class', 'name level')
        .populate('section', 'name capacity')
        .populate('subject', 'name code type')
        .populate('teacher', 'teacherId employeeId firstName lastName fullName department')
        .populate('academicYear', 'name isCurrent'),
      ClassSubject.countDocuments(filter)
    ]);

    return {
      allocations,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async update(id, data) {
    const allocation = await ClassSubject.findById(id);
    if (!allocation) {
      throw ApiError.notFound(`Allocation with ID ${id} not found`);
    }

    const merged = {
      class: data.class || allocation.class,
      section: data.section || allocation.section,
      subject: data.subject || allocation.subject,
      teacher: data.teacher || allocation.teacher,
      academicYear: data.academicYear || allocation.academicYear
    };

    const { section, subject, year } = await AllocationService.validateRefs(merged);

    const duplicate = await ClassSubject.findOne({
      _id: { $ne: id },
      section: merged.section,
      subject: merged.subject,
      academicYear: merged.academicYear
    });

    if (duplicate) {
      throw ApiError.conflict(
        `Subject '${subject.name}' is already allocated to section '${section.name}' for academic year '${year.name}'.`
      );
    }

    Object.assign(allocation, data);
    await allocation.save();

    return ClassSubject.findById(allocation._id)
      .populate('class', 'name level')
      .populate('section', 'name capacity')
      .populate('subject', 'name code type')
      .populate('teacher', 'teacherId employeeId firstName lastName fullName department')
      .populate('academicYear', 'name isCurrent');
  }

  static async remove(id) {
    const allocation = await ClassSubject.findById(id);
    if (!allocation) {
      throw ApiError.notFound(`Allocation with ID ${id} not found`);
    }

    await ClassSubject.findByIdAndDelete(id);
    return { id };
  }
}

export default AllocationService;
