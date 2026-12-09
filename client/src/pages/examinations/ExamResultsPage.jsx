import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Search,
  Printer,
  Download,
  FileText,
  RotateCcw
} from 'lucide-react';
import examinationService from '../../services/examinationService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import { downloadCsv } from '../../utils/csvExport';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const ExamResultsPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialExamId = searchParams.get('examId') || '';

  const [classes, setClasses] = useState([]);
  const [allExams, setAllExams] = useState([]);
  const [sections, setSections] = useState([]);

  // Filters
  const [filterClass, setFilterClass] = useState('');
  const [selectedExamId, setSelectedExamId] = useState(initialExamId);
  const [filterSection, setFilterSection] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [sortBy, setSortBy] = useState('rank');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);

  // Results
  const [examInfo, setExamInfo] = useState(null);
  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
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
        const pubExams = exRes.data.exams || [];
        setAllExams(pubExams);
        setSections(secRes.data.sections || []);
        if (!initialExamId && pubExams.length > 0) {
          setSelectedExamId(pubExams[0]._id);
        }
      })
      .catch(() => {});
  }, [initialExamId]);

  const filteredExams = useMemo(() => {
    if (!filterClass) return allExams;
    return allExams.filter((e) => String(e.class?._id || e.class) === filterClass);
  }, [allExams, filterClass]);

  const activeExamObj = useMemo(
    () => allExams.find((e) => e._id === selectedExamId) || examInfo,
    [allExams, selectedExamId, examInfo]
  );

  const examSections = useMemo(() => {
    if (!activeExamObj) return [];
    const clsId = String(activeExamObj.class?._id || activeExamObj.class);
    const yrId = String(activeExamObj.academicYear?._id || activeExamObj.academicYear);
    return sections.filter(
      (s) =>
        String(s.class?._id || s.class) === clsId &&
        String(s.academicYear?._id || s.academicYear) === yrId
    );
  }, [sections, activeExamObj]);

  const fetchResults = useCallback(async () => {
    if (!selectedExamId) {
      setResults([]);
      setExamInfo(null);
      setPagination({ total: 0, totalPages: 1 });
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit: 20, sortBy, sortOrder };
      if (filterSection) params.section = filterSection;
      if (filterStatus) params.resultStatus = filterStatus;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await examinationService.getExamResults(selectedExamId, params);
      setExamInfo(res.data.exam);
      setResults(res.data.results || []);
      setPagination(res.data.pagination || { total: 0, totalPages: 1 });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load published results';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedExamId, page, sortBy, sortOrder, filterSection, filterStatus, debouncedSearch, toast]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const handleClassChange = (clsId) => {
    setFilterClass(clsId);
    setFilterSection('');
    setPage(1);
    const matching = clsId
      ? allExams.filter((e) => String(e.class?._id || e.class) === clsId)
      : allExams;
    const nextExamId = matching[0]?._id || '';
    setSelectedExamId(nextExamId);
    setSearchParams(nextExamId ? { examId: nextExamId } : {});
  };

  const handleReset = () => {
    setFilterClass('');
    setFilterSection('');
    setFilterStatus('');
    setSearchTerm('');
    setSortBy('rank');
    setSortOrder('asc');
    setPage(1);
  };

  const handleExportCsv = () => {
    if (results.length === 0) return;
    const headers = [
      'Class Rank',
      'Section Rank',
      'Student ID',
      'Student Name',
      'Section',
      'Total Obtained',
      'Max Marks',
      'Percentage',
      'Grade',
      'Result Status'
    ];
    const csvRows = results.map((r) => [
      r.rank ?? '-',
      r.sectionRank ?? '-',
      r.student?.studentId || '',
      `${r.student?.firstName || ''} ${r.student?.lastName || ''}`.trim(),
      r.section?.name || '',
      r.totalObtained,
      r.totalMaxMarks,
      `${r.percentage}%`,
      r.grade,
      r.resultStatus
    ]);
    downloadCsv(`exam_results_${(examInfo?.name || 'exam').replace(/\s+/g, '_')}.csv`, headers, csvRows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Exam Results</h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse published result sheets, ranks, grades, and print individual or bulk report cards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedExamId && results.length > 0 && (
            <>
              <Button variant="outline" size="sm" icon={Download} onClick={handleExportCsv}>
                Export CSV
              </Button>
              <Link
                to={`/examinations/report-cards/${selectedExamId}/bulk${
                  filterSection ? `?sectionId=${filterSection}` : ''
                }`}
              >
                <Button variant="primary" size="sm" icon={Printer}>
                  Bulk Print Report Cards
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Class</label>
            <select
              value={filterClass}
              onChange={(e) => handleClassChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Published Exam
            </label>
            <select
              value={selectedExamId}
              onChange={(e) => {
                setSelectedExamId(e.target.value);
                setFilterSection('');
                setPage(1);
                setSearchParams(e.target.value ? { examId: e.target.value } : {});
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select published exam</option>
              {filteredExams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.name} ({ex.class?.name || ''})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Section</label>
            <select
              value={filterSection}
              onChange={(e) => {
                setFilterSection(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Sections</option>
              {examSections.map((s) => (
                <option key={s._id} value={s._id}>
                  Section {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Statuses</option>
              <option value="pass">Pass</option>
              <option value="pass_with_grace">Pass with Grace</option>
              <option value="fail">Fail</option>
              <option value="absent">Absent</option>
              <option value="exempt">Exempt</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <Input
              label="Search Student"
              placeholder="Name or ID..."
              icon={Search}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="lg:col-span-1 flex justify-end">
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchResults}>
            Retry
          </Button>
        </div>
      )}

      {/* Results Table */}
      <Card
        title={examInfo ? `${examInfo.name} — Result Sheet` : 'Published Results'}
        subtitle={
          examInfo
            ? `${examInfo.class?.name || ''} • Academic Year ${examInfo.academicYear?.name || ''}`
            : 'Select a published exam to view results'
        }
        action={
          selectedExamId && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Sort by:</span>
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [sb, so] = e.target.value.split(':');
                  setSortBy(sb);
                  setSortOrder(so);
                }}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700"
              >
                <option value="rank:asc">Rank (Top First)</option>
                <option value="percentage:desc">Percentage (High–Low)</option>
                <option value="totalObtained:desc">Total Marks (High–Low)</option>
                <option value="studentName:asc">Student Name (A–Z)</option>
              </select>
            </div>
          )
        }
      >
        {!selectedExamId ? (
          <div className="py-12 text-center text-xs text-slate-500">
            <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No published exam selected</p>
            <p className="mt-1">Publish exam results from the Exams page to inspect report cards.</p>
          </div>
        ) : loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : results.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            No published results match the current filters.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-3 font-semibold">Class Rank</th>
                    <th className="py-3 px-3 font-semibold">Sec Rank</th>
                    <th className="py-3 px-3 font-semibold">Student</th>
                    <th className="py-3 px-3 font-semibold">Section</th>
                    <th className="py-3 px-3 font-semibold text-right">Total</th>
                    <th className="py-3 px-3 font-semibold text-right">Percentage</th>
                    <th className="py-3 px-3 font-semibold text-center">Grade</th>
                    <th className="py-3 px-3 font-semibold text-center">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Report Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-mono font-bold text-slate-800">
                        {r.rank ? `#${r.rank}` : '-'}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-600">
                        {r.sectionRank ? `#${r.sectionRank}` : '-'}
                      </td>
                      <td className="py-3 px-3">
                        <Link
                          to={`/students/${r.student?._id}`}
                          className="font-semibold text-slate-900 hover:text-brand-600 hover:underline"
                        >
                          {r.student?.firstName} {r.student?.lastName}
                        </Link>
                        <div className="text-[11px] font-mono text-slate-500">
                          {r.student?.studentId}{' '}
                          {r.student?.rollNumber ? `• Roll ${r.student.rollNumber}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-medium text-slate-700">
                        {r.section?.name || '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-medium">
                        {r.totalObtained} / {r.totalMaxMarks}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900">
                        {r.percentage}%
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-brand-700">
                        {r.grade}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant={r.resultStatus} size="sm" dot>
                          {r.resultStatus.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Link to={`/examinations/report-cards/${selectedExamId}/${r.student?._id}`}>
                          <Button variant="outline" size="sm" icon={FileText}>
                            Report Card
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-slate-600 pt-2">
                <span>
                  Page {page} of {pagination.totalPages} ({pagination.total} students)
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};

export default ExamResultsPage;
