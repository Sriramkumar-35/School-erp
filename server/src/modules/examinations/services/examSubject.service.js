import Exam from '../models/Exam.js';
import ExamSubject from '../models/ExamSubject.js';
import Mark from '../models/Mark.js';
import Subject from '../../academics/models/Subject.js';
import Section from '../../academics/models/Section.js';
import ClassSubject from '../../academics/models/ClassSubject.js';
import Student from '../../student/models/Student.js';
import ApiError from '../../../utils/apiError.js';
import { toISTDate } from '../../../utils/dateIST.js';

export class ExamSubjectService {
  static async validateSectionsForExam(sectionIds = [], exam) {
    if (!Array.isArray(sectionIds) || sectionIds.length === 0) {
      return [];
    }

    const uniqueIds = [...new Set(sectionIds.map(String))];
    const sections = await Section.find({ _id: { $in: uniqueIds } });
    if (sections.length !== uniqueIds.length) {
      throw ApiError.notFound('One or more referenced sections were not found.');
    }

    for (const sec of sections) {
      if (String(sec.class) !== String(exam.class)) {
        throw ApiError.badRequest(`Section '${sec.name}' does not belong to the exam's class.`);
      }
      if (String(sec.academicYear) !== String(exam.academicYear)) {
        throw ApiError.badRequest(`Section '${sec.name}' does not belong to the exam's academic year.`);
      }
    }

    return uniqueIds;
  }

  static async assertExamDateInBounds(examDateInput, exam) {
    const examDate = toISTDate(examDateInput);
    const start = toISTDate(exam.startDate);
    const end = toISTDate(exam.endDate);
    if (examDate < start || examDate > end) {
      throw ApiError.badRequest(
        'Subject examDate must fall within the exam startDate and endDate.'
      );
    }
    return examDate;
  }

  static async listByExam(examId) {
    const exam = await Exam.findById(examId)
      .populate('class', 'name')
      .populate('academicYear', 'name')
      .lean();
    if (!exam) {
      throw ApiError.notFound(`Exam with ID ${examId} not found`);
    }

    const [schedules, allocations, markCounts] = await Promise.all([
      ExamSubject.find({ exam: examId })
        .populate('subject', 'name code type status')
        .populate('sections', 'name capacity')
        .sort({ examDate: 1, startTime: 1 })
        .lean(),
      ClassSubject.find({
        class: exam.class?._id || exam.class,
        academicYear: exam.academicYear?._id || exam.academicYear,
        status: 'active'
      })
        .populate('teacher', 'firstName lastName teacherId')
        .populate('section', 'name')
        .lean(),
      Mark.aggregate([
        { $match: { exam: exam._id } },
        { $group: { _id: '$examSubject', count: { $sum: 1 } } }
      ])
    ]);

    const marksMap = new Map(markCounts.map((m) => [String(m._id), m.count]));

    const enriched = await Promise.all(
      schedules.map(async (es) => {
        const subjectId = String(es.subject?._id || es.subject);
        const matchingAllocations = allocations
          .filter((a) => String(a.subject) === subjectId)
          .filter(
            (a) =>
              !es.sections ||
              es.sections.length === 0 ||
              es.sections.some((sec) => String(sec._id || sec) === String(a.section?._id || a.section))
          );

        const studentFilter = {
          classRef: exam.class?._id || exam.class,
          academicYearRef: exam.academicYear?._id || exam.academicYear,
          isArchived: false,
          status: 'active',
          ...(es.sections && es.sections.length > 0
            ? { sectionRef: { $in: es.sections.map((s) => s._id || s) } }
            : {})
        };
        const expectedStudents = await Student.countDocuments(studentFilter);

        return {
          ...es,
          expectedStudents,
          enteredMarksCount: marksMap.get(String(es._id)) || 0,
          allocations: matchingAllocations.map((a) => ({
            sectionName: a.section?.name || '',
            teacherId: a.teacher?._id || null,
            teacherName: a.teacher ? `${a.teacher.firstName} ${a.teacher.lastName}` : ''
          }))
        };
      })
    );

    return {
      exam,
      subjects: enriched
    };
  }

