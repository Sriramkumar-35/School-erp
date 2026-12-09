import React from 'react';
import { GraduationCap } from 'lucide-react';
import { formatExamDateDisplay } from '../../utils/examinationHelpers';

/**
 * Reusable print-ready A4 Report Card sheet shared by single & bulk report card pages.
 */
export const ReportCardSheet = ({
  exam,
  gradingScale,
  reportCard,
  cohortSizes = {},
  pageBreak = false
}) => {
  if (!reportCard) return null;

  const student = reportCard.student || {};
  const section = reportCard.section || {};
  const className = reportCard.class?.name || exam?.class?.name || '-';
  const academicYearName = reportCard.academicYear?.name || exam?.academicYear?.name || '-';
  const attendance = reportCard.attendanceSnapshot || {};
  const bands = [...(gradingScale?.bands || [])].sort((a, b) => b.minPercent - a.minPercent);

  const sectionTotal =
    cohortSizes.sectionTotalStudents ?? reportCard.sectionTotalStudents ?? '-';
  const classTotal = cohortSizes.classTotalStudents ?? reportCard.classTotalStudents ?? '-';

  const statusLabelMap = {
    pass: 'PASS',
    pass_with_grace: 'PASS (WITH GRACE)',
    fail: 'FAIL',
    absent: 'ABSENT',
    exempt: 'EXEMPT'
  };

  return (
    <div
      className={`report-card-sheet bg-white rounded-2xl border border-slate-300 shadow-sm p-6 sm:p-8 print:p-5 print:rounded-none max-w-[210mm] mx-auto text-slate-900 ${
        pageBreak ? 'report-card-page-break' : ''
      }`}
    >
      {/* School Header Area */}
      <div className="border-b-2 border-slate-800 pb-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight uppercase text-slate-900">
              EduManage Public School
            </h2>
            <p className="text-[11px] text-slate-600 font-medium">
              Official Academic Progress & Examination Report Card
            </p>
          </div>
        </div>

        <div className="sm:text-right text-xs space-y-0.5">
          <p className="font-bold text-slate-900 uppercase">{exam?.name || 'Examination'}</p>
          <p className="text-slate-600">
            {exam?.examType?.name ? `${exam.examType.name} • ` : ''}Academic Year {academicYearName}
          </p>
          <p className="text-[11px] text-slate-500">
            Published: {formatExamDateDisplay(exam?.publishedAt || reportCard.publishedAt)}
          </p>
        </div>
      </div>

      {/* Student Details Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs mb-5">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Student Name
          </span>
          <span className="font-bold text-slate-900 text-sm">
            {student.firstName} {student.lastName}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Student ID / Admission No
          </span>
          <span className="font-mono font-semibold text-slate-800">
            {student.studentId || '-'} / {student.admissionNumber || '-'}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Class & Section
          </span>
          <span className="font-semibold text-slate-800">
            {className} — Sec {section.name || '-'}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Roll Number
          </span>
          <span className="font-semibold text-slate-800">{student.rollNumber || '-'}</span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Guardian Name
          </span>
          <span className="font-medium text-slate-800">
            {student.guardian?.guardianName || '-'}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Date of Birth
          </span>
          <span className="font-medium text-slate-800">
            {student.dateOfBirth ? formatExamDateDisplay(student.dateOfBirth) : '-'}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Attendance (Phase 4)
          </span>
          <span className="font-semibold text-slate-800">
            {attendance.countedDays > 0
              ? `${attendance.percentage}% (${attendance.weightedPresent}/${attendance.countedDays} days)`
              : 'No attendance marked'}
          </span>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
            Exam Dates
          </span>
          <span className="font-medium text-slate-800">
            {formatExamDateDisplay(exam?.startDate)} – {formatExamDateDisplay(exam?.endDate)}
          </span>
        </div>
      </div>

      {/* Subject-wise Marks Table */}
      <div className="border border-slate-300 rounded-xl overflow-hidden mb-5">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
              <th className="py-2.5 px-3 font-bold">Subject</th>
              <th className="py-2.5 px-3 font-bold text-right">Max</th>
              <th className="py-2.5 px-3 font-bold text-right">Pass</th>
              <th className="py-2.5 px-3 font-bold text-right">Obtained</th>
              <th className="py-2.5 px-3 font-bold text-right">%</th>
              <th className="py-2.5 px-3 font-bold text-center">Grade</th>
              <th className="py-2.5 px-3 font-bold text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {(reportCard.subjectResults || []).map((sr, idx) => (
              <tr key={idx}>
                <td className="py-2 px-3">
                  <span className="font-semibold text-slate-900">{sr.subjectName}</span>{' '}
                  <span className="font-mono text-[10px] text-slate-500">({sr.subjectCode})</span>
                </td>
                <td className="py-2 px-3 text-right font-mono">{sr.maxMarks}</td>
                <td className="py-2 px-3 text-right font-mono text-slate-500">{sr.passMarks}</td>
                <td className="py-2 px-3 text-right font-mono font-semibold">
                  {sr.isAbsent
                    ? 'AB'
                    : sr.isExempt
                      ? 'EX'
                      : sr.graceMarks > 0
                        ? `${sr.finalMarks} (${sr.rawMarks}+${sr.graceMarks})`
                        : sr.finalMarks}
                </td>
                <td className="py-2 px-3 text-right font-mono">
                  {sr.isExempt ? '-' : `${sr.percentage}%`}
                </td>
                <td className="py-2 px-3 text-center font-bold">{sr.grade}</td>
                <td className="py-2 px-3 text-center">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      sr.status === 'pass' || sr.status === 'pass_with_grace'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : sr.status === 'exempt'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {sr.status.replace(/_/g, ' ')}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
              <td className="py-2.5 px-3">Grand Total (Non-Exempt Subjects)</td>
              <td className="py-2.5 px-3 text-right font-mono">{reportCard.totalMaxMarks}</td>
              <td className="py-2.5 px-3 text-right font-mono">-</td>
              <td className="py-2.5 px-3 text-right font-mono">{reportCard.totalObtained}</td>
              <td className="py-2.5 px-3 text-right font-mono">{reportCard.percentage}%</td>
              <td className="py-2.5 px-3 text-center">{reportCard.grade}</td>
              <td className="py-2.5 px-3 text-center">
                {statusLabelMap[reportCard.resultStatus] || reportCard.resultStatus}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Overall Result & Standing Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5 text-xs">
        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
          <span className="text-[10px] uppercase text-slate-500 font-semibold block">Total</span>
          <span className="text-sm font-bold text-slate-900">
            {reportCard.totalObtained} / {reportCard.totalMaxMarks}
          </span>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
          <span className="text-[10px] uppercase text-slate-500 font-semibold block">
            Percentage
          </span>
          <span className="text-sm font-bold text-slate-900">{reportCard.percentage}%</span>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
          <span className="text-[10px] uppercase text-slate-500 font-semibold block">
            Grade & Point
          </span>
          <span className="text-sm font-bold text-slate-900">
            {reportCard.grade} ({reportCard.gradePoint ?? 0})
          </span>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
          <span className="text-[10px] uppercase text-slate-500 font-semibold block">Rank</span>
          <span className="text-sm font-bold text-slate-900">
            {reportCard.rank ? `Class #${reportCard.rank}/${classTotal}` : 'Not Ranked'}
            {reportCard.sectionRank ? ` (Sec #${reportCard.sectionRank}/${sectionTotal})` : ''}
          </span>
        </div>
        <div
          className={`p-3 rounded-xl border ${
            reportCard.isPassed
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <span className="text-[10px] uppercase font-semibold block opacity-80">Final Result</span>
          <span className="text-sm font-extrabold">
            {statusLabelMap[reportCard.resultStatus] || (reportCard.isPassed ? 'PASS' : 'FAIL')}
          </span>
        </div>
      </div>

      {/* Remarks & Grading Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 text-xs">
        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
          <p className="font-bold text-slate-800 mb-1">Remarks</p>
          <p className="text-slate-700">
            Overall Assessment: <strong>{reportCard.overallRemark || '-'}</strong>
          </p>
          {attendance.countedDays > 0 && attendance.percentage < (attendance.threshold || 75) && (
            <p className="text-amber-700 mt-1 text-[11px]">
              Note: Attendance ({attendance.percentage}%) is below the {attendance.threshold || 75}%
              recommended minimum.
            </p>
          )}
        </div>

        {bands.length > 0 && (
          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70">
            <p className="font-bold text-slate-800 mb-1">
              Grading Scale ({gradingScale?.name || 'Standard'})
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-600">
              {bands.map((b, i) => (
                <span key={i}>
                  <strong>{b.grade}</strong>: {b.minPercent}–{b.maxPercent}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Signature Placeholders */}
      <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 text-center text-[11px] text-slate-600">
        <div>
          <div className="h-8 border-b border-slate-400 mb-1.5 mx-4" />
          <p className="font-semibold text-slate-800">Class Teacher</p>
        </div>
        <div>
          <div className="h-8 border-b border-slate-400 mb-1.5 mx-4" />
          <p className="font-semibold text-slate-800">Examination Controller</p>
        </div>
        <div>
          <div className="h-8 border-b border-slate-400 mb-1.5 mx-4" />
          <p className="font-semibold text-slate-800">Principal / Parent Sign</p>
        </div>
      </div>
    </div>
  );
};

export default ReportCardSheet;
