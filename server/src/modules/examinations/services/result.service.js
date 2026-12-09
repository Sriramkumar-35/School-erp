import mongoose from 'mongoose';
import Exam from '../models/Exam.js';
import ExamSubject from '../models/ExamSubject.js';
import Mark from '../models/Mark.js';
import Result from '../models/Result.js';
import Student from '../../student/models/Student.js';
import ClassSubject from '../../academics/models/ClassSubject.js';
import StudentAttendance from '../../attendance/models/StudentAttendance.js';
import {
  ATTENDANCE_CONFIG,
  calculateAttendanceSummary
} from '../../attendance/constants/attendance.constants.js';
import {
  EXAM_CONFIG,
  roundScore,
  resolveGradeFromBands
} from '../constants/examination.constants.js';
import ApiError from '../../../utils/apiError.js';
import { toISTDate } from '../../../utils/dateIST.js';
import { buildPaginationMeta } from '../../../utils/pagination.js';

/**
 * Assigns Standard Competition Ranking (1, 1, 3) to eligible passed entries.
 */
function assignCompetitionRanks(records, targetField) {
  const eligible = records.filter(
    (r) => !EXAM_CONFIG.RANKING.RANK_ONLY_PASSED || r.isPassed
  );
  const ineligible = records.filter(
    (r) => EXAM_CONFIG.RANKING.RANK_ONLY_PASSED && !r.isPassed
  );

  for (const r of ineligible) {
    r[targetField] = null;
  }

  eligible.sort(
    (a, b) => b.percentage - a.percentage || b.totalObtained - a.totalObtained
  );

  let prevPercentage = null;
  let prevTotal = null;
  let currentRank = 0;

  eligible.forEach((item, index) => {
    if (item.percentage !== prevPercentage || item.totalObtained !== prevTotal) {
      currentRank = index + 1;
      prevPercentage = item.percentage;
      prevTotal = item.totalObtained;
    }
    item[targetField] = currentRank;
  });
}

