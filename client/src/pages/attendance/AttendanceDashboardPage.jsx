import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  UserX,
  Clock,
  UserCheck,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  CalendarCheck,
  Users
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import attendanceService from '../../services/attendanceService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export const AttendanceDashboardPage = () => {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await attendanceService.getStats();
      setStats(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load attendance dashboard metrics';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const statCards = [
    {
      title: "Today's Attendance Rate",
      value: `${stats?.students?.attendanceRateToday ?? 0}%`,
      helper: `${stats?.students?.markedToday ?? 0} of ${stats?.students?.totalActive ?? 0} students marked`,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-100',
      to: '/attendance/students'
    },
    {
      title: 'Absent Today',
      value: stats?.students?.absentToday ?? 0,
      helper: 'Students marked absent',
      icon: UserX,
      color: 'bg-rose-50 text-rose-600',
      border: 'border-rose-100',
      to: '/attendance/students'
    },
    {
      title: 'Late Today',
      value: stats?.students?.lateToday ?? 0,
      helper: `${stats?.students?.halfDayToday ?? 0} half-day today`,
      icon: Clock,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-100',
      to: '/attendance/students'
    },
    {
      title: 'Teachers Present',
      value: `${stats?.teachers?.presentToday ?? 0} / ${stats?.teachers?.totalActive ?? 0}`,
      helper: `${stats?.teachers?.onLeaveToday ?? 0} on leave today`,
      icon: UserCheck,
      color: 'bg-indigo-50 text-indigo-600',
      border: 'border-indigo-100',
      to: '/attendance/teachers'
    },
    {
      title: 'Sections Pending',
      value: stats?.unmarkedSectionsCount ?? 0,
      helper: 'Active sections unmarked today',
      icon: AlertCircle,
      color: 'bg-purple-50 text-purple-600',
      border: 'border-purple-100',
      to: '/attendance/students'
    }
  ];

  const trendData = stats?.last7DaysTrend || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Attendance Dashboard
            </h1>
            {stats?.today?.date && (
              <Badge variant="primary" size="sm">
                IST Date: {stats.today.date}
              </Badge>
            )}
            {stats?.today && (
              <Badge variant={stats.today.isWorkingDay ? 'active' : 'warning'} size="sm" dot>
                {stats.today.isWorkingDay
                  ? 'Working School Day'
                  : stats.today.reason || 'Non-Working Day'}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Daily student and faculty attendance overview, 7-day trend, and pending section registers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStats}
            isLoading={loading}
            icon={RefreshCw}
          >
            Refresh
          </Button>
          <Link to="/attendance/students">
            <Button variant="primary" size="sm" icon={CalendarCheck}>
              Mark Student Attendance
            </Button>
          </Link>
        </div>
      </div>

      {/* Error State Banner */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchStats}>
            Retry
          </Button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className={`bg-white rounded-2xl p-5 border ${card.border} shadow-xs flex flex-col justify-between transition-all hover:shadow-sm group`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500 group-hover:text-slate-800">
                  {card.title}
                </span>
                <div className={`p-2 rounded-xl ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {loading ? (
                    <div className="h-7 w-16 bg-slate-200 rounded animate-pulse" />
                  ) : (
                    card.value
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{card.helper}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Content Grid: 7-Day Chart + Pending Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Last 7 Days Chart */}
        <Card
          className="lg:col-span-2"
          title="Last 7 Days Attendance Trend"
          subtitle="Daily student attendance percentage (%) across marked classes"
        >
          {loading ? (
            <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
          ) : trendData.every((d) => d.totalMarked === 0) ? (
            <div className="h-64 flex flex-col items-center justify-center text-center px-4">
              <CalendarCheck className="w-10 h-10 text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-700">No attendance recorded in the last 7 days</p>
              <p className="text-xs text-slate-400 mt-1">
                Start marking student attendance to visualize daily turnout trends here.
              </p>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      name === 'rate' ? `${value}%` : value,
                      name === 'rate' ? 'Attendance Rate' : name
                    ]}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)'
                    }}
                  />
                  <Bar
                    dataKey="rate"
                    name="rate"
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Unmarked Sections Pending Today */}
        <Card
          title="Pending Sections Today"
          subtitle="Enrolled sections not yet marked today"
          action={
            <Link
              to="/attendance/teachers"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>Teacher Register</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : stats?.unmarkedSectionsToday?.length > 0 ? (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {stats.unmarkedSectionsToday.map((sec) => (
                <div
                  key={sec._id}
                  className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      {sec.className} — Section {sec.name}
                    </p>
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <Users className="w-3 h-3" />
                      {sec.enrolledStudents} active student(s)
                    </p>
                  </div>
                  <Link
                    to={`/attendance/students?section=${sec._id}&date=${stats.today?.date || ''}`}
                  >
                    <Button variant="outline" size="sm">
                      Mark
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-500">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="font-semibold text-slate-700">All active sections marked!</p>
              <p className="text-slate-400 mt-1">No pending section registers for today.</p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default AttendanceDashboardPage;
