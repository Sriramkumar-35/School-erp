import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Download, RefreshCw, Grid } from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import {
  getTodayISTKey,
  STATUS_SHORT_CODES,
  STATUS_CELL_STYLES
} from '../../utils/attendanceHelpers';
import { downloadCsv } from '../../utils/csvExport';
import { useToast } from '../../hooks/useToast';

const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' }
];

export const MonthlyAttendanceReportPage = () => {
  const toast = useToast();
  const [todayYear, todayMonth] = getTodayISTKey().split('-').map(Number);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [month, setMonth] = useState(String(todayMonth));
  const [year, setYear] = useState(String(todayYear));

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    Promise.all([
      academicsService.getClasses({ limit: 100, status: 'active' }),
      academicsService.getSections({ limit: 100, status: 'active' })
    ])
      .then(([clsRes, secRes]) => {
        const clsList = clsRes.data.classes || [];
        const secList = secRes.data.sections || [];
        setClasses(clsList);
        setSections(secList);
        if (secList.length > 0) {
          setSelectedClass(secList[0].class?._id || secList[0].class || '');
          setSelectedSection(secList[0]._id);
        }
      })
      .catch(() => toast.error('Failed to load classes and sections'));
  }, [toast]);

  const filteredSections = useMemo(() => {
    if (!selectedClass) return sections;
    return sections.filter((s) => String(s.class?._id || s.class) === selectedClass);
  }, [sections, selectedClass]);

  const fetchMonthly = useCallback(async () => {
    if (!selectedSection) {
      setReport(null);
      return;
    }
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await attendanceService.getMonthlyReport({
        section: selectedSection,
        month: Number(month),
        year: Number(year)
      });
      setReport(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load monthly grid report';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedSection, month, year, toast]);

  useEffect(() => {
    fetchMonthly();
  }, [fetchMonthly]);

  const handleClassChange = (classId) => {
    setSelectedClass(classId);
    const matching = sections.filter((s) => !classId || String(s.class?._id || s.class) === classId);
    setSelectedSection(matching[0]?._id || '');
  };

  const handleExportCsv = () => {
    if (!report?.rows?.length) {
      toast.warning('No report rows available to export.');
      return;
    }

    const days = report.days || [];
    const headers = [
      'Roll No',
      'Student ID',
      'Student Name',
      ...days.map((d) => d.date),
      'Present',
      'Absent',
      'Late',
      'Half-Day',
      'Excused',
      'Counted Days',
      'Attendance %'
    ];

    const rows = report.rows.map(({ student, dailyMarks, summary }) => [
      student.rollNumber || '',
      student.studentId,
      `${student.firstName} ${student.lastName}`.trim(),
      ...days.map((d) => {
        const st = dailyMarks[d.date];
        if (st) return STATUS_SHORT_CODES[st] || st;
        return d.isNonWorking ? 'HOL' : '-';
      }),
      summary.present,
      summary.absent,
      summary.late,
      summary.halfDay,
      summary.excused,
      summary.countedDays,
      `${summary.percentage}%`
    ]);

    const secName = `${report.section?.class?.name || 'Class'}-${report.section?.name || 'Sec'}`
      .replace(/\s+/g, '_');
    const filename = `monthly_attendance_${secName}_${year}-${String(month).padStart(2, '0')}.csv`;
    downloadCsv(filename, headers, rows);
    toast.success('Exported monthly report CSV');
  };

  const yearOptions = Array.from({ length: 5 }, (_, i) => String(todayYear - 3 + i));
  const days = report?.days || [];
  const rows = report?.rows || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Monthly Section Report
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Student × day attendance register with totals, percentages, and CSV export
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchMonthly} isLoading={loading}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Download}
            onClick={handleExportCsv}
            disabled={!rows.length || loading}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select
            label="Class / Grade"
            placeholder="All Classes"
            value={selectedClass}
            onChange={(e) => handleClassChange(e.target.value)}
            options={classes.map((c) => ({ value: c._id, label: c.name }))}
          />
          <Select
            label="Section"
            placeholder="Select Section"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            options={filteredSections.map((s) => ({
              value: s._id,
              label: `${s.class?.name || ''} - Sec ${s.name} (${s.academicYear?.name || ''})`
            }))}
          />
          <Select
            label="Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            options={MONTHS}
          />
          <Select
            label="Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            options={yearOptions}
          />
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchMonthly}>
            Retry
          </Button>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {Object.entries(STATUS_SHORT_CODES)
          .filter(([k]) => k !== 'on-leave')
          .map(([status, code]) => (
            <span
              key={status}
              className={`px-2 py-0.5 rounded-md border font-semibold ${STATUS_CELL_STYLES[status]}`}
            >
              {code} = {status}
            </span>
          ))}
        <span className="px-2 py-0.5 rounded-md border border-slate-200 bg-slate-100 text-slate-600 font-semibold">
          Sun / Holiday shaded
        </span>
      </div>

      {/* Matrix Table */}
      <Card
        title={
          report?.section
            ? `${report.section.class?.name || ''} — Section ${report.section.name}`
            : 'Monthly Matrix'
        }
        subtitle={`${MONTHS.find((m) => m.value === month)?.label || month} ${year} • ${rows.length} student(s)`}
      >
        {loading ? (
          <div className="h-56 bg-slate-100 rounded-xl animate-pulse" />
        ) : !selectedSection || rows.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">
            <Grid className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            {selectedSection
              ? 'No active enrolled students found in this section.'
              : 'Select a section to generate the monthly attendance grid.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/80">
                  <th className="py-2.5 px-3 font-semibold sticky left-0 bg-slate-50 z-10 min-w-[170px] border-r border-slate-200">
                    Student
                  </th>
                  {days.map((d) => (
                    <th
                      key={d.date}
                      title={d.holidayName ? `${d.date}: ${d.holidayName}` : d.date}
                      className={`py-2 px-1.5 font-semibold text-center min-w-[30px] ${
                        d.isNonWorking ? 'bg-slate-200/70 text-slate-500' : ''
                      }`}
                    >
                      {d.dayOfMonth}
                    </th>
                  ))}
                  <th className="py-2 px-2 font-semibold text-center text-emerald-700 border-l border-slate-200">
                    P
                  </th>
                  <th className="py-2 px-2 font-semibold text-center text-rose-700">A</th>
                  <th className="py-2 px-2 font-semibold text-center text-amber-700">L</th>
                  <th className="py-2 px-2 font-semibold text-center text-purple-700">HD</th>
                  <th className="py-2 px-2 font-semibold text-center text-indigo-700">E</th>
                  <th className="py-2 px-3 font-semibold text-right">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ student, dailyMarks, summary }) => (
                  <tr key={student._id} className="hover:bg-slate-50/60">
                    <td className="py-2 px-3 sticky left-0 bg-white z-10 border-r border-slate-200">
                      <p className="font-semibold text-slate-900 truncate max-w-[155px]">
                        {student.firstName} {student.lastName}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        {student.rollNumber ? `#${student.rollNumber} • ` : ''}
                        {student.studentId}
                      </p>
                    </td>

                    {days.map((d) => {
                      const status = dailyMarks[d.date];
                      return (
                        <td
                          key={d.date}
                          className={`py-1.5 px-1 text-center ${
                            d.isNonWorking ? 'bg-slate-100/80' : ''
                          }`}
                        >
                          {status ? (
                            <span
                              title={`${d.date}: ${status}`}
                              className={`inline-block px-1.5 py-0.5 rounded border font-bold text-[10px] ${
                                STATUS_CELL_STYLES[status] || ''
                              }`}
                            >
                              {STATUS_SHORT_CODES[status] || status}
                            </span>
                          ) : (
                            <span className="text-slate-300">·</span>
                          )}
                        </td>
                      );
                    })}

                    <td className="py-2 px-2 text-center font-semibold text-emerald-700 border-l border-slate-200">
                      {summary.present}
                    </td>
                    <td className="py-2 px-2 text-center font-semibold text-rose-700">
                      {summary.absent}
                    </td>
                    <td className="py-2 px-2 text-center text-amber-700">{summary.late}</td>
                    <td className="py-2 px-2 text-center text-purple-700">{summary.halfDay}</td>
                    <td className="py-2 px-2 text-center text-indigo-700">{summary.excused}</td>
                    <td className="py-2 px-3 text-right">
                      {summary.countedDays > 0 ? (
                        <Badge
                          variant={summary.percentage >= 75 ? 'present' : 'absent'}
                          size="sm"
                        >
                          {summary.percentage}%
                        </Badge>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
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

export default MonthlyAttendanceReportPage;
