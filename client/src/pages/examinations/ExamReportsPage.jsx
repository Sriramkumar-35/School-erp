import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Trophy,
  BarChart3,
  PieChart,
  AlertTriangle,
  Download,
  RefreshCw,
  FileText
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import examinationService from '../../services/examinationService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { downloadCsv } from '../../utils/csvExport';
import { useToast } from '../../hooks/useToast';

export const ExamReportsPage = () => {
  const toast = useToast();

  const [classes, setClasses] = useState([]);
  const [allExams, setAllExams] = useState([]);
  const [sections, setSections] = useState([]);

  const [filterClass, setFilterClass] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [toppersLimit, setToppersLimit] = useState(10);
  const [activeTab, setActiveTab] = useState('toppers');

  // Report data states
  const [summaryData, setSummaryData] = useState(null);
  const [toppers, setToppers] = useState([]);
  const [subjectAnalysis, setSubjectAnalysis] = useState([]);
  const [gradeDist, setGradeDist] = useState([]);
  const [failedStudents, setFailedStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    Promise.all([
      academicsService.getClasses({ limit: 100, status: 'active' }),
      examinationService.getExams({ published: 'true', limit: 100, sortBy: 'startDate', sortOrder: 'desc' }),
      academicsService.getSections({ limit: 100, status: 'active' })
    ])
      .then(([clsRes, exRes, secRes]) => {
        setClasses(clsRes.data.classes || []);
        const pub = exRes.data.exams || [];
        setAllExams(pub);
        setSections(secRes.data.sections || []);
        if (pub.length > 0) setSelectedExamId(pub[0]._id);
      })
      .catch(() => {});
  }, []);

  const filteredExams = useMemo(() => {
    if (!filterClass) return allExams;
    return allExams.filter((e) => String(e.class?._id || e.class) === filterClass);
  }, [allExams, filterClass]);

  const activeExam = useMemo(
    () => allExams.find((e) => e._id === selectedExamId) || null,
    [allExams, selectedExamId]
  );

  const examSections = useMemo(() => {
    if (!activeExam) return [];
    const clsId = String(activeExam.class?._id || activeExam.class);
    const yrId = String(activeExam.academicYear?._id || activeExam.academicYear);
    return sections.filter(
      (s) =>
        String(s.class?._id || s.class) === clsId &&
        String(s.academicYear?._id || s.academicYear) === yrId
    );
  }, [sections, activeExam]);

  const fetchAllReports = useCallback(async () => {
    if (!selectedExamId) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const params = {
        examId: selectedExamId,
        ...(selectedSectionId ? { sectionId: selectedSectionId } : {})
      };

      const [sumRes, topRes, subjRes, gradeRes, failRes] = await Promise.all([
        examinationService.getExamSummary(params),
        examinationService.getToppers({ ...params, limit: toppersLimit }),
        examinationService.getSubjectAnalysis(params),
        examinationService.getGradeDistribution(params),
        examinationService.getFailedStudents(params)
      ]);

      setSummaryData(sumRes.data.summary);
      setToppers(topRes.data.toppers || []);
      setSubjectAnalysis(subjRes.data.subjects || []);
      setGradeDist(gradeRes.data.distribution || []);
      setFailedStudents(failRes.data.failedStudents || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load examination analytics';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedExamId, selectedSectionId, toppersLimit, toast]);

  useEffect(() => {
    fetchAllReports();
  }, [fetchAllReports]);

  const handleClassChange = (clsId) => {
    setFilterClass(clsId);
    setSelectedSectionId('');
    const matching = clsId
      ? allExams.filter((e) => String(e.class?._id || e.class) === clsId)
      : allExams;
    setSelectedExamId(matching[0]?._id || '');
  };

  const handleExportActiveCsv = () => {
    if (!activeExam) return;
    const prefix = `${activeExam.name.replace(/\s+/g, '_')}`;

    if (activeTab === 'toppers') {
      downloadCsv(
        `${prefix}_toppers.csv`,
        ['Rank', 'Class Rank', 'Section Rank', 'Student ID', 'Name', 'Section', 'Total', 'Max Marks', '%', 'Grade'],
        toppers.map((t) => [
          t.rank ?? '-',
          t.classRank ?? '-',
          t.sectionRank ?? '-',
          t.student?.studentId || '',
          `${t.student?.firstName || ''} ${t.student?.lastName || ''}`.trim(),
          t.section?.name || '',
          t.totalObtained,
          t.totalMaxMarks,
          `${t.percentage}%`,
          t.grade
        ])
      );
    } else if (activeTab === 'subjects') {
      downloadCsv(
        `${prefix}_subject_analysis.csv`,
        ['Code', 'Subject', 'Max Marks', 'Pass Marks', 'Appeared', 'Absent', 'Exempt', 'Passed', 'Failed', 'Pass %', 'Avg Marks', 'Highest', 'Lowest'],
        subjectAnalysis.map((s) => [
          s.subjectCode,
          s.subjectName,
          s.maxMarks,
          s.passMarks,
          s.appearedCount,
          s.absentCount,
          s.exemptCount,
          s.passedCount,
          s.failedCount,
          `${s.passPercentage}%`,
          s.averageMarks,
          s.highestMarks,
          s.lowestMarks
        ])
      );
    } else if (activeTab === 'grades') {
      downloadCsv(
        `${prefix}_grade_distribution.csv`,
        ['Grade', 'Min %', 'Max %', 'Students Count', 'Share %', 'Remark'],
        gradeDist.map((g) => [
          g.grade,
          g.minPercent ?? '-',
          g.maxPercent ?? '-',
          g.count,
          `${g.sharePercentage}%`,
          g.remark || ''
        ])
      );
    } else if (activeTab === 'failed') {
      downloadCsv(
        `${prefix}_failed_students.csv`,
        ['Student ID', 'Name', 'Section', 'Total', 'Max Marks', '%', 'Status', 'Failed Subjects'],
        failedStudents.map((f) => [
          f.student?.studentId || '',
          `${f.student?.firstName || ''} ${f.student?.lastName || ''}`.trim(),
          f.section?.name || '',
          f.totalObtained,
          f.totalMaxMarks,
          `${f.percentage}%`,
          f.resultStatus,
          (f.failedSubjects || [])
            .map((fs) => `${fs.subjectCode}: ${fs.isAbsent ? 'AB' : fs.marksObtained}/${fs.passMarks}`)
            .join('; ')
        ])
      );
    }
  };

  const tabs = [
    { id: 'toppers', label: `Toppers (${toppers.length})`, icon: Trophy },
    { id: 'subjects', label: `Subject Analysis (${subjectAnalysis.length})`, icon: BarChart3 },
    { id: 'grades', label: 'Grade Distribution', icon: PieChart },
    { id: 'failed', label: `Failed Students (${failedStudents.length})`, icon: AlertTriangle }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Examination Analytics & Reports
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Rank toppers, subject-wise pass percentages, grade distributions, and remediation lists
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={fetchAllReports}
            isLoading={loading}
            disabled={!selectedExamId}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Download}
            onClick={handleExportActiveCsv}
            disabled={!selectedExamId || loading}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Class</label>
            <select
              value={filterClass}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Published Exam
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => {
                setSelectedExamId(e.target.value);
                setSelectedSectionId('');
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select published exam</option>
              {filteredExams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.name} ({ex.class?.name || ''})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Section</label>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Sections (Class-wide)</option>
              {examSections.map((s) => (
                <option key={s._id} value={s._id}>
                  Section {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Toppers Limit
            </label>
            <select
              value={toppersLimit}
              onChange={(e) => setToppersLimit(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value={5}>Top 5</option>
              <option value={10}>Top 10</option>
              <option value={20}>Top 20</option>
              <option value={50}>Top 50</option>
            </select>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchAllReports}>
            Retry
          </Button>
        </div>
      )}

      {/* Summary KPIs */}
      {selectedExamId && summaryData && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          {[
            { label: 'Total Students', val: summaryData.totalStudents, cls: 'bg-white border-slate-200 text-slate-900' },
            { label: 'Pass Rate', val: `${summaryData.passPercentage}%`, cls: 'bg-emerald-50 border-emerald-200 text-emerald-800' },
            { label: 'Passed', val: summaryData.passedCount, cls: 'bg-white border-slate-200 text-emerald-700' },
            { label: 'Failed / Absent', val: summaryData.failedCount + summaryData.absentCount, cls: 'bg-rose-50 border-rose-200 text-rose-800' },
            { label: 'Average %', val: `${summaryData.averagePercentage}%`, cls: 'bg-indigo-50 border-indigo-200 text-indigo-800' },
            { label: 'Highest %', val: `${summaryData.highestPercentage}%`, cls: 'bg-amber-50 border-amber-200 text-amber-800' }
          ].map((tile) => (
            <div key={tile.label} className={`rounded-2xl p-4 border ${tile.cls}`}>
              <p className="font-semibold opacity-80">{tile.label}</p>
              <p className="text-xl font-bold mt-1">{loading ? '...' : tile.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
                active
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Report Content */}
      {!selectedExamId ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            Select a published exam to inspect analytics reports.
          </div>
        </Card>
      ) : loading ? (
        <Card>
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </Card>
      ) : activeTab === 'toppers' ? (
        <Card title="Exam Toppers" subtitle="Ranked using Standard Competition Ranking (1, 1, 3)">
          {toppers.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No passed toppers found for this selection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-3 font-semibold">Rank</th>
                    <th className="py-3 px-3 font-semibold">Student</th>
                    <th className="py-3 px-3 font-semibold">Section</th>
                    <th className="py-3 px-3 font-semibold text-right">Total</th>
                    <th className="py-3 px-3 font-semibold text-right">Percentage</th>
                    <th className="py-3 px-3 font-semibold text-center">Grade</th>
                    <th className="py-3 px-3 font-semibold text-right">Report Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {toppers.map((t, idx) => (
                    <tr key={`${t.student?._id}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-mono font-bold">
                        <Badge variant={t.rank === 1 ? 'warning' : 'primary'} size="sm">
                          #{t.rank}
                        </Badge>
                      </td>
                      <td className="py-3 px-3">
                        <Link
                          to={`/students/${t.student?._id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 hover:underline"
                        >
                          {t.student?.firstName} {t.student?.lastName}
                        </Link>
                        <div className="text-[11px] font-mono text-slate-500">
                          {t.student?.studentId}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{t.section?.name || '-'}</td>
                      <td className="py-3 px-3 text-right font-mono">
                        {t.totalObtained} / {t.totalMaxMarks}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900">
                        {t.percentage}%
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-brand-700">{t.grade}</td>
                      <td className="py-3 px-3 text-right">
                        <Link to={`/examinations/report-cards/${selectedExamId}/${t.student?._id}`}>
                          <Button variant="outline" size="sm" icon={FileText}>
                            View Card
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : activeTab === 'subjects' ? (
        <div className="space-y-6">
          <Card title="Subject-wise Pass Rate & Average Score">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={subjectAnalysis.map((s) => ({
                    name: s.subjectCode || s.subjectName,
                    passPercentage: s.passPercentage,
                    averagePercentage: s.averagePercentage
                  }))}
                  margin={{ top: 10, right: 16, left: -10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="passPercentage" name="Pass %" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar
                    dataKey="averagePercentage"
                    name="Avg Score %"
                    fill="#6366f1"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Subject Breakdown">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-3 font-semibold">Subject</th>
                    <th className="py-3 px-3 font-semibold text-right">Max / Pass</th>
                    <th className="py-3 px-3 font-semibold text-right">Appeared</th>
                    <th className="py-3 px-3 font-semibold text-right">Absent</th>
                    <th className="py-3 px-3 font-semibold text-right">Exempt</th>
                    <th className="py-3 px-3 font-semibold text-right">Pass %</th>
                    <th className="py-3 px-3 font-semibold text-right">Avg Marks</th>
                    <th className="py-3 px-3 font-semibold text-right">High / Low</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subjectAnalysis.map((s) => (
                    <tr key={s.subjectId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-900">{s.subjectName}</span>{' '}
                        <span className="font-mono text-[11px] text-slate-500">
                          ({s.subjectCode})
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {s.maxMarks} / {s.passMarks}
                      </td>
                      <td className="py-3 px-3 text-right font-mono">{s.appearedCount}</td>
                      <td className="py-3 px-3 text-right font-mono text-rose-600">{s.absentCount}</td>
                      <td className="py-3 px-3 text-right font-mono text-purple-600">{s.exemptCount}</td>
                      <td className="py-3 px-3 text-right font-bold text-emerald-700">
                        {s.passPercentage}%
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold">
                        {s.averageMarks} ({s.averagePercentage}%)
                      </td>
                      <td className="py-3 px-3 text-right font-mono">
                        {s.highestMarks} / {s.lowestMarks}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : activeTab === 'grades' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7" title="Grade Distribution Chart">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeDist} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="grade" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                  <Bar dataKey="count" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="lg:col-span-5" title="Grade Band Breakdown">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Grade</th>
                    <th className="py-2.5 px-3 font-semibold">Range</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Count</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gradeDist.map((g, i) => (
                    <tr key={i}>
                      <td className="py-2.5 px-3 font-bold text-brand-700">{g.grade}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {g.minPercent !== null ? `${g.minPercent}–${g.maxPercent}%` : 'Special'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">{g.count}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{g.sharePercentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        <Card
          title="Failed & Absent Students"
          subtitle="Students needing remedial support or re-examination"
        >
          {failedStudents.length === 0 ? (
            <p className="py-10 text-center text-xs text-emerald-700 font-semibold">
              100% pass rate — no failed or absent students in this selection!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-3 font-semibold">Student</th>
                    <th className="py-3 px-3 font-semibold">Sec</th>
                    <th className="py-3 px-3 font-semibold text-right">Overall</th>
                    <th className="py-3 px-3 font-semibold">Guardian Contact</th>
                    <th className="py-3 px-3 font-semibold">Failed / Absent Subjects</th>
                    <th className="py-3 px-3 font-semibold text-right">Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {failedStudents.map((f) => (
                    <tr key={f.resultId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <Link
                          to={`/students/${f.student?._id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 hover:underline"
                        >
                          {f.student?.firstName} {f.student?.lastName}
                        </Link>
                        <div className="text-[11px] font-mono text-slate-500">
                          {f.student?.studentId}
                        </div>
                      </td>
                      <td className="py-3 px-3">{f.section?.name || '-'}</td>
                      <td className="py-3 px-3 text-right font-mono">
                        {f.totalObtained}/{f.totalMaxMarks} ({f.percentage}%)
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        <div>{f.student?.guardian?.guardianName || '-'}</div>
                        <div className="text-[11px] font-mono">{f.student?.guardian?.phone || ''}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(f.failedSubjects || []).map((fs, i) => (
                            <Badge key={i} variant="fail" size="sm">
                              {fs.subjectCode}:{' '}
                              {fs.isAbsent ? 'AB' : `${fs.marksObtained}/${fs.passMarks} pass`}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link to={`/examinations/report-cards/${selectedExamId}/${f.student?._id}`}>
                          <Button variant="outline" size="sm" icon={FileText}>
                            View
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default ExamReportsPage;
