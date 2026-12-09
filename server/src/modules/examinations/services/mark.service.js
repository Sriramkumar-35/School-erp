import Mark from '../models/Mark.js';
import Exam from '../models/Exam.js';
import ExamSubject from '../models/ExamSubject.js';
import Student from '../../student/models/Student.js';
import Teacher from '../../teachers/models/Teacher.js';
import Section from '../../academics/models/Section.js';
import ClassSubject from '../../academics/models/ClassSubject.js';
import ApiError from '../../../utils/apiError.js';

export class MarkService {
  /**
   * Authorizes mark entry. Admin is always allowed; when teacher role is enabled,
   * verifies the teacher is allocated to the class/section/subject/academicYear via ClassSubject.
   */
  static async assertMarkEntryAuthorization(user, { classId, sectionId, subjectId, academicYearId }) {
    if (!user) {
      throw ApiError.unauthorized('User not authenticated');
    }
    if (user.role === 'admin') {
      return true;
    }

    const teacher = await Teacher.findOne({ email: user.email, isArchived: false }).lean();
    if (!teacher) {
      throw ApiError.forbidden('Only admins or allocated teachers can enter marks.');
    }

    const allocated = await ClassSubject.exists({
      class: classId,
      section: sectionId,
      subject: subjectId,
      academicYear: academicYearId,
      teacher: teacher._id,
      status: 'active'
    });

    if (!allocated) {
      throw ApiError.forbidden(
        'You are not allocated to teach this subject in the selected section.'
      );
    }

    return true;
  }

  static async resolveExamAndSubject(examId, examSubjectId, sectionId = null) {
    const [exam, examSubject] = await Promise.all([
      Exam.findById(examId)
        .populate('class', 'name level')
        .populate('academicYear', 'name')
        .populate('examType', 'name code'),
      ExamSubject.findOne({ _id: examSubjectId, exam: examId })
        .populate('subject', 'name code type')
        .populate('sections', 'name')
    ]);

    if (!exam) throw ApiError.notFound(`Exam with ID ${examId} not found`);
    if (!examSubject) {
      throw ApiError.notFound(`Scheduled subject ${examSubjectId} not found for this exam`);
    }

    let targetSection = null;
    if (sectionId) {
      targetSection = await Section.findById(sectionId).lean();
      if (!targetSection) {
        throw ApiError.notFound(`Section with ID ${sectionId} not found`);
      }
      if (
        String(targetSection.class) !== String(exam.class?._id || exam.class) ||
        String(targetSection.academicYear) !== String(exam.academicYear?._id || exam.academicYear)
      ) {
        throw ApiError.badRequest('Selected section does not belong to this exam class and academic year.');
      }
      if (
        examSubject.sections &&
        examSubject.sections.length > 0 &&
        !examSubject.sections.some((s) => String(s._id || s) === String(sectionId))
      ) {
        throw ApiError.badRequest(
          `Subject '${examSubject.subject?.name}' is not scheduled for section '${targetSection.name}'.`
        );
      }
    }

    return { exam, examSubject, targetSection };
  }

  /**
   * Returns active eligible student roster merged with any existing marks for an exam subject.
   */
  static async getRoster({ exam: examId, examSubject: examSubjectId, section: sectionId }) {
    const { exam, examSubject, targetSection } = await MarkService.resolveExamAndSubject(
      examId,
      examSubjectId,
      sectionId
    );

    const allowedSectionIds = sectionId
      ? [sectionId]
      : examSubject.sections && examSubject.sections.length > 0
        ? examSubject.sections.map((s) => s._id || s)
        : null;

    const studentFilter = {
      classRef: exam.class?._id || exam.class,
      academicYearRef: exam.academicYear?._id || exam.academicYear,
      isArchived: false,
      status: 'active',
      ...(allowedSectionIds ? { sectionRef: { $in: allowedSectionIds } } : {})
    };

    const [students, existingMarks, allocations] = await Promise.all([
      Student.find(studentFilter)
        .select('studentId admissionNumber rollNumber firstName lastName fullName avatar sectionRef')
        .populate('sectionRef', 'name')
        .sort({ rollNumber: 1, firstName: 1 })
        .lean(),
      Mark.find({ exam: examId, examSubject: examSubjectId })
        .populate('enteredBy', 'name email')
        .populate('updatedBy', 'name email')
        .lean(),
      ClassSubject.find({
        class: exam.class?._id || exam.class,
        academicYear: exam.academicYear?._id || exam.academicYear,
        subject: examSubject.subject?._id || examSubject.subject,
        status: 'active'
      })
        .populate('teacher', 'firstName lastName teacherId')
        .populate('section', 'name')
        .lean()
    ]);

    const marksMap = new Map(existingMarks.map((m) => [String(m.student), m]));

    let enteredCount = 0;
    let absentCount = 0;
    let exemptCount = 0;

    const roster = students.map((stu) => {
      const m = marksMap.get(String(stu._id)) || null;
      if (m) {
        enteredCount++;
        if (m.isAbsent) absentCount++;
        if (m.isExempt) exemptCount++;
      }

      return {
        student: stu,
        markId: m?._id || null,
        marksObtained: m ? m.marksObtained : null,
        isAbsent: m ? m.isAbsent : false,
        isExempt: m ? m.isExempt : false,
        remarks: m?.remarks || '',
        enteredBy: m?.enteredBy || null,
        updatedBy: m?.updatedBy || null,
        updatedAt: m?.updatedAt || null
      };
    });

    return {
      exam: {
        _id: exam._id,
        name: exam.name,
        status: exam.status,
        isMarksLocked: exam.isMarksLocked,
        published: exam.published,
        class: exam.class,
        academicYear: exam.academicYear,
        examType: exam.examType
      },
      examSubject,
      section: targetSection,
      allocatedTeachers: allocations.map((a) => ({
        sectionId: a.section?._id,
        sectionName: a.section?.name || '',
        teacherId: a.teacher?._id,
        teacherName: a.teacher ? `${a.teacher.firstName} ${a.teacher.lastName}` : ''
      })),
      summary: {
        totalStudents: roster.length,
        enteredCount,
        pendingCount: roster.length - enteredCount,
        absentCount,
        exemptCount
      },
      roster
    };
  }

