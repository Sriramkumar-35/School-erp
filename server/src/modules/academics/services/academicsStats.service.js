import AcademicYear from '../models/AcademicYear.js';
import Class from '../models/Class.js';
import Section from '../models/Section.js';
import Subject from '../models/Subject.js';
import ClassSubject from '../models/ClassSubject.js';
import Timetable from '../models/Timetable.js';
import Student from '../../student/models/Student.js';

export class AcademicsStatsService {
  static async getDashboardStats(query = {}) {
    const currentYear =
      (query.academicYear ? await AcademicYear.findById(query.academicYear) : null) ||
      (await AcademicYear.findOne({ isCurrent: true })) ||
      (await AcademicYear.findOne().sort({ startDate: -1 }));

    const yearFilter = currentYear ? { academicYear: currentYear._id } : {};

    const [
      totalYears,
      totalClasses,
      activeClasses,
      totalSections,
      totalSubjects,
      totalAllocations,
      totalTimetableSlots,
      sections
    ] = await Promise.all([
      AcademicYear.countDocuments({ status: { $ne: 'archived' } }),
      Class.countDocuments(),
      Class.countDocuments({ status: 'active' }),
      Section.countDocuments(yearFilter),
      Subject.countDocuments({ status: 'active' }),
      ClassSubject.countDocuments(yearFilter),
      Timetable.countDocuments(yearFilter),
      Section.find(yearFilter)
        .populate('class', 'name level')
        .populate('academicYear', 'name')
        .populate('classTeacher', 'firstName lastName teacherId')
        .lean()
    ]);

    const sectionIds = sections.map((s) => s._id);

    const [studentCountsByRef, allocationCounts] = await Promise.all([
      Student.aggregate([
        { $match: { isArchived: false, sectionRef: { $in: sectionIds } } },
        { $group: { _id: '$sectionRef', count: { $sum: 1 } } }
      ]),
      ClassSubject.aggregate([
        { $match: { section: { $in: sectionIds } } },
        { $group: { _id: '$section', count: { $sum: 1 } } }
      ])
    ]);

    const refCountMap = new Map(studentCountsByRef.map((c) => [String(c._id), c.count]));
    const allocMap = new Map(allocationCounts.map((c) => [String(c._id), c.count]));

    const sectionStudentCounts = sections
      .map((sec) => {
        const refCount = refCountMap.get(String(sec._id)) || 0;
        return {
          _id: sec._id,
          sectionName: sec.name,
          className: sec.class?.name || '',
          classLevel: sec.class?.level ?? 999,
          academicYearName: sec.academicYear?.name || '',
          capacity: sec.capacity,
          enrolledStudents: refCount,
          allocatedSubjects: allocMap.get(String(sec._id)) || 0,
          classTeacher: sec.classTeacher
            ? `${sec.classTeacher.firstName} ${sec.classTeacher.lastName}`
            : null,
          status: sec.status
        };
      })
      .sort((a, b) => a.classLevel - b.classLevel || a.sectionName.localeCompare(b.sectionName));

    return {
      currentAcademicYear: currentYear,
      totals: {
        academicYears: totalYears,
        classes: totalClasses,
        activeClasses,
        sections: totalSections,
        subjects: totalSubjects,
        allocations: totalAllocations,
        timetableSlots: totalTimetableSlots
      },
      sectionStudentCounts
    };
  }
}

export default AcademicsStatsService;