  static async addSubject(examId, data, userId) {
    const exam = await Exam.findById(examId);
    if (!exam) throw ApiError.notFound(`Exam with ID ${examId} not found`);
    if (exam.published || exam.isMarksLocked || exam.status === 'archived') {
      throw ApiError.badRequest('Cannot modify schedule when exam is locked, published, or archived.');
    }

    const subject = await Subject.findById(data.subject);
    if (!subject || subject.status !== 'active') {
      throw ApiError.notFound('Referenced active subject not found');
    }

    const duplicate = await ExamSubject.findOne({ exam: examId, subject: data.subject });
    if (duplicate) {
      throw ApiError.conflict(`Subject '${subject.name}' is already scheduled in this exam.`);
    }

    const sections = await ExamSubjectService.validateSectionsForExam(data.sections, exam);
    const examDate = await ExamSubjectService.assertExamDateInBounds(data.examDate, exam);

    if (data.passMarks > data.maxMarks) {
      throw ApiError.badRequest('passMarks cannot exceed maxMarks.');
    }
    if (data.endTime <= data.startTime) {
      throw ApiError.badRequest('endTime must be after startTime.');
    }

    const created = await ExamSubject.create({
      exam: examId,
      subject: data.subject,
      sections,
      examDate,
      startTime: data.startTime,
      endTime: data.endTime,
      maxMarks: data.maxMarks,
      passMarks: data.passMarks,
      room: data.room || '',
      status: data.status || 'scheduled',
      createdBy: userId
    });

    return ExamSubject.findById(created._id)
      .populate('subject', 'name code type')
      .populate('sections', 'name');
  }

  static async updateSubject(examId, examSubjectId, data) {
    const [exam, examSubject] = await Promise.all([
      Exam.findById(examId),
      ExamSubject.findOne({ _id: examSubjectId, exam: examId })
    ]);
    if (!exam) throw ApiError.notFound(`Exam with ID ${examId} not found`);
    if (!examSubject) throw ApiError.notFound(`Exam subject schedule with ID ${examSubjectId} not found`);
    if (exam.published || exam.isMarksLocked || exam.status === 'archived') {
      throw ApiError.badRequest('Cannot modify schedule when exam is locked, published, or archived.');
    }

    const nextMaxMarks = data.maxMarks !== undefined ? data.maxMarks : examSubject.maxMarks;
    const nextPassMarks = data.passMarks !== undefined ? data.passMarks : examSubject.passMarks;
    if (nextPassMarks > nextMaxMarks) {
      throw ApiError.badRequest('passMarks cannot exceed maxMarks.');
    }

    if (data.maxMarks !== undefined && data.maxMarks < examSubject.maxMarks) {
      const highestMark = await Mark.findOne({
        examSubject: examSubjectId,
        marksObtained: { $gt: data.maxMarks }
      });
      if (highestMark) {
        throw ApiError.badRequest(
          `Cannot lower maxMarks to ${data.maxMarks} because marks as high as ${highestMark.marksObtained} are already entered.`
        );
      }
    }

    const nextStartTime = data.startTime || examSubject.startTime;
    const nextEndTime = data.endTime || examSubject.endTime;
    if (nextEndTime <= nextStartTime) {
      throw ApiError.badRequest('endTime must be after startTime.');
    }

    if (data.sections !== undefined) {
      examSubject.sections = await ExamSubjectService.validateSectionsForExam(data.sections, exam);
    }
    if (data.examDate !== undefined) {
      examSubject.examDate = await ExamSubjectService.assertExamDateInBounds(data.examDate, exam);
    }

    examSubject.startTime = nextStartTime;
    examSubject.endTime = nextEndTime;
    examSubject.maxMarks = nextMaxMarks;
    examSubject.passMarks = nextPassMarks;
    if (data.room !== undefined) examSubject.room = data.room;
    if (data.status !== undefined) examSubject.status = data.status;

    await examSubject.save();

    return ExamSubject.findById(examSubject._id)
      .populate('subject', 'name code type')
      .populate('sections', 'name');
  }

  static async removeSubject(examId, examSubjectId) {
    const [exam, examSubject] = await Promise.all([
      Exam.findById(examId),
      ExamSubject.findOne({ _id: examSubjectId, exam: examId })
    ]);
    if (!exam) throw ApiError.notFound(`Exam with ID ${examId} not found`);
    if (!examSubject) throw ApiError.notFound(`Exam subject schedule with ID ${examSubjectId} not found`);
    if (exam.published || exam.isMarksLocked) {
      throw ApiError.badRequest('Cannot remove subject from a locked or published exam.');
    }

    const marksCount = await Mark.countDocuments({ examSubject: examSubjectId });
    if (marksCount > 0) {
      throw ApiError.badRequest(
        `Cannot remove scheduled subject because ${marksCount} mark record(s) already exist. Cancel the subject slot or delete marks first.`
      );
    }

    await ExamSubject.findByIdAndDelete(examSubjectId);
    return { id: examSubjectId, message: 'Subject removed from exam schedule successfully' };
  }
}

export default ExamSubjectService;
