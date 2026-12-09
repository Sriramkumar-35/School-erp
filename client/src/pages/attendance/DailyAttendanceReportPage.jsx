import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Printer, RotateCcw, RefreshCw, CalendarCheck } from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import { getTodayISTKey } from '../../utils/attendanceHelpers';
import { useToast } from '../../hooks/useToast';

export const DailyAttendanceReportPage = () => {
  const toast = useToast();
  const todayKey = getTodayISTKey();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  const [academicYears, setAcademicYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    Promise.all([
      academicsService.getAcademicYears({ limit: 100 }),
      academicsService.getClasses({ limit: 100, status: 'active' }),
      academicsService.getSections({ limit: 100, status: 'active' })
    ])
      .then(([yrRes, clsRes, secRes]) => {
        setAcademicYears(yrRes.data.academicYears || []);
        setClasses(clsRes.data.classes || []);
        setSections(secRes.data.sections || []);
      })
      .catch(() => {});
  }, []);

  const filteredSections = useMemo(() => {
    return sections.filter((s) => {
      const matchYear =
        !selectedYear || String(s.academicYear?._id || s.academicYear) === selectedYear;
      const matchClass = !selectedClass || String(s.class?._id || s.class) === selectedClass;
      return matchYear && matchClass;
    });
  }, [sections, selectedYear, selectedClass]);

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { date: selectedDate };
      if (selectedYear) params.academicYear = selectedYear;
      if (selectedClass) params.class = selectedClass;
      if (selectedSection) params.section = selectedSection;

      const res = await attendanceService.getDailyReport(params);
      setReport(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to generate daily attendance report';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedYear, selectedClass, selectedSection, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleReset = () => {
    setSelectedDate(todayKey);
    setSelectedYear('');
    setSelectedClass('');
    setSelectedSection('');
  };

  const overall = report?.overall;
  const rows = report?.sections || [];

  return (
    <div className="space-y-6">
      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Daily Attendance Report
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Section-wise daily attendance breakdown with print-ready summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchReport} isLoading={loading}>
            Refresh
          </Button>
          <Button variant="primary" size="sm" icon={Printer} onClick={() => window.print()}>
            Print Report
          </Button>
        </div>
      </div>

      {/* Print-Only Header */}
      <div className="hidden print:block border-b border-slate-300 pb-3 mb-4">
        <h1 className="text-xl font-bold text-slate-900">EduManage — Daily Attendance Report</h1>
        <p className="text-xs text-slate-600 mt-1">
          Date (IST): {report?.date || selectedDate} • Status:{' '}
          {report?.workingDay?.isWorkingDay ? 'Working Day' : report?.workingDay?.reason || 'Non-Working'}
        </p>
      </div>

      {/* Filters */}
      <Card className="print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <Input
            label="Report Date (IST)"
            type="date"
            max={todayKey}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
          <Select
            label="Academic Year"
            placeholder="All Years"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setSelectedSection('');
            }}
            options={academicYears.map((y) => ({
              value: y._id,
              label: y.isCurrent ? `${y.name} (Current)` : y.name
            }))}
          />
          <Select
            label="Class / Grade"
            placeholder="All Classes"
            value={selectedClass}
            onChange={(e) => {
              setSelectedClass(e.target.value);
              setSelectedSection('');
            }}
            options={classes.map((c) => ({ value: c._id, label: c.name }))}
          />
          <Select
            label="Section"
            placeholder="All Sections"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            options={filteredSections.map((s) => ({
              value: s._id,
              label: `${s.class?.name || ''} - ${s.name}`
            }))}
          />
          <div className="flex justify-end lg:justify-start">
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {/* Working Day Notice */}
      {report?.workingDay && !report.workingDay.isWorkingDay && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
          <strong>Non-working day:</strong> {report.workingDay.reason}
        </div>
      )}

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between print:hidden">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchReport}>
            Retry
          </Button>
        </div>
      )}

      {/* Overall Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Attendance Rate', value: `${overall?.percentage ?? 0}%`, tone: 'border-brand-200 bg-brand-50/60 text-brand-700' },
          { label: 'Present', value: overall?.present ?? 0, tone: 'border-emerald-200 bg-emerald-50/70 text-emerald-700' },
          { label: 'Absent', value: overall?.absent ?? 0, tone: 'border-rose-200 bg-rose-50/70 text-rose-700' },
          { label: 'Late', value: overall?.late ?? 0, tone: 'border-amber-200 bg-amber-50/70 text-amber-700' },
          { label: 'Half-Day', value: overall?.halfDay ?? 0, tone: 'border-purple-200 bg-purple-50/70 text-purple-700' },
          { label: 'Excused', value: overall?.excused ?? 0, tone: 'border-indigo-200 bg-indigo-50/70 text-indigo-700' }
        ].map((card) => (
          <div key={card.label} className={`rounded-2xl p-4 border ${card.tone}`}>
            <p className="text-[11px] font-semibold opacity-80">{card.label}</p>
            <p className="text-xl font-bold mt-1">{loading ? '...' : card.value}</p>
          </div>
        ))}
      </div>

      {/* Section Table */}
      <Card
        title={`Section Breakdown (${rows.length})`}
        subtitle={`Daily attendance register summary for ${report?.date || selectedDate}`}
      >
        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            <CalendarCheck className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            No active sections match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-3 font-semibold">Class & Section</th>
                  <th className="py-3 px-3 font-semibold text-right">Enrolled</th>
                  <th className="py-3 px-3 font-semibold text-right">Marked</th>
                  <th className="py-3 px-3 font-semibold text-right">Present</th>
                  <th className="py-3 px-3 font-semibold text-right">Absent</th>
                  <th className="py-3 px-3 font-semibold text-right">Late</th>
                  <th className="py-3 px-3 font-semibold text-right">Half-Day</th>
                  <th className="py-3 px-3 font-semibold text-right">Excused</th>
                  <th className="py-3 px-3 font-semibold text-right">Rate</th>
                  <th className="py-3 px-3 font-semibold print:hidden text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((sec) => (
                  <tr key={sec.sectionId} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {sec.className} — Section {sec.sectionName}
                      <span className="block text-[11px] font-normal text-slate-400">
                        {sec.academicYearName}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-medium text-slate-700">
                      {sec.enrolledStudents}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Badge variant={sec.isMarked ? 'active' : 'warning'} size="sm">
                        {sec.totalMarked}/{sec.enrolledStudents}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                      {sec.present}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-rose-700">
                      {sec.absent}
                    </td>
                    <td className="py-3 px-3 text-right text-amber-700">{sec.late}</td>
                    <td className="py-3 px-3 text-right text-purple-700">{sec.halfDay}</td>
                    <td className="py-3 px-3 text-right text-indigo-700">{sec.excused}</td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">
                      {sec.countedDays > 0 ? `${sec.percentage}%` : '-'}
                    </td>
                    <td className="py-3 px-3 text-right print:hidden">
                      <Link
                        to={`/attendance/students?section=${sec.sectionId}&date=${report?.date || selectedDate}`}
                        className="text-brand-600 font-semibold hover:underline"
                      >
                        {sec.isMarked ? 'Edit' : 'Mark'}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

export default DailyAttendanceReportPage;