export class ResultService {
  /**
   * Pure calculation helper shared by preview and publish.
   */
  static async buildExamCalculation(examId, options = {}) {
    const exam = await Exam.findById(examId)
      .populate('examType', 'name code weightage')
      .populate('academicYear', 'name startDate endDate')
      .populate('class', 'name level')
      .populate('gradingScale', 'name bands isDefault')
      .lean();

    if (!exam) {
      throw ApiError.notFound(`Exam with ID ${examId} not found`);
    }

    const [examSubjects, students, marks, allocations] = await Promise.all([
      ExamSubject.find({ exam: examId, status: { $ne: 'cancelled' } })
        .populate('subject', 'name code type')
        .sort({ examDate: 1, startTime: 1 })
        .lean(),
      Student.find({
        classRef: exam.class?._id || exam.class,
        academicYearRef: exam.academicYear?._id || exam.academicYear,
        isArchived: false,
        status: 'active'
      })
        .select('studentId admissionNumber rollNumber firstName lastName fullName sectionRef avatar guardian')
        .populate('sectionRef', 'name')
        .sort({ rollNumber: 1, firstName: 1 })
        .lean(),
      Mark.find({ exam: examId }).lean(),
      ClassSubject.find({
        class: exam.class?._id || exam.class,
        academicYear: exam.academicYear?._id || exam.academicYear,
        status: 'active'
      })
        .populate('teacher', 'firstName lastName')
        .lean()
    ]);

    if (examSubjects.length === 0) {
      throw ApiError.badRequest('No scheduled active subjects found for this exam.');
    }
    if (students.length === 0) {
      throw ApiError.badRequest(
        'No active enrolled students found for this exam class and academic year.'
      );
    }

    // Map marks by `${studentId}:${subjectId}`
    const markMap = new Map();
    for (const m of marks) {
      markMap.set(`${String(m.student)}:${String(m.subject)}`, m);
    }

    // Map teacher by `${sectionId}:${subjectId}`
    const teacherMap = new Map();
    for (const a of allocations) {
      if (a.teacher) {
        teacherMap.set(
          `${String(a.section)}:${String(a.subject)}`,
          `${a.teacher.firstName} ${a.teacher.lastName}`
        );
      }
    }

    // Batch fetch Phase 4 attendance summaries up to exam.endDate
    const studentIds = students.map((s) => s._id);
    const attendanceAgg = await StudentAttendance.aggregate([
      {
        $match: {
          student: { $in: studentIds },
          academicYear: new mongoose.Types.ObjectId(exam.academicYear?._id || exam.academicYear),
          date: { $lte: toISTDate(exam.endDate) }
        }
      },
      {
        $group: {
          _id: { student: '$student', status: '$status' },
          count: { $sum: 1 }
        }
      }
    ]);

    const attByStudent = new Map();
    for (const row of attendanceAgg) {
      const sId = String(row._id.student);
      if (!attByStudent.has(sId)) attByStudent.set(sId, {});
      attByStudent.get(sId)[row._id.status] = row.count;
    }

    const enableGraceMarks =
      options.enableGraceMarks !== undefined
        ? Boolean(options.enableGraceMarks)
        : EXAM_CONFIG.GRACE_MARKS.ENABLED;

    const bands = exam.gradingScale?.bands || [];
    const missingDetails = [];
    const computedResults = [];

    for (const student of students) {
      const stuSectionId = String(student.sectionRef?._id || student.sectionRef);
      const applicableSubjects = examSubjects.filter(
        (es) =>
          !es.sections ||
          es.sections.length === 0 ||
          es.sections.some((sec) => String(sec) === stuSectionId)
      );

      if (applicableSubjects.length === 0) {
        continue;
      }

      const subjectSnapshots = [];
      let totalObtained = 0;
      let totalMaxMarks = 0;
      let absentSubjectCount = 0;
      let exemptSubjectCount = 0;
      const nonExemptFailed = [];

      for (const es of applicableSubjects) {
        const subjectId = String(es.subject?._id || es.subject);
        const mark = markMap.get(`${String(student._id)}:${subjectId}`);
        const teacherName = teacherMap.get(`${stuSectionId}:${subjectId}`) || '';

        if (!mark) {
          missingDetails.push({
            studentId: student._id,
            studentName: `${student.firstName} ${student.lastName}`,
            studentCode: student.studentId,
            sectionName: student.sectionRef?.name || '',
            examSubjectId: es._id,
            subjectName: es.subject?.name || ''
          });
          continue;
        }

        if (mark.isExempt) {
          exemptSubjectCount++;
          subjectSnapshots.push({
            examSubject: es._id,
            subject: es.subject?._id || es.subject,
            subjectName: es.subject?.name || '',
            subjectCode: es.subject?.code || '',
            maxMarks: es.maxMarks,
            passMarks: es.passMarks,
            rawMarks: null,
            graceMarks: 0,
            finalMarks: null,
            percentage: 0,
            grade: 'EX',
            gradePoint: 0,
            remark: 'Exempted',
            isAbsent: false,
            isExempt: true,
            status: 'exempt',
            teacherName
          });
          continue;
        }

        totalMaxMarks += es.maxMarks;

        if (mark.isAbsent) {
          absentSubjectCount++;
          const bandInfo = resolveGradeFromBands(0, bands);
          subjectSnapshots.push({
            examSubject: es._id,
            subject: es.subject?._id || es.subject,
            subjectName: es.subject?.name || '',
            subjectCode: es.subject?.code || '',
            maxMarks: es.maxMarks,
            passMarks: es.passMarks,
            rawMarks: null,
            graceMarks: 0,
            finalMarks: 0,
            percentage: 0,
            grade: bandInfo.grade,
            gradePoint: bandInfo.gradePoint,
            remark: 'Absent',
            isAbsent: true,
            isExempt: false,
            status: 'absent',
            teacherName
          });
          continue;
        }

        const rawMarks = Number(mark.marksObtained || 0);
        const passedSubject = rawMarks >= es.passMarks;

        const snap = {
          examSubject: es._id,
          subject: es.subject?._id || es.subject,
          subjectName: es.subject?.name || '',
          subjectCode: es.subject?.code || '',
          maxMarks: es.maxMarks,
          passMarks: es.passMarks,
          rawMarks,
          graceMarks: 0,
          finalMarks: rawMarks,
          percentage: roundScore((rawMarks / es.maxMarks) * 100),
          grade: 'N/A',
          gradePoint: 0,
          remark: '',
          isAbsent: false,
          isExempt: false,
          status: passedSubject ? 'pass' : 'fail',
          teacherName
        };

        const bandInfo = resolveGradeFromBands(snap.percentage, bands);
        snap.grade = bandInfo.grade;
        snap.gradePoint = bandInfo.gradePoint;
        snap.remark = bandInfo.remark;

        if (!passedSubject) {
          nonExemptFailed.push(snap);
        }

        totalObtained += rawMarks;
        subjectSnapshots.push(snap);
      }

      // Optional configurable grace marks pass (never applies to absent subjects)
      let graceAppliedTotal = 0;
      if (
        enableGraceMarks &&
        absentSubjectCount === 0 &&
        nonExemptFailed.length > 0 &&
        nonExemptFailed.length <= EXAM_CONFIG.GRACE_MARKS.MAX_FAILED_SUBJECTS
      ) {
        const totalShortfall = nonExemptFailed.reduce(
          (sum, s) => sum + (s.passMarks - s.rawMarks),
          0
        );
        const eachWithinMax = nonExemptFailed.every(
          (s) => s.passMarks - s.rawMarks <= EXAM_CONFIG.GRACE_MARKS.MAX_PER_SUBJECT
        );

        if (eachWithinMax && totalShortfall <= EXAM_CONFIG.GRACE_MARKS.MAX_TOTAL_PER_EXAM) {
          for (const snap of nonExemptFailed) {
            const needed = roundScore(snap.passMarks - snap.rawMarks);
            snap.graceMarks = needed;
            snap.finalMarks = roundScore(snap.rawMarks + needed);
            snap.percentage = roundScore((snap.finalMarks / snap.maxMarks) * 100);
            const updatedBand = resolveGradeFromBands(snap.percentage, bands);
            snap.grade = updatedBand.grade;
            snap.gradePoint = updatedBand.gradePoint;
            snap.remark = updatedBand.remark;
            snap.status = 'pass_with_grace';
            totalObtained = roundScore(totalObtained + needed);
            graceAppliedTotal = roundScore(graceAppliedTotal + needed);
          }
        }
      }

      totalObtained = roundScore(totalObtained);
      const nonExemptCount = subjectSnapshots.filter((s) => !s.isExempt).length;
      const percentage = totalMaxMarks > 0 ? roundScore((totalObtained / totalMaxMarks) * 100) : 0;

      let resultStatus = 'fail';
      let isPassed = false;
      let gradeInfo = resolveGradeFromBands(percentage, bands);

      if (nonExemptCount === 0 && exemptSubjectCount > 0) {
        resultStatus = 'exempt';
        isPassed = false;
        gradeInfo = { grade: 'EX', gradePoint: 0, remark: 'Exempted' };
      } else if (nonExemptCount > 0 && absentSubjectCount === nonExemptCount) {
        resultStatus = 'absent';
        isPassed = false;
      } else {
        const allNonExemptPassed = subjectSnapshots
          .filter((s) => !s.isExempt)
          .every((s) => s.status === 'pass' || s.status === 'pass_with_grace');
        const meetsAggregate = percentage >= EXAM_CONFIG.MIN_OVERALL_PASS_PERCENT;

        if (allNonExemptPassed && meetsAggregate) {
          isPassed = true;
          resultStatus = graceAppliedTotal > 0 ? 'pass_with_grace' : 'pass';
        } else {
          isPassed = false;
          resultStatus = 'fail';
        }
      }

      const attSummary = calculateAttendanceSummary(
        attByStudent.get(String(student._id)) || {},
        ATTENDANCE_CONFIG.STUDENT_STATUS_WEIGHTS
      );

      computedResults.push({
        exam: exam._id,
        academicYear: exam.academicYear?._id || exam.academicYear,
        class: exam.class?._id || exam.class,
        section: student.sectionRef?._id || student.sectionRef,
        student: student._id,
        studentInfo: student,
        sectionName: student.sectionRef?.name || '',
        gradingScale: exam.gradingScale?._id || exam.gradingScale,
        totalObtained,
        totalMaxMarks,
        graceAppliedTotal,
        percentage,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        overallRemark: gradeInfo.remark,
        rank: null,
        sectionRank: null,
        isPassed,
        resultStatus,
        subjectResults: subjectSnapshots,
        attendanceSnapshot: {
          totalMarked: attSummary.totalMarked,
          countedDays: attSummary.countedDays,
          weightedPresent: attSummary.weightedPresent,
          absent: attSummary.absent,
          percentage: attSummary.percentage,
          threshold: ATTENDANCE_CONFIG.LOW_ATTENDANCE_THRESHOLD
        }
      });
    }

    // Class-wide ranks (ties share same rank, next distinct score skips: 1, 1, 3)
    assignCompetitionRanks(computedResults, 'rank');

    // Section-wise ranks
    const bySection = new Map();
    for (const res of computedResults) {
      const secKey = String(res.section);
      if (!bySection.has(secKey)) bySection.set(secKey, []);
      bySection.get(secKey).push(res);
    }
    for (const group of bySection.values()) {
      assignCompetitionRanks(group, 'sectionRank');
    }

    const totalEvaluated = computedResults.length;
    const passedCount = computedResults.filter((r) => r.isPassed).length;
    const failedCount = computedResults.filter((r) => r.resultStatus === 'fail').length;
    const absentOnlyCount = computedResults.filter((r) => r.resultStatus === 'absent').length;
    const exemptOnlyCount = computedResults.filter((r) => r.resultStatus === 'exempt').length;

    return {
      exam,
      isReadyToPublish: missingDetails.length === 0 && totalEvaluated > 0,
      missingCount: missingDetails.length,
      missingDetails,
      summary: {
        totalStudents: totalEvaluated,
        passedCount,
        passWithGraceCount: computedResults.filter((r) => r.resultStatus === 'pass_with_grace').length,
        failedCount,
        absentCount: absentOnlyCount,
        exemptCount: exemptOnlyCount,
        passPercentage:
          totalEvaluated > 0 ? roundScore((passedCount / totalEvaluated) * 100) : 0,
        averagePercentage:
          totalEvaluated > 0
            ? roundScore(
                computedResults.reduce((sum, r) => sum + r.percentage, 0) / totalEvaluated
              )
            : 0,
        highestPercentage:
          totalEvaluated > 0 ? Math.max(...computedResults.map((r) => r.percentage)) : 0
      },
      results: computedResults
    };
  }