  static validateMarkValue(entry, maxMarks, studentLabel) {
    if (entry.isAbsent && entry.isExempt) {
      throw ApiError.badRequest(
        `Student '${studentLabel}' cannot be marked both absent and exempt.`
      );
    }

    if (entry.isAbsent || entry.isExempt) {
      return null;
    }

    if (entry.marksObtained === null || entry.marksObtained === undefined || Number.isNaN(Number(entry.marksObtained))) {
      throw ApiError.badRequest(
        `Marks obtained are required for '${studentLabel}' unless marked absent or exempt.`
      );
    }

    const numeric = Number(entry.marksObtained);
    if (numeric < 0 || numeric > maxMarks) {
      throw ApiError.badRequest(
        `Marks for '${studentLabel}' (${numeric}) must be between 0 and ${maxMarks}.`
      );
    }

    return numeric;
  }

  /**
   * Bulk create/update marks for an exam subject in one request.
   */
  static async bulkSave(data, user) {
    const { exam, examSubject } = await MarkService.resolveExamAndSubject(
      data.exam,
      data.examSubject,
      data.section || null
    );

    if (exam.published || exam.isMarksLocked || exam.status === 'archived') {
      throw ApiError.badRequest(
        'Marks are locked for this exam. Unlock (or unpublish) the exam before editing marks.'
      );
    }

    if (examSubject.status === 'cancelled') {
      throw ApiError.badRequest('Cannot enter marks for a cancelled exam subject.');
    }

    const allowedSectionIds = data.section
      ? [String(data.section)]
      : examSubject.sections && examSubject.sections.length > 0
        ? examSubject.sections.map((s) => String(s._id || s))
        : null;

    const activeStudents = await Student.find({
      classRef: exam.class?._id || exam.class,
      academicYearRef: exam.academicYear?._id || exam.academicYear,
      isArchived: false,
      status: 'active',
      ...(allowedSectionIds ? { sectionRef: { $in: allowedSectionIds } } : {})
    }).lean();

    const studentMap = new Map(activeStudents.map((s) => [String(s._id), s]));
    const seenIds = new Set();

    // Pre-validate all entries atomically before writing any mark
    const validatedEntries = [];
    for (const entry of data.entries) {
      const sId = String(entry.student);
      if (seenIds.has(sId)) {
        throw ApiError.conflict('Duplicate student entries found in bulk marks request.');
      }
      seenIds.add(sId);

      const stu = studentMap.get(sId);
      if (!stu) {
        throw ApiError.badRequest(
          `Student ${sId} is not an active eligible student for this exam/section.`
        );
      }

      await MarkService.assertMarkEntryAuthorization(user, {
        classId: exam.class?._id || exam.class,
        sectionId: stu.sectionRef,
        subjectId: examSubject.subject?._id || examSubject.subject,
        academicYearId: exam.academicYear?._id || exam.academicYear
      });

      const normalizedMarks = MarkService.validateMarkValue(
        entry,
        examSubject.maxMarks,
        `${stu.firstName} ${stu.lastName}`
      );

      validatedEntries.push({
        studentDoc: stu,
        marksObtained: normalizedMarks,
        isAbsent: Boolean(entry.isAbsent),
        isExempt: Boolean(entry.isExempt),
        remarks: entry.remarks || ''
      });
    }

    const existingRecords = await Mark.find({
      exam: exam._id,
      subject: examSubject.subject?._id || examSubject.subject,
      student: { $in: Array.from(seenIds) }
    });
    const existingMap = new Map(existingRecords.map((m) => [String(m.student), m]));

    let createdCount = 0;
    let updatedCount = 0;

    for (const item of validatedEntries) {
      const sId = String(item.studentDoc._id);
      const existing = existingMap.get(sId);

      if (!existing) {
        await Mark.create({
          exam: exam._id,
          examSubject: examSubject._id,
          subject: examSubject.subject?._id || examSubject.subject,
          section: item.studentDoc.sectionRef,
          student: item.studentDoc._id,
          marksObtained: item.marksObtained,
          isAbsent: item.isAbsent,
          isExempt: item.isExempt,
          remarks: item.remarks,
          enteredBy: user._id
        });
        createdCount++;
      } else {
        const changed =
          existing.marksObtained !== item.marksObtained ||
          existing.isAbsent !== item.isAbsent ||
          existing.isExempt !== item.isExempt ||
          (existing.remarks || '') !== item.remarks;

        if (changed) {
          existing.auditTrail.push({
            previousMarks: existing.marksObtained,
            newMarks: item.marksObtained,
            previousIsAbsent: existing.isAbsent,
            newIsAbsent: item.isAbsent,
            previousIsExempt: existing.isExempt,
            newIsExempt: item.isExempt,
            reason: data.reason || 'Bulk marks update',
            updatedBy: user._id,
            updatedAt: new Date()
          });

          existing.examSubject = examSubject._id;
          existing.section = item.studentDoc.sectionRef;
          existing.marksObtained = item.marksObtained;
          existing.isAbsent = item.isAbsent;
          existing.isExempt = item.isExempt;
          existing.remarks = item.remarks;
          existing.updatedBy = user._id;
          await existing.save();
          updatedCount++;
        }
      }
    }

    return {
      examId: exam._id,
      examSubjectId: examSubject._id,
      processedCount: validatedEntries.length,
      createdCount,
      updatedCount
    };
  }

