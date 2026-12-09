import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Calendar as CalendarIcon
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import Input from '../common/Input';
import {
  getTodayISTKey,
  STATUS_SHORT_CODES,
  STATUS_CELL_STYLES
} from '../../utils/attendanceHelpers';
import { useToast } from '../../hooks/useToast';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Shared Attendance tab rendered inside StudentDetailPage and TeacherDetailPage.
 */
export const AttendanceProfileTab = ({ entityType = 'student', entityId }) => {
  const toast = useToast();
  const todayKey = getTodayISTKey();
  const [todayYear, todayMonth] = todayKey.split('-').map(Number);

  // Date range filter for summary/history
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Calendar month view state
  const [calYear, setCalYear] = useState(todayYear);
  const [calMonth, setCalMonth] = useState(todayMonth);

  const [summaryData, setSummaryData] = useState(null);
  const [calendarRecords, setCalendarRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calLoading, setCalLoading] = useState(false);

  const isTeacher = entityType === 'teacher';

  const fetchSummary = useCallback(async () => {
    if (!entityId) return;
    try {
      setLoading(true);
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = isTeacher
        ? await attendanceService.getTeacherSummary(entityId, params)
        : await attendanceService.getStudentSummary(entityId, params);

      setSummaryData(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load attendance summary');
    } finally {
      setLoading(false);
    }
  }, [entityId, isTeacher, startDate, endDate, toast]);

  const fetchCalendarMonth = useCallback(async () => {
    if (!entityId) return;
    try {
      setCalLoading(true);
      const paddedMonth = String(calMonth).padStart(2, '0');
      const lastDay = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();
      const monthStart = `${calYear}-${paddedMonth}-01`;
      const monthEnd = `${calYear}-${paddedMonth}-${String(lastDay).padStart(2, '0')}`;

      const params = {
        limit: 50,
        startDate: monthStart,
        endDate: monthEnd,
        ...(isTeacher ? { teacher: entityId } : { student: entityId })
      };

      const res = isTeacher
        ? await attendanceService.getTeacherRecords(params)
        : await attendanceService.getStudentRecords(params);

      setCalendarRecords(res.data?.records || []);
    } catch {
      setCalendarRecords([]);
    } finally {
      setCalLoading(false);
    }
  }, [entityId, isTeacher, calYear, calMonth]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchCalendarMonth();
  }, [fetchCalendarMonth]);

  const recordByDateKey = useMemo(() => {
    const map = new Map();
    calendarRecords.forEach((rec) => {
      const key = String(rec.date).slice(0, 10);
      map.set(key, rec);
    });
    return map;
  }, [calendarRecords]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(calYear, calMonth - 1, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();
    const paddedMonth = String(calMonth).padStart(2, '0');

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ empty: true, key: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${calYear}-${paddedMonth}-${String(day).padStart(2, '0')}`;
      cells.push({
        empty: false,
        day,
        dateKey,
        record: recordByDateKey.get(dateKey) || null
      });
    }
    return cells;
  }, [calYear, calMonth, recordByDateKey]);

  const shiftMonth = (delta) => {
    const d = new Date(Date.UTC(calYear, calMonth - 1 + delta, 1));
    setCalYear(d.getUTCFullYear());
    setCalMonth(d.getUTCMonth() + 1);
  };

  const monthLabel = new Date(Date.UTC(calYear, calMonth - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });

  const summary = summaryData?.summary;
  const pct = summary?.percentage ?? 0;
  const threshold = summaryData?.threshold ?? 75;
  const recentHistory = summaryData?.recentHistory || [];

  const statusCards = [
    { label: 'Present', value: summary?.present ?? 0, tone: 'text-emerald-700 bg-emerald-50 border-emerald-100' },
    { label: 'Absent', value: summary?.absent ?? 0, tone: 'text-rose-700 bg-rose-50 border-rose-100' },
    { label: 'Late', value: summary?.late ?? 0, tone: 'text-amber-700 bg-amber-50 border-amber-100' },
    { label: 'Half-Day', value: summary?.halfDay ?? 0, tone: 'text-purple-700 bg-purple-50 border-purple-100' },
    isTeacher
      ? { label: 'On Leave', value: summary?.onLeave ?? 0, tone: 'text-slate-700 bg-slate-100 border-slate-200' }
      : { label: 'Excused', value: summary?.excused ?? 0, tone: 'text-indigo-700 bg-indigo-50 border-indigo-100' }
  ];

  return (
    <div className="space-y-6">
      {/* Date Range Filter + Overview */}
      <Card
        title="Attendance Summary"
        subtitle="Filter attendance rate and status counts by date range"
        action={
          summary && (
            <Badge
              variant={summary.countedDays === 0 ? 'default' : pct >= threshold ? 'present' : 'absent'}
              size="lg"
            >
              {summary.countedDays === 0 ? 'No Marks Yet' : `${pct}% Attendance`}
            </Badge>
          )
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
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
            <div>
              <Button
                variant="outline"
                size="sm"
                icon={RotateCcw}
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              >
                Reset Range
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-brand-100 bg-brand-50/70">
                <p className="text-slate-500 font-medium">Rate ({summary?.countedDays ?? 0}d)</p>
                <p className="text-xl font-bold text-brand-700 mt-1">{pct}%</p>
              </div>
              {statusCards.map((item) => (
                <div key={item.label} className={`p-3.5 rounded-xl border ${item.tone}`}>
                  <p className="font-medium opacity-80">{item.label}</p>
                  <p className="text-xl font-bold mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Monthly Calendar View */}
      <Card
        title="Monthly Attendance Calendar"
        subtitle="Color-coded daily attendance records for the selected month"
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => shiftMonth(-1)} icon={ChevronLeft}>
              Prev
            </Button>
            <span className="text-xs font-semibold text-slate-800 min-w-[115px] text-center">
              {monthLabel}
            </span>
            <Button variant="outline" size="sm" onClick={() => shiftMonth(1)}>
              <span className="inline-flex items-center gap-1">
                Next
                <ChevronRight className="w-4 h-4" />
              </span>
            </Button>
          </div>
        }
      >
        {calLoading ? (
          <div className="h-56 bg-slate-100 rounded-xl animate-pulse" />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400 uppercase">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell) => {
                if (cell.empty) {
                  return <div key={cell.key} className="h-12 sm:h-14 rounded-xl bg-slate-50/40" />;
                }

                const status = cell.record?.status;
                const chipClass = status
                  ? STATUS_CELL_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200'
                  : 'bg-white text-slate-600 border-slate-100';

                return (
                  <div
                    key={cell.dateKey}
                    title={
                      cell.record
                        ? `${cell.dateKey}: ${cell.record.status}${
                            cell.record.remarks ? ` (${cell.record.remarks})` : ''
                          }`
                        : cell.dateKey
                    }
                    className={`h-12 sm:h-14 rounded-xl border p-1.5 flex flex-col justify-between transition-all ${chipClass}`}
                  >
                    <span className="text-[11px] font-semibold leading-none">{cell.day}</span>
                    {status && (
                      <span className="text-[10px] font-bold tracking-tight self-end">
                        {STATUS_SHORT_CODES[status] || status}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 text-[11px]">
              {Object.entries(STATUS_SHORT_CODES)
                .filter(([key]) => (isTeacher ? key !== 'excused' : key !== 'on-leave'))
                .map(([status, code]) => (
                  <span
                    key={status}
                    className={`px-2 py-0.5 rounded-md border font-medium ${STATUS_CELL_STYLES[status]}`}
                  >
                    {code} = {status}
                  </span>
                ))}
            </div>
          </div>
        )}
      </Card>

      {/* Recent Log List */}
      <Card
        title="Attendance History"
        subtitle={`Latest ${recentHistory.length} attendance entries in selected range`}
      >
        {recentHistory.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            <CalendarIcon className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            No attendance logs recorded for this period.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Date (IST)</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  {isTeacher && <th className="py-2.5 pr-4 font-semibold">Timing</th>}
                  <th className="py-2.5 pr-4 font-semibold">Remarks</th>
                  <th className="py-2.5 font-semibold">Recorded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentHistory.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-mono font-medium text-slate-800">
                      {String(rec.date).slice(0, 10)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge
                        variant={rec.status === 'on-leave' ? 'on-leave' : rec.status}
                        size="sm"
                      >
                        {rec.status}
                      </Badge>
                    </td>
                    {isTeacher && (
                      <td className="py-2.5 pr-4 text-slate-600 font-mono">
                        {rec.checkInTime || rec.checkOutTime
                          ? `${rec.checkInTime || '--:--'} - ${rec.checkOutTime || '--:--'}`
                          : '-'}
                      </td>
                    )}
                    <td className="py-2.5 pr-4 text-slate-600">{rec.remarks || '-'}</td>
                    <td className="py-2.5 text-slate-500">
                      {rec.updatedBy?.name || rec.markedBy?.name || '-'}
                      {rec.auditTrail?.length > 0 && (
                        <span className="ml-1.5 text-[10px] text-amber-600 font-semibold">
                          (Edited)
                        </span>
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

export default AttendanceProfileTab;
