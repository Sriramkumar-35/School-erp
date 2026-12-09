import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Download, RotateCcw, RefreshCw, ExternalLink } from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import Table from '../../components/common/Table';
import { getTodayISTKey } from '../../utils/attendanceHelpers';
import { downloadCsv } from '../../utils/csvExport';
import { useToast } from '../../hooks/useToast';

export const LowAttendancePage = () => {
  const toast = useToast();
  const todayKey = getTodayISTKey();

  const [threshold, setThreshold] = useState('75');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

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

  const fetchLowAttendance = useCallback(async () => {
    const parsedThreshold = Math.min(100, Math.max(1, Number(threshold) || 75));
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { threshold: parsedThreshold };
      if (selectedYear) params.academicYear = selectedYear;
      if (selectedClass) params.class = selectedClass;
      if (selectedSection) params.section = selectedSection;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await attendanceService.getLowAttendance(params);
      setReport(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load low-attendance report';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [threshold, selectedYear, selectedClass, selectedSection, startDate, endDate, toast]);

  useEffect(() => {
    fetchLowAttendance();
  }, [fetchLowAttendance]);

  const handleReset = () => {
    setThreshold('75');
    setSelectedYear('');
    setSelectedClass('');
    setSelectedSection('');
    setStartDate('');
    setEndDate('');
  };

  const handleExportCsv = () => {
    const list = report?.students || [];
    if (!list.length) {
      toast.warning('No students below threshold to export.');
      return;
    }

    const headers = [
      'Student ID',
      'Name',
      'Class',
      'Section',
      'Counted Days',
      'Present',
      'Absent',
      'Late',
      'Half-Day',
      'Attendance %',
      'Guardian Phone',
      'Guardian Email'
    ];
    const rows = list.map(({ student, summary }) => [
      student.studentId,
      `${student.firstName} ${student.lastName}`.trim(),
      student.classRef?.name || '',
      student.sectionRef?.name || '',
      summary.countedDays,
      summary.present,
      summary.absent,
      summary.late,
      summary.halfDay,
      `${summary.percentage}%`,
      student.guardian?.phone || '',
      student.guardian?.email || ''
    ]);
    downloadCsv(`low_attendance_below_${report.threshold}pct.csv`, headers, rows);
    toast.success('Low-attendance CSV exported');
  };

  const columns = [
    {
      header: 'Student',
      accessor: 'student',
      render: (row) => (
        <div className="text-xs">
          <Link
            to={`/students/${row.student._id}`}
            className="font-semibold text-slate-900 hover:text-brand-600 inline-flex items-center gap-1"
          >
            <span>
              {row.student.firstName} {row.student.lastName}
            </span>
            <ExternalLink className="w-3 h-3" />
          </Link>
          <p className="text-[11px] font-mono text-slate-400">
            {row.student.studentId}
            {row.student.rollNumber ? ` • Roll #${row.student.rollNumber}` : ''}
          </p>
        </div>
      )
    },
    {
      header: 'Class & Section',
      accessor: 'class',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">
          {row.student.classRef?.name || '-'} — Sec {row.student.sectionRef?.name || '-'}
        </span>
      )
    },
    {
      header: 'Present / Days',
      accessor: 'days',
      render: (row) => (
        <span className="text-xs text-slate-700">
          {row.summary.weightedPresent} / {row.summary.countedDays}
        </span>
      )
    },
    {
      header: 'Absent',
      accessor: 'absent',
      render: (row) => (
        <span className="text-xs font-semibold text-rose-700">{row.summary.absent}</span>
      )
    },
    {
      header: 'Attendance %',
      accessor: 'percentage',
      render: (row) => (
        <Badge variant="absent" size="sm">
          {row.summary.percentage}%
        </Badge>
      )
    },
    {
      header: 'Guardian Contact',
      accessor: 'guardian',
      render: (row) => (
        <div className="text-xs text-slate-600">
          <p className="font-medium">{row.student.guardian?.guardianName || '-'}</p>
          <p className="text-[11px] text-slate-400">
            {row.student.guardian?.phone || '-'}
            {row.student.guardian?.email ? ` • ${row.student.guardian.email}` : ''}
          </p>
        </div>
      )
    }
  ];

  const flaggedStudents = report?.students || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Low Attendance Alerts
            </h1>
            {report && (
              <Badge variant={flaggedStudents.length > 0 ? 'absent' : 'present'} size="sm">
                {flaggedStudents.length} below {report.threshold}%
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Identify students falling below the configured attendance threshold across classes or date ranges
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchLowAttendance} isLoading={loading}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Download}
            onClick={handleExportCsv}
            disabled={!flaggedStudents.length || loading}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <Input
            label="Threshold (%)"
            type="number"
            min={1}
            max={100}
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
          />
          <Select
            label="Academic Year"
            placeholder="All Years"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setSelectedSection('');
            }}
            options={academicYears.map((y) => ({ value: y._id, label: y.name }))}
          />
          <Select
            label="Class"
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
          <Input
            label="From Date"
            type="date"
            max={todayKey}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="To Date"
            type="date"
            max={todayKey}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Quick Threshold:</span>
            {['60', '75', '85'].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setThreshold(val)}
                className={`px-2.5 py-1 rounded-lg font-semibold border transition-all ${
                  threshold === val
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                &lt; {val}%
              </button>
            ))}
          </div>
          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
            Reset Filters
          </Button>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchLowAttendance}>
            Retry
          </Button>
        </div>
      )}

      {report && (
        <div className="text-xs text-slate-500 flex items-center gap-2 px-1">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          <span>
            Showing students with marked attendance below <strong>{report.threshold}%</strong> between{' '}
            <strong>{report.startDate}</strong> and <strong>{report.endDate}</strong>.
          </span>
        </div>
      )}

      <Table
        columns={columns}
        data={flaggedStudents}
        isLoading={loading}
        emptyMessage="Great news! No students are below this attendance threshold for the selected range."
      />
    </div>
  );
};

export default LowAttendancePage;