  /**
   * Preview calculated results without locking or writing Result snapshots.
   */
  static async previewResults(examId, options = {}) {
    const calc = await ResultService.buildExamCalculation(examId, options);
    return {
      exam: calc.exam,
      isReadyToPublish: calc.isReadyToPublish,
      missingCount: calc.missingCount,
      missingDetails: calc.missingDetails.slice(0, 50),
      summary: calc.summary,
      results: calc.results
    };
  }

  /**
   * Validates completeness, persists frozen Result snapshots, locks marks & marks exam published.
   */
  static async publishResults(examId, userId, options = {}) {
    const examDoc = await Exam.findById(examId);
    if (!examDoc) throw ApiError.notFound(`Exam with ID ${examId} not found`);
    if (examDoc.status === 'archived') {
      throw ApiError.badRequest('Cannot publish results for an archived exam.');
    }

    const calc = await ResultService.buildExamCalculation(examId, options);
    if (!calc.isReadyToPublish) {
      throw ApiError.badRequest(
        `Cannot publish results: ${calc.missingCount} mark entry/entries are still pending.`,
        calc.missingDetails.slice(0, 20)
      );
    }

    const publishedAt = new Date();
    const docsToInsert = calc.results.map(({ studentInfo, sectionName, ...rest }) => ({
      ...rest,
      publishedAt,
      publishedBy: userId
    }));

    await Result.deleteMany({ exam: examDoc._id });
    await Result.insertMany(docsToInsert);

    const prevStatus = examDoc.status;
    examDoc.published = true;
    examDoc.isMarksLocked = true;
    examDoc.status = 'published';
    examDoc.publishedAt = publishedAt;
    examDoc.publishedBy = userId;
    examDoc.auditTrail.push({
      action: 'publish',
      reason: options.reason || 'Results published by admin',
      previousState: prevStatus,
      newState: 'published',
      performedBy: userId,
      performedAt: publishedAt
    });
    await examDoc.save();

    return {
      examId: examDoc._id,
      publishedAt,
      summary: calc.summary,
      publishedCount: docsToInsert.length
    };
  }

