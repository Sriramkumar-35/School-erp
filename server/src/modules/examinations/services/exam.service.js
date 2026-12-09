import Exam from '../models/Exam.js';
import ExamType from '../models/ExamType.js';
import GradingScale from '../models/GradingScale.js';
import ExamSubject from '../models/ExamSubject.js';
import Mark from '../models/Mark.js';
import Result from '../models/Result.js';
import AcademicYear from '../../academics/models/AcademicYear.js';
import Class from '../../academics/models/Class.js';
import Student from '../../student/models/Student.js';
import ApiError from '../../../utils/apiError.js';
import { toISTDate } from '../../../utils/dateIST.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

export class ExamService {
  static async resolveGradingScale(scaleId) {
    if (scaleId) {
      const scale = await GradingScale.findById(scaleId);
      if (!scale || scale.status === 'archived') {
        throw ApiError.notFound('Referenced active grading scale not found');
      }
      return scale;
    }

    const defaultScale =
      (await GradingScale.findOne({ isDefault: true, status: 'active' })) ||
      (await GradingScale.findOne({ status: 'active' }).sort({ createdAt: 1 }));
    if (!defaultScale) {
      throw ApiError.badRequest(
        'No grading scale specified and no active default grading scale exists. Please create a grading scale first.'
      );
    }
    return defaultScale;
  }

  static populateExamQuery(query) {
    return query
      .populate('examType', 'name code weightage')
      .populate('academicYear', 'name isCurrent status')
      .populate('class', 'name level')
      .populate('gradingScale', 'name isDefault bands')
      .populate('publishedBy', 'name email')
      .populate('auditTrail.performedBy', 'name email');
  }