  /**
   * Updates a single mark record with lock check and audit trail.
   */
  static async updateSingle(id, data, user) {
    const mark = await Mark.findById(id)
      .populate('exam')
      .populate('examSubject')
      .populate('student', 'firstName lastName studentId');
    if (!mark) {
      throw ApiError.notFound(`Mark record with ID ${id} not found`);
    }

    const exam = mark.exam;
    if (!exam || exam.published || exam.isMarksLocked || exam.status === 'archived') {
      throw ApiError.badRequest(
        'Marks are locked for this exam. Unlock (or unpublish) the exam before editing marks.'
      );
    }

    await MarkService.assertMarkEntryAuthorization(user, {
      classId: exam.class,
      sectionId: mark.section,
      subjectId: mark.subject,
      academicYearId: exam.academicYear
    });

    const nextIsAbsent = data.isAbsent !== undefined ? data.isAbsent : mark.isAbsent;
    const nextIsExempt = data.isExempt !== undefined ? data.isExempt : mark.isExempt;
    const nextMarksInput =
      data.marksObtained !== undefined ? data.marksObtained : mark.marksObtained;

    const normalizedMarks = MarkService.validateMarkValue(
      {
        marksObtained: nextMarksInput,
        isAbsent: nextIsAbsent,
        isExempt: nextIsExempt
      },
      mark.examSubject.maxMarks,
      `${mark.student?.firstName || ''} ${mark.student?.lastName || ''}`.trim()
    );

    const nextRemarks = data.remarks !== undefined ? data.remarks : mark.remarks;

    mark.auditTrail.push({
      previousMarks: mark.marksObtained,
      newMarks: normalizedMarks,
      previousIsAbsent: mark.isAbsent,
      newIsAbsent: nextIsAbsent,
      previousIsExempt: mark.isExempt,
      newIsExempt: nextIsExempt,
      reason: data.reason || 'Admin mark update',
      updatedBy: user._id,
      updatedAt: new Date()
    });

    mark.marksObtained = normalizedMarks;
    mark.isAbsent = nextIsAbsent;
    mark.isExempt = nextIsExempt;
    mark.remarks = nextRemarks;
    mark.updatedBy = user._id;
    await mark.save();

    return Mark.findById(mark._id)
      .populate('student', 'studentId admissionNumber rollNumber firstName lastName')
      .populate('subject', 'name code')
      .populate('enteredBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('auditTrail.updatedBy', 'name email');
  }
}

export default MarkService;