  /**
   * Unpublishes exam results with mandatory reason & audit trail.
   */
  static async unpublishResults(examId, userId, { reason, unlockMarks = false }) {
    const examDoc = await Exam.findById(examId);
    if (!examDoc) throw ApiError.notFound(`Exam with ID ${examId} not found`);
    if (!examDoc.published) {
      throw ApiError.badRequest('Results for this exam are not currently published.');
    }

    await Result.deleteMany({ exam: examDoc._id });

    examDoc.published = false;
    examDoc.status = 'completed';
    if (unlockMarks) {
      examDoc.isMarksLocked = false;
    }
    examDoc.auditTrail.push({
      action: 'unpublish',
      reason,
      previousState: 'published',
      newState: unlockMarks ? 'completed (marks unlocked)' : 'completed (marks locked)',
      performedBy: userId,
      performedAt: new Date()
    });
    await examDoc.save();

    return Exam.findById(examDoc._id)
      .populate('examType', 'name code')
      .populate('academicYear', 'name')
      .populate('class', 'name')
      .populate('gradingScale', 'name');
  }

  static async assertPublishedExam(examId) {
    const exam = await Exam.findById(examId)
      .populate('examType', 'name code weightage')
      .populate('academicYear', 'name')
      .populate('class', 'name level')
      .populate('gradingScale', 'name bands')
      .populate('publishedBy', 'name email')
      .lean();
    if (!exam) {
      throw ApiError.notFound(`Exam with ID ${examId} not found`);
    }
    if (!exam.published) {
      throw ApiError.badRequest(
        `Exam '${exam.name}' results are not published yet. Use the preview endpoint or publish results first.`
      );
    }
    return exam;
  }