  static async create(data, userId) {
    const [examType, year, cls, scale] = await Promise.all([
      ExamType.findById(data.examType),
      AcademicYear.findById(data.academicYear),
      Class.findById(data.class),
      ExamService.resolveGradingScale(data.gradingScale)
    ]);

    if (!examType || examType.status === 'archived') {
      throw ApiError.notFound('Referenced exam type not found or archived');
    }
    if (!year) throw ApiError.notFound('Referenced academic year not found');
    if (!cls) throw ApiError.notFound('Referenced class not found');

    const startDate = toISTDate(data.startDate);
    const endDate = toISTDate(data.endDate);
    if (endDate < startDate) {
      throw ApiError.badRequest('endDate must be on or after startDate.');
    }

    const duplicate = await Exam.findOne({
      name: new RegExp(`^${data.name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      academicYear: year._id,
      class: cls._id
    });
    if (duplicate) {
      throw ApiError.conflict(
        `Exam '${data.name}' already exists for class '${cls.name}' in academic year '${year.name}'.`
      );
    }

    const exam = await Exam.create({
      ...data,
      gradingScale: scale._id,
      startDate,
      endDate,
      createdBy: userId
    });

    return ExamService.getById(exam._id);
  }

  static async getAll(query = {}) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query, 'startDate');
    const filter = {};

    if (query.academicYear) filter.academicYear = query.academicYear;
    if (query.class) filter.class = query.class;
    if (query.examType) filter.examType = query.examType;
    if (query.published !== undefined) filter.published = query.published;
    if (query.status) {
      filter.status = query.status;
    } else {
      filter.status = { $ne: 'archived' };
    }
    if (query.search) {
      filter.name = { $regex: query.search.trim(), $options: 'i' };
    }

    const [exams, total] = await Promise.all([
      ExamService.populateExamQuery(
        Exam.find(filter).sort(sortOptions).skip(skip).limit(limit)
      ).lean(),
      Exam.countDocuments(filter)
    ]);

    // Attach subject schedule count & results count cleanly in one batch
    const examIds = exams.map((e) => e._id);
    const [subjectCounts, resultCounts] = await Promise.all([
      ExamSubject.aggregate([
        { $match: { exam: { $in: examIds }, status: { $ne: 'cancelled' } } },
        { $group: { _id: '$exam', count: { $sum: 1 } } }
      ]),
      Result.aggregate([
        { $match: { exam: { $in: examIds } } },
        { $group: { _id: '$exam', count: { $sum: 1 } } }
      ])
    ]);

    const subjMap = new Map(subjectCounts.map((r) => [String(r._id), r.count]));
    const resMap = new Map(resultCounts.map((r) => [String(r._id), r.count]));

    const enriched = exams.map((e) => ({
      ...e,
      subjectCount: subjMap.get(String(e._id)) || 0,
      resultCount: resMap.get(String(e._id)) || 0
    }));

    return {
      exams: enriched,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async getById(id) {
    const exam = await ExamService.populateExamQuery(Exam.findById(id));
    if (!exam) {
      throw ApiError.notFound(`Exam with ID ${id} not found`);
    }
    return exam;
  }

  static async update(id, data, userId) {
    const exam = await Exam.findById(id);
    if (!exam) {
      throw ApiError.notFound(`Exam with ID ${id} not found`);
    }
    if (exam.published) {
      throw ApiError.badRequest(
        'Cannot edit a published exam. Unpublish the exam first to make changes.'
      );
    }

    // Prevent switching class or academicYear if schedule/marks already exist
    const changingScope =
      (data.class && String(data.class) !== String(exam.class)) ||
      (data.academicYear && String(data.academicYear) !== String(exam.academicYear));
    if (changingScope) {
      const [subjectsCount, marksCount] = await Promise.all([
        ExamSubject.countDocuments({ exam: id }),
        Mark.countDocuments({ exam: id })
      ]);
      if (subjectsCount > 0 || marksCount > 0) {
        throw ApiError.badRequest(
          'Cannot change exam class or academic year after subjects or marks have been added.'
        );
      }
    }

    const startDate = data.startDate ? toISTDate(data.startDate) : exam.startDate;
    const endDate = data.endDate ? toISTDate(data.endDate) : exam.endDate;
    if (endDate < startDate) {
      throw ApiError.badRequest('endDate must be on or after startDate.');
    }

    if (data.gradingScale) {
      await ExamService.resolveGradingScale(data.gradingScale);
    }
    if (data.examType) {
      const et = await ExamType.findById(data.examType);
      if (!et || et.status === 'archived') {
        throw ApiError.notFound('Referenced exam type not found or archived');
      }
    }

    const nextName = data.name ? data.name.trim() : exam.name;
    const nextYear = data.academicYear || exam.academicYear;
    const nextClass = data.class || exam.class;
    const dup = await Exam.findOne({
      _id: { $ne: id },
      name: new RegExp(`^${nextName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      academicYear: nextYear,
      class: nextClass
    });
    if (dup) {
      throw ApiError.conflict(`Another exam named '${nextName}' already exists for this class and academic year.`);
    }

    if (data.status && data.status === 'published') {
      throw ApiError.badRequest('Use the publish results endpoint to publish an exam.');
    }

    const prevStatus = exam.status;
    Object.assign(exam, {
      ...data,
      startDate,
      endDate
    });

    if (data.status && data.status !== prevStatus) {
      exam.auditTrail.push({
        action: 'status_change',
        previousState: prevStatus,
        newState: data.status,
        reason: 'Exam details updated',
        performedBy: userId
      });
    }

    await exam.save();
    return ExamService.getById(exam._id);
  }

  static async lockMarks(id, userId, reason = '') {
    const exam = await Exam.findById(id);
    if (!exam) throw ApiError.notFound(`Exam with ID ${id} not found`);
    if (exam.status === 'archived') {
      throw ApiError.badRequest('Cannot lock marks for an archived exam.');
    }
    if (exam.isMarksLocked) {
      return ExamService.getById(exam._id);
    }

    exam.isMarksLocked = true;
    exam.auditTrail.push({
      action: 'lock',
      reason: reason || 'Marks locked by admin',
      previousState: 'unlocked',
      newState: 'locked',
      performedBy: userId
    });
    await exam.save();
    return ExamService.getById(exam._id);
  }

  static async unlockMarks(id, userId, reason) {
    const exam = await Exam.findById(id);
    if (!exam) throw ApiError.notFound(`Exam with ID ${id} not found`);
    if (exam.published) {
      throw ApiError.badRequest(
        'Cannot unlock marks while results are published. Unpublish results first.'
      );
    }
    if (!exam.isMarksLocked) {
      throw ApiError.badRequest('Marks for this exam are already unlocked.');
    }

    exam.isMarksLocked = false;
    exam.auditTrail.push({
      action: 'unlock',
      reason,
      previousState: 'locked',
      newState: 'unlocked',
      performedBy: userId
    });
    await exam.save();
    return ExamService.getById(exam._id);
  }

  static async archive(id, userId, reason = '') {
    const exam = await Exam.findById(id);
    if (!exam) throw ApiError.notFound(`Exam with ID ${id} not found`);
    if (exam.published) {
      throw ApiError.badRequest('Unpublish results before archiving this exam.');
    }

    const prevStatus = exam.status;
    exam.status = 'archived';
    exam.auditTrail.push({
      action: 'archive',
      reason: reason || 'Archived by admin',
      previousState: prevStatus,
      newState: 'archived',
      performedBy: userId
    });
    await exam.save();
    return ExamService.getById(exam._id);
  }

  static async remove(id) {
    const exam = await Exam.findById(id);
    if (!exam) throw ApiError.notFound(`Exam with ID ${id} not found`);

    if (exam.published || exam.isMarksLocked) {
      throw ApiError.badRequest(
        `Cannot delete exam '${exam.name}' because it is locked or published. Archive it instead.`
      );
    }

    const [subjectsCount, marksCount, resultsCount] = await Promise.all([
      ExamSubject.countDocuments({ exam: id }),
      Mark.countDocuments({ exam: id }),
      Result.countDocuments({ exam: id })
    ]);

    if (marksCount > 0 || resultsCount > 0 || subjectsCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete exam '${exam.name}' because it has ${subjectsCount} scheduled subject(s), ${marksCount} mark(s), and ${resultsCount} result(s). Archive it instead.`
      );
    }

    await Exam.findByIdAndDelete(id);
    return { id, message: 'Exam deleted successfully' };
  }

  /**
   * Dashboard KPIs for Phase 5 Examinations overview.
   */
  static async getDashboardStats() {
    const currentYear =
      (await AcademicYear.findOne({ isCurrent: true }).lean()) ||
      (await AcademicYear.findOne({ status: 'active' }).sort({ startDate: -1 }).lean());

    const activeFilter = {
      status: { $ne: 'archived' },
      ...(currentYear ? { academicYear: currentYear._id } : {})
    };

    const [upcomingExams, ongoingExams, publishedExamsCount, totalPublishedResults, nonPublishedExams, latestPublishedExam] =
      await Promise.all([
        Exam.countDocuments({ ...activeFilter, status: { $in: ['draft', 'scheduled'] } }),
        Exam.countDocuments({ ...activeFilter, status: 'ongoing' }),
        Exam.countDocuments({ ...activeFilter, published: true }),
        Result.countDocuments(currentYear ? { academicYear: currentYear._id } : {}),
        Exam.find({ ...activeFilter, published: false })
          .populate('class', 'name')
          .populate('examType', 'name')
          .lean(),
        Exam.findOne({ ...activeFilter, published: true })
          .sort({ publishedAt: -1, updatedAt: -1 })
          .populate('class', 'name')
          .populate('academicYear', 'name')
          .populate('examType', 'name')
          .lean()
      ]);

    // Compute how many unpublished exams still have pending marks
    let examsWithMarksPending = 0;
    for (const exam of nonPublishedExams) {
      const [subjects, activeStudentsCount, existingMarksCount] = await Promise.all([
        ExamSubject.find({ exam: exam._id, status: { $ne: 'cancelled' } }).lean(),
        Student.countDocuments({
          classRef: exam.class?._id || exam.class,
          academicYearRef: exam.academicYear,
          isArchived: false,
          status: 'active'
        }),
        Mark.countDocuments({ exam: exam._id })
      ]);

      if (subjects.length === 0) {
        examsWithMarksPending++;
        continue;
      }

      // If any subject targets subset of sections, compute exact expected count
      let expectedMarks = 0;
      const wholeClassCount = subjects.filter((s) => !s.sections || s.sections.length === 0).length;
      expectedMarks += wholeClassCount * activeStudentsCount;

      const scopedSubjects = subjects.filter((s) => s.sections && s.sections.length > 0);
      for (const es of scopedSubjects) {
        expectedMarks += await Student.countDocuments({
          classRef: exam.class?._id || exam.class,
          academicYearRef: exam.academicYear,
          sectionRef: { $in: es.sections },
          isArchived: false,
          status: 'active'
        });
      }

      if (expectedMarks === 0 || existingMarksCount < expectedMarks) {
        examsWithMarksPending++;
      }
    }

    let latestPublishedSummary = null;
    if (latestPublishedExam) {
      const results = await Result.find({ exam: latestPublishedExam._id }).select('isPassed percentage').lean();
      const passedCount = results.filter((r) => r.isPassed).length;
      const passPercentage =
        results.length > 0 ? Number(((passedCount / results.length) * 100).toFixed(2)) : 0;

      latestPublishedSummary = {
        examId: latestPublishedExam._id,
        name: latestPublishedExam.name,
        examTypeName: latestPublishedExam.examType?.name || '',
        className: latestPublishedExam.class?.name || '',
        academicYearName: latestPublishedExam.academicYear?.name || '',
        publishedAt: latestPublishedExam.publishedAt,
        totalStudents: results.length,
        passedStudents: passedCount,
        overallPassPercentage: passPercentage
      };
    }

    return {
      currentAcademicYear: currentYear ? { _id: currentYear._id, name: currentYear.name } : null,
      upcomingExams,
      ongoingExams,
      examsWithMarksPending,
      publishedResultsCount: publishedExamsCount,
      publishedStudentResultsCount: totalPublishedResults,
      latestPublishedExam: latestPublishedSummary
    };
  }
}

export default ExamService;
