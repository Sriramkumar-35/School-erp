import Timetable from '../models/Timetable.js';
import Section from '../models/Section.js';
import Subject from '../models/Subject.js';
import AcademicYear from '../models/AcademicYear.js';
import Teacher from '../../teachers/models/Teacher.js';
import ApiError from '../../../utils/apiError.js';

export class TimetableService {
  static async checkConflictsAndValidate(payload, excludeId = null) {
    const [section, subject, teacher, year] = await Promise.all([
      Section.findById(payload.section).populate('class', 'name'),
      Subject.findById(payload.subject),
      Teacher.findById(payload.teacher),
      AcademicYear.findById(payload.academicYear)
    ]);

    if (!section) throw ApiError.notFound('Referenced section not found');
    if (!subject) throw ApiError.notFound('Referenced subject not found');
    if (!teacher || teacher.isArchived) throw ApiError.notFound('Referenced teacher not found or is archived');
    if (!year) throw ApiError.notFound('Referenced academic year not found');

    if (String(section.academicYear) !== String(year._id)) {
      throw ApiError.badRequest(
        `Section '${section.name}' does not belong to academic year '${year.name}'.`
      );
    }

    if (payload.class && String(payload.class) !== String(section.class?._id || section.class)) {
      throw ApiError.badRequest(
        `Section '${section.name}' does not belong to the specified class.`
      );
    }

    const baseExclude = excludeId ? { _id: { $ne: excludeId } } : {};

    // 1. Section slot clash (same period)
    const sectionPeriodClash = await Timetable.findOne({
      ...baseExclude,
      academicYear: payload.academicYear,
      section: payload.section,
      day: payload.day,
      periodNumber: payload.periodNumber
    }).populate('subject', 'name code');

    if (sectionPeriodClash) {
      throw ApiError.conflict(
        `Section conflict: ${section.class?.name || ''} - ${section.name} already has '${
          sectionPeriodClash.subject?.name || 'a subject'
        }' scheduled on ${payload.day} Period ${payload.periodNumber}.`
      );
    }

    // 2. Teacher double-booking (same period)
    const teacherPeriodClash = await Timetable.findOne({
      ...baseExclude,
      academicYear: payload.academicYear,
      teacher: payload.teacher,
      day: payload.day,
      periodNumber: payload.periodNumber
    })
      .populate('class', 'name')
      .populate('section', 'name');

    if (teacherPeriodClash) {
      throw ApiError.conflict(
        `Teacher conflict: ${teacher.firstName} ${teacher.lastName} is already scheduled in ${
          teacherPeriodClash.class?.name || ''
        } - ${teacherPeriodClash.section?.name || ''} on ${payload.day} Period ${
          payload.periodNumber
        }.`
      );
    }

    // 3. Time-window overlap check (even if period numbers differ)
    const timeOverlap = await Timetable.findOne({
      ...baseExclude,
      academicYear: payload.academicYear,
      day: payload.day,
      $or: [{ section: payload.section }, { teacher: payload.teacher }],
      startTime: { $lt: payload.endTime },
      endTime: { $gt: payload.startTime }
    })
      .populate('class', 'name')
      .populate('section', 'name');

    if (timeOverlap) {
      const isTeacherOverlap = String(timeOverlap.teacher) === String(payload.teacher);
      if (isTeacherOverlap) {
        throw ApiError.conflict(
          `Time conflict: ${teacher.firstName} ${teacher.lastName} already has a class (${timeOverlap.startTime}–${timeOverlap.endTime}) in ${timeOverlap.class?.name || ''} - ${timeOverlap.section?.name || ''} on ${payload.day}.`
        );
      }
      throw ApiError.conflict(
        `Time conflict: ${section.class?.name || ''} - ${section.name} already has a period (${timeOverlap.startTime}–${timeOverlap.endTime}) on ${payload.day}.`
      );
    }

    return {
      resolvedClassId: section.class?._id || section.class
    };
  }

  static async create(data, userId) {
    const { resolvedClassId } = await TimetableService.checkConflictsAndValidate(data);

    const slot = new Timetable({
      ...data,
      class: resolvedClassId,
      createdBy: userId
    });
    await slot.save();

    return Timetable.findById(slot._id)
      .populate('class', 'name level')
      .populate('section', 'name')
      .populate('academicYear', 'name isCurrent')
      .populate('subject', 'name code type')
      .populate('teacher', 'teacherId employeeId firstName lastName fullName department');
  }

  static async getAll(query) {
    const filter = {};
    if (query.academicYear) filter.academicYear = query.academicYear;
    if (query.class) filter.class = query.class;
    if (query.section) filter.section = query.section;
    if (query.teacher) filter.teacher = query.teacher;
    if (query.day) filter.day = query.day;
    if (query.status) filter.status = query.status;

    const dayOrder = { Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };

    const entries = await Timetable.find(filter)
      .sort({ periodNumber: 1, startTime: 1 })
      .populate('class', 'name level')
      .populate('section', 'name')
      .populate('academicYear', 'name isCurrent')
      .populate('subject', 'name code type')
      .populate('teacher', 'teacherId employeeId firstName lastName fullName department')
      .lean();

    entries.sort((a, b) => {
      const dayDiff = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
      return dayDiff !== 0 ? dayDiff : a.periodNumber - b.periodNumber;
    });

    return { entries };
  }

  static async update(id, data) {
    const existing = await Timetable.findById(id);
    if (!existing) {
      throw ApiError.notFound(`Timetable entry with ID ${id} not found`);
    }

    const merged = {
      section: data.section || existing.section,
      class: data.class || existing.class,
      academicYear: data.academicYear || existing.academicYear,
      day: data.day || existing.day,
      periodNumber: data.periodNumber ?? existing.periodNumber,
      startTime: data.startTime || existing.startTime,
      endTime: data.endTime || existing.endTime,
      subject: data.subject || existing.subject,
      teacher: data.teacher || existing.teacher
    };

    if (merged.endTime <= merged.startTime) {
      throw ApiError.badRequest('End time must be after start time.');
    }

    const { resolvedClassId } = await TimetableService.checkConflictsAndValidate(merged, id);

    Object.assign(existing, data, { class: resolvedClassId });
    await existing.save();

    return Timetable.findById(existing._id)
      .populate('class', 'name level')
      .populate('section', 'name')
      .populate('academicYear', 'name isCurrent')
      .populate('subject', 'name code type')
      .populate('teacher', 'teacherId employeeId firstName lastName fullName department');
  }

  static async remove(id) {
    const entry = await Timetable.findById(id);
    if (!entry) {
      throw ApiError.notFound(`Timetable entry with ID ${id} not found`);
    }
    await Timetable.findByIdAndDelete(id);
    return { id };
  }
}

export default TimetableService;