  /**
   * Paginated published results list for an exam.
   */
  static async getExamResults(examId, query = {}) {
    const exam = await ResultService.assertPublishedExam(examId);
    const page = Math.max(parseInt(query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 200);
    const skip = (page - 1) * limit;

    const filter = { exam: exam._id };
    if (query.section) filter.section = new mongoose.Types.ObjectId(query.section);
    if (query.resultStatus) filter.resultStatus = query.resultStatus;

    let allResults = await Result.find(filter)
      .populate('student', 'studentId admissionNumber rollNumber firstName lastName fullName avatar')
      .populate('section', 'name')
      .lean();

    if (query.search) {
      const term = query.search.trim().toLowerCase();
      allResults = allResults.filter((r) => {
        const s = r.student || {};
        return (
          `${s.firstName || ''} ${s.lastName || ''}`.toLowerCase().includes(term) ||
          String(s.studentId || '').toLowerCase().includes(term) ||
          String(s.admissionNumber || '').toLowerCase().includes(term) ||
          String(s.rollNumber || '').toLowerCase().includes(term)
        );
      });
    }

    const dir = query.sortOrder === 'desc' ? -1 : 1;
    const sortBy = query.sortBy || 'rank';
    allResults.sort((a, b) => {
      if (sortBy === 'rank') {
        if (a.rank === null && b.rank === null) return b.percentage - a.percentage;
        if (a.rank === null) return 1;
        if (b.rank === null) return -1;
        return (a.rank - b.rank) * dir;
      }
      if (sortBy === 'percentage') return (a.percentage - b.percentage) * dir;
      if (sortBy === 'totalObtained') return (a.totalObtained - b.totalObtained) * dir;
      const nameA = `${a.student?.firstName || ''} ${a.student?.lastName || ''}`;
      const nameB = `${b.student?.firstName || ''} ${b.student?.lastName || ''}`;
      return nameA.localeCompare(nameB) * dir;
    });

    const total = allResults.length;
    const paged = allResults.slice(skip, skip + limit);

    return {
      exam,
      results: paged,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  /**
   * Exam Summary Report
   */
  static async getExamSummary({ examId, sectionId }) {
    const exam = await ResultService.assertPublishedExam(examId);
    const filter = {
      exam: exam._id,
      ...(sectionId ? { section: new mongoose.Types.ObjectId(sectionId) } : {})
    };
    const results = await Result.find(filter).populate('section', 'name').lean();

    const total = results.length;
    const passed = results.filter((r) => r.isPassed).length;
    const passWithGrace = results.filter((r) => r.resultStatus === 'pass_with_grace').length;
    const failed = results.filter((r) => r.resultStatus === 'fail').length;
    const absent = results.filter((r) => r.resultStatus === 'absent').length;
    const exempt = results.filter((r) => r.resultStatus === 'exempt').length;

    const percentages = results.map((r) => r.percentage);
    return {
      exam: {
        _id: exam._id,
        name: exam.name,
        class: exam.class,
        academicYear: exam.academicYear,
        examType: exam.examType,
        publishedAt: exam.publishedAt
      },
      summary: {
        totalStudents: total,
        passedCount: passed,
        passWithGraceCount: passWithGrace,
        failedCount: failed,
        absentCount: absent,
        exemptCount: exempt,
        passPercentage: total > 0 ? roundScore((passed / total) * 100) : 0,
        averagePercentage:
          total > 0 ? roundScore(percentages.reduce((a, b) => a + b, 0) / total) : 0,
        highestPercentage: total > 0 ? Math.max(...percentages) : 0,
        lowestPercentage: total > 0 ? Math.min(...percentages) : 0
      }
    };
  }

  /**
   * Class or Section Toppers (respecting ties!)
   */
  static async getToppers({ examId, sectionId, limit = 10 }) {
    const exam = await ResultService.assertPublishedExam(examId);
    const filter = {
      exam: exam._id,
      isPassed: true,
      ...(sectionId ? { section: new mongoose.Types.ObjectId(sectionId) } : {})
    };

    const rankField = sectionId ? 'sectionRank' : 'rank';
    const results = await Result.find(filter)
      .sort({ [rankField]: 1, percentage: -1, totalObtained: -1 })
      .populate('student', 'studentId admissionNumber rollNumber firstName lastName fullName avatar')
      .populate('section', 'name')
      .lean();

    // Include everyone whose rank falls within top N positions, plus any tie on the boundary rank
    const sliced = results.slice(0, limit);
    if (sliced.length === limit && results.length > limit) {
      const boundaryRank = sliced[sliced.length - 1][rankField];
      for (let i = limit; i < results.length; i++) {
        if (results[i][rankField] === boundaryRank) {
          sliced.push(results[i]);
        } else {
          break;
        }
      }
    }

    return {
      exam: { _id: exam._id, name: exam.name, class: exam.class, academicYear: exam.academicYear },
      scope: sectionId ? 'section' : 'class',
      toppers: sliced.map((r) => ({
        rank: sectionId ? r.sectionRank : r.rank,
        classRank: r.rank,
        sectionRank: r.sectionRank,
        student: r.student,
        section: r.section,
        totalObtained: r.totalObtained,
        totalMaxMarks: r.totalMaxMarks,
        percentage: r.percentage,
        grade: r.grade,
        resultStatus: r.resultStatus
      }))
    };
  }

  /**
   * Subject-wise averages, highest/lowest scores and pass percentages.
   */
  static async getSubjectAnalysis({ examId, sectionId }) {
    const exam = await ResultService.assertPublishedExam(examId);
    const results = await Result.find({
      exam: exam._id,
      ...(sectionId ? { section: new mongoose.Types.ObjectId(sectionId) } : {})
    }).lean();

    const bySubject = new Map();
    for (const r of results) {
      for (const sr of r.subjectResults) {
        const key = String(sr.subject);
        if (!bySubject.has(key)) {
          bySubject.set(key, {
            subjectId: sr.subject,
            subjectName: sr.subjectName,
            subjectCode: sr.subjectCode,
            maxMarks: sr.maxMarks,
            passMarks: sr.passMarks,
            totalEntries: 0,
            appearedCount: 0,
            absentCount: 0,
            exemptCount: 0,
            passedCount: 0,
            failedCount: 0,
            scores: []
          });
        }
        const entry = bySubject.get(key);
        entry.totalEntries++;
        if (sr.isExempt) {
          entry.exemptCount++;
        } else if (sr.isAbsent) {
          entry.absentCount++;
          entry.appearedCount++;
          entry.scores.push(0);
          entry.failedCount++;
        } else {
          entry.appearedCount++;
          entry.scores.push(Number(sr.finalMarks || 0));
          if (sr.status === 'pass' || sr.status === 'pass_with_grace') {
            entry.passedCount++;
          } else {
            entry.failedCount++;
          }
        }
      }
    }

    const subjects = Array.from(bySubject.values()).map((entry) => {
      const avgMarks =
        entry.scores.length > 0
          ? roundScore(entry.scores.reduce((a, b) => a + b, 0) / entry.scores.length)
          : 0;
      const highestMarks = entry.scores.length > 0 ? Math.max(...entry.scores) : 0;
      const lowestMarks = entry.scores.length > 0 ? Math.min(...entry.scores) : 0;
      const passPercentage =
        entry.appearedCount > 0 ? roundScore((entry.passedCount / entry.appearedCount) * 100) : 0;

      return {
        subjectId: entry.subjectId,
        subjectName: entry.subjectName,
        subjectCode: entry.subjectCode,
        maxMarks: entry.maxMarks,
        passMarks: entry.passMarks,
        totalStudents: entry.totalEntries,
        appearedCount: entry.appearedCount,
        absentCount: entry.absentCount,
        exemptCount: entry.exemptCount,
        passedCount: entry.passedCount,
        failedCount: entry.failedCount,
        passPercentage,
        averageMarks: avgMarks,
        averagePercentage: roundScore((avgMarks / entry.maxMarks) * 100),
        highestMarks,
        lowestMarks
      };
    });

    return {
      exam: { _id: exam._id, name: exam.name, class: exam.class, academicYear: exam.academicYear },
      subjects
    };
  }

  /**
   * Grade Distribution Report matching the exam's grading scale bands.
   */
  static async getGradeDistribution({ examId, sectionId }) {
    const exam = await ResultService.assertPublishedExam(examId);
    const results = await Result.find({
      exam: exam._id,
      ...(sectionId ? { section: new mongoose.Types.ObjectId(sectionId) } : {})
    })
      .select('grade resultStatus')
      .lean();

    const total = results.length;
    const countMap = new Map();
    for (const r of results) {
      countMap.set(r.grade, (countMap.get(r.grade) || 0) + 1);
    }

    const scaleBands = [...(exam.gradingScale?.bands || [])].sort(
      (a, b) => b.minPercent - a.minPercent
    );
    const distribution = scaleBands.map((b) => {
      const count = countMap.get(b.grade) || 0;
      countMap.delete(b.grade);
      return {
        grade: b.grade,
        minPercent: b.minPercent,
        maxPercent: b.maxPercent,
        remark: b.remark,
        count,
        sharePercentage: total > 0 ? roundScore((count / total) * 100) : 0
      };
    });

    // Include special labels such as EX if any students were all-exempt
    for (const [grade, count] of countMap.entries()) {
      distribution.push({
        grade,
        minPercent: null,
        maxPercent: null,
        remark: grade === 'EX' ? 'Exempted' : '',
        count,
        sharePercentage: total > 0 ? roundScore((count / total) * 100) : 0
      });
    }

    return {
      exam: { _id: exam._id, name: exam.name, gradingScaleName: exam.gradingScale?.name || '' },
      totalStudents: total,
      distribution
    };
  }

  /**
   * Failed & Absent Students List with per-subject failure breakdown.
   */
  static async getFailedStudents({ examId, sectionId }) {
    const exam = await ResultService.assertPublishedExam(examId);
    const failed = await Result.find({
      exam: exam._id,
      isPassed: false,
      resultStatus: { $in: ['fail', 'absent'] },
      ...(sectionId ? { section: new mongoose.Types.ObjectId(sectionId) } : {})
    })
      .sort({ percentage: 1 })
      .populate('student', 'studentId admissionNumber rollNumber firstName lastName fullName guardian')
      .populate('section', 'name')
      .lean();

    const students = failed.map((r) => ({
      resultId: r._id,
      student: r.student,
      section: r.section,
      totalObtained: r.totalObtained,
      totalMaxMarks: r.totalMaxMarks,
      percentage: r.percentage,
      grade: r.grade,
      resultStatus: r.resultStatus,
      failedSubjects: r.subjectResults
        .filter((s) => s.status === 'fail' || s.status === 'absent')
        .map((s) => ({
          subjectName: s.subjectName,
          subjectCode: s.subjectCode,
          isAbsent: s.isAbsent,
          marksObtained: s.finalMarks,
          passMarks: s.passMarks,
          maxMarks: s.maxMarks,
          shortfall: s.isAbsent ? s.passMarks : roundScore(s.passMarks - (s.finalMarks || 0))
        }))
    }));

    return {
      exam: { _id: exam._id, name: exam.name, class: exam.class, academicYear: exam.academicYear },
      totalFailed: students.length,
      failedStudents: students
    };
  }

  /**
   * Longitudinal published exam progress across exams for a single student.
   */
  static async getStudentResultsAcrossExams(studentId) {
    const student = await Student.findById(studentId)
      .select('studentId admissionNumber rollNumber firstName lastName fullName classRef sectionRef academicYearRef avatar')
      .populate('classRef', 'name')
      .populate('sectionRef', 'name')
      .populate('academicYearRef', 'name')
      .lean();

    if (!student) {
      throw ApiError.notFound(`Student with ID ${studentId} not found`);
    }

    const results = await Result.find({ student: studentId })
      .populate({
        path: 'exam',
        select: 'name startDate endDate examType academicYear class publishedAt',
        populate: { path: 'examType', select: 'name code weightage' }
      })
      .populate('academicYear', 'name')
      .populate('class', 'name')
      .populate('section', 'name')
      .sort({ publishedAt: 1 })
      .lean();

    // Re-sort chronologically by exam startDate if populated
    results.sort(
      (a, b) =>
        new Date(a.exam?.startDate || a.publishedAt) - new Date(b.exam?.startDate || b.publishedAt)
    );

    const passedCount = results.filter((r) => r.isPassed).length;
    const avgPercentage =
      results.length > 0
        ? roundScore(results.reduce((s, r) => s + r.percentage, 0) / results.length)
        : 0;

    return {
      student,
      summary: {
        totalExams: results.length,
        passedCount,
        averagePercentage: avgPercentage,
        bestPercentage: results.length > 0 ? Math.max(...results.map((r) => r.percentage)) : 0
      },
      results
    };
  }

  /**
   * Complete printable report card payload for one student in a published exam.
   */
  static async getSingleReportCard(examId, studentId) {
    const exam = await ResultService.assertPublishedExam(examId);
    const result = await Result.findOne({ exam: exam._id, student: studentId })
      .populate(
        'student',
        'studentId admissionNumber rollNumber firstName lastName fullName dateOfBirth gender avatar guardian address'
      )
      .populate('section', 'name')
      .populate('class', 'name')
      .populate('academicYear', 'name')
      .lean();

    if (!result) {
      throw ApiError.notFound('Published result not found for this student in the selected exam.');
    }

    const classTotalStudents = await Result.countDocuments({ exam: exam._id });
    const sectionTotalStudents = await Result.countDocuments({
      exam: exam._id,
      section: result.section?._id || result.section
    });

    return {
      exam: {
        _id: exam._id,
        name: exam.name,
        examType: exam.examType,
        academicYear: exam.academicYear,
        class: exam.class,
        startDate: exam.startDate,
        endDate: exam.endDate,
        publishedAt: exam.publishedAt,
        publishedBy: exam.publishedBy
      },
      gradingScale: exam.gradingScale,
      cohortSizes: {
        classTotalStudents,
        sectionTotalStudents
      },
      reportCard: result
    };
  }

  /**
   * Bulk A4 printable report cards payload for an entire section or whole class.
   */
  static async getBulkReportCards(examId, { sectionId } = {}) {
    const exam = await ResultService.assertPublishedExam(examId);
    const filter = {
      exam: exam._id,
      ...(sectionId ? { section: new mongoose.Types.ObjectId(sectionId) } : {})
    };

    const [results, classTotalStudents] = await Promise.all([
      Result.find(filter)
        .populate(
          'student',
          'studentId admissionNumber rollNumber firstName lastName fullName dateOfBirth gender avatar guardian'
        )
        .populate('section', 'name')
        .populate('class', 'name')
        .populate('academicYear', 'name')
        .lean(),
      Result.countDocuments({ exam: exam._id })
    ]);

    // Count cohort size per section
    const sectionCounts = new Map();
    for (const r of results) {
      const k = String(r.section?._id || r.section);
      sectionCounts.set(k, (sectionCounts.get(k) || 0) + 1);
    }

    results.sort((a, b) => {
      const secCmp = String(a.section?.name || '').localeCompare(String(b.section?.name || ''));
      if (secCmp !== 0) return secCmp;
      const rollA = String(a.student?.rollNumber || '');
      const rollB = String(b.student?.rollNumber || '');
      if (rollA && rollB && rollA !== rollB) return rollA.localeCompare(rollB, undefined, { numeric: true });
      return String(a.student?.firstName || '').localeCompare(String(b.student?.firstName || ''));
    });

    return {
      exam: {
        _id: exam._id,
        name: exam.name,
        examType: exam.examType,
        academicYear: exam.academicYear,
        class: exam.class,
        startDate: exam.startDate,
        endDate: exam.endDate,
        publishedAt: exam.publishedAt,
        publishedBy: exam.publishedBy
      },
      gradingScale: exam.gradingScale,
      totalCards: results.length,
      classTotalStudents,
      cards: results.map((r) => ({
        ...r,
        sectionTotalStudents: sectionCounts.get(String(r.section?._id || r.section)) || 0,
        classTotalStudents
      }))
    };
  }
}

export default ResultService;
