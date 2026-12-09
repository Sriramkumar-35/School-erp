import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Clock,
  UserX,
  UserMinus,
  Archive,
  ArrowRight,
  RefreshCw,
  PlusCircle,
  Briefcase
} from 'lucide-react';
import teacherService from '../../services/teacherService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export const TeacherDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [acadStats, setAcadStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [res, acadRes] = await Promise.all([
        teacherService.getDashboardStats(),
        academicsService.getStats().catch(() => null)
      ]);
      setStats(res.data);
      setAcadStats(acadRes?.data || null);
    } catch (err) {
      toast.error('Failed to load teacher dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Teachers',
      value: stats?.totals?.all ?? 0,
      icon: Users,
      color: 'bg-indigo-50 text-indigo-600',
      border: 'border-indigo-100'
    },
    {
      title: 'Active',
      value: stats?.totals?.active ?? 0,
      icon: UserCheck,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-100'
    },
    {
      title: 'On Leave',
      value: stats?.totals?.onLeave ?? 0,
      icon: Clock,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-100'
    },
    {
      title: 'Inactive',
      value: stats?.totals?.inactive ?? 0,
      icon: UserX,
      color: 'bg-slate-100 text-slate-600',
      border: 'border-slate-200'
    },
    {
      title: 'Recently Joined',
      value: stats?.recentlyJoined?.length ?? 0,
      icon: UserMinus,
      color: 'bg-purple-50 text-purple-600',
      border: 'border-purple-100'
    },
    {
      title: 'Archived',
      value: stats?.totals?.archived ?? 0,
      icon: Archive,
      color: 'bg-rose-50 text-rose-600',
      border: 'border-rose-100'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Teacher Overview</h1>
            {acadStats?.currentAcademicYear && (
              <Badge variant="primary" size="sm">
                Session: {acadStats.currentAcademicYear.name}
              </Badge>
            )}
            {typeof acadStats?.totals?.allocations === 'number' && (
              <Badge variant="success" size="sm">
                {acadStats.totals.allocations} Subject Allocations
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Faculty metrics, department distribution, employment breakdown, and recent onboardings
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchStats}
            isLoading={loading}
            icon={RefreshCw}
          >
            Refresh Data
          </Button>
          <Link to="/teachers/new">
            <Button variant="primary" size="sm" icon={PlusCircle}>
              Add New Teacher
            </Button>
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`bg-white rounded-2xl p-5 border ${card.border} shadow-xs flex flex-col justify-between transition-all hover:shadow-sm`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{card.title}</span>
                <div className={`p-2 rounded-xl ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {loading ? (
                  <div className="h-7 w-14 bg-slate-200 rounded animate-pulse" />
                ) : (
                  card.value
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Department Distribution & Employment Type Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="lg:col-span-2"
          title="Department Distribution"
          subtitle="Active teaching staff grouped by academic department"
        >
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : stats?.departmentDistribution?.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats.departmentDistribution.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {item.department}
                      </p>
                      <p className="text-[11px] text-slate-500">Department</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200/60 shadow-xs">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400 py-6 text-center">
              No department data yet. Add teachers to view distribution.
            </p>
          )}
        </Card>

        <Card
          title="Employment Type & Gender"
          subtitle="Contract types and faculty demographics"
        >
          {loading ? (
            <div className="h-32 bg-slate-100 rounded-lg animate-pulse" />
          ) : (
            <div className="space-y-5 pt-1">
              <div className="space-y-3">
                {[
                  {
                    label: 'Full-Time',
                    count: stats?.employmentTypeBreakdown?.['full-time'] || 0,
                    color: 'bg-brand-600'
                  },
                  {
                    label: 'Part-Time',
                    count: stats?.employmentTypeBreakdown?.['part-time'] || 0,
                    color: 'bg-purple-500'
                  },
                  {
                    label: 'Contract',
                    count: stats?.employmentTypeBreakdown?.contract || 0,
                    color: 'bg-amber-500'
                  }
                ].map((item) => {
                  const total = stats?.totals?.all || 1;
                  const pct = Math.round((item.count / total) * 100) || 0;
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-700">{item.label}</span>
                        <span className="text-slate-500">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl bg-blue-50/70">
                  <p className="text-[11px] text-slate-500 font-medium">Male</p>
                  <p className="text-sm font-bold text-slate-900">{stats?.genderRatio?.Male || 0}</p>
                </div>
                <div className="p-2 rounded-xl bg-rose-50/70">
                  <p className="text-[11px] text-slate-500 font-medium">Female</p>
                  <p className="text-sm font-bold text-slate-900">{stats?.genderRatio?.Female || 0}</p>
                </div>
                <div className="p-2 rounded-xl bg-amber-50/70">
                  <p className="text-[11px] text-slate-500 font-medium">Other</p>
                  <p className="text-sm font-bold text-slate-900">{stats?.genderRatio?.Other || 0}</p>
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Recently Joined Teachers */}
      <Card
        title="Recently Joined Faculty"
        subtitle="Latest 5 onboarded teaching staff members"
        action={
          <Link
            to="/teachers"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>View Full Directory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      >
        <div className="overflow-x-auto -mx-6 -my-2">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase border-y border-slate-100">
              <tr>
                <th className="px-6 py-3">Teacher</th>
                <th className="px-6 py-3">Teacher ID</th>
                <th className="px-6 py-3">Employee ID</th>
                <th className="px-6 py-3">Department & Role</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats?.recentlyJoined?.length > 0 ? (
                stats.recentlyJoined.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {t.firstName} {t.lastName}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-brand-600 font-semibold">
                      {t.teacherId}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">{t.employeeId}</td>
                    <td className="px-6 py-3.5 text-xs">
                      <span className="font-medium text-slate-800">{t.department}</span>
                      <span className="text-slate-400"> • {t.designation}</span>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={t.employmentType} size="sm">
                        {t.employmentType}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={t.status} dot size="sm">
                        {t.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        to={`/teachers/${t._id}`}
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                      >
                        Profile →
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-8 text-center text-xs text-slate-400">
                    No teachers onboarded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default TeacherDashboardPage;
