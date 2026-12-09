import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Layers,
  Grid,
  BookOpen,
  GitBranch,
  Clock,
  RefreshCw,
  ArrowRight,
  Users
} from 'lucide-react';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export const AcademicsDashboardPage = () => {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await academicsService.getStats();
      setStats(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load academic statistics');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const statCards = [
    {
      title: 'Academic Years',
      value: stats?.totals?.academicYears ?? 0,
      icon: Calendar,
      color: 'bg-indigo-50 text-indigo-600',
      border: 'border-indigo-100',
      to: '/academics/years'
    },
    {
      title: 'Classes',
      value: stats?.totals?.classes ?? 0,
      icon: Layers,
      color: 'bg-blue-50 text-blue-600',
      border: 'border-blue-100',
      to: '/academics/classes'
    },
    {
      title: 'Sections',
      value: stats?.totals?.sections ?? 0,
      icon: Grid,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-100',
      to: '/academics/classes'
    },
    {
      title: 'Subjects',
      value: stats?.totals?.subjects ?? 0,
      icon: BookOpen,
      color: 'bg-purple-50 text-purple-600',
      border: 'border-purple-100',
      to: '/academics/subjects'
    },
    {
      title: 'Subject Allocations',
      value: stats?.totals?.allocations ?? 0,
      icon: GitBranch,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-100',
      to: '/academics/allocations'
    },
    {
      title: 'Timetable Slots',
      value: stats?.totals?.timetableSlots ?? 0,
      icon: Clock,
      color: 'bg-rose-50 text-rose-600',
      border: 'border-rose-100',
      to: '/academics/timetable'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Academics Overview</h1>
          <p className="text-xs text-slate-500 mt-1">
            School structure, current session, section capacity utilization, and timetable coverage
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
          <Link to="/academics/timetable">
            <Button variant="primary" size="sm" icon={Clock}>
              Open Timetable
            </Button>
          </Link>
        </div>
      </div>

      {/* Current Academic Year Banner */}
      <Card className="bg-gradient-to-r from-brand-50 via-white to-indigo-50/40 border-brand-200/70">
        {loading ? (
          <div className="h-12 bg-slate-100 rounded-xl animate-pulse" />
        ) : stats?.currentAcademicYear ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-600">
                  Active Academic Session
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {stats.currentAcademicYear.name}
                  <span className="text-xs font-normal text-slate-500 ml-2">
                    ({new Date(stats.currentAcademicYear.startDate).toLocaleDateString()} –{' '}
                    {new Date(stats.currentAcademicYear.endDate).toLocaleDateString()})
                  </span>
                </h2>
              </div>
            </div>
            <Link
              to="/academics/years"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>Manage Academic Years</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600">
              No current academic year configured yet. Set up your academic session to begin.
            </p>
            <Link to="/academics/years">
              <Button variant="primary" size="sm">
                Configure Academic Year
              </Button>
            </Link>
          </div>
        )}
      </Card>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className={`bg-white rounded-2xl p-5 border ${card.border} shadow-xs flex flex-col justify-between transition-all hover:shadow-md hover:-translate-y-0.5`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-slate-500">{card.title}</span>
                <div className={`p-2 rounded-xl ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {loading ? (
                  <div className="h-7 w-12 bg-slate-200 rounded animate-pulse" />
                ) : (
                  card.value
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Section Capacity & Enrolled Students */}
      <Card
        title="Section Enrollment & Subject Coverage"
        subtitle={
          stats?.currentAcademicYear
            ? `Student capacity utilization across sections in ${stats.currentAcademicYear.name}`
            : 'Student capacity utilization across configured sections'
        }
        action={
          <Link
            to="/academics/allocations"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-1"
          >
            <span>Manage Allocations</span>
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
        ) : stats?.sectionStudentCounts?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.sectionStudentCounts.map((sec) => {
              const pct = Math.min(Math.round((sec.enrolledStudents / (sec.capacity || 40)) * 100), 100);
              return (
                <div
                  key={sec._id}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {sec.className} – Section {sec.sectionName}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Class Teacher: {sec.classTeacher || 'Unassigned'}
                      </p>
                    </div>
                    <Badge variant={sec.status} dot size="sm">
                      {sec.status}
                    </Badge>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        Students
                      </span>
                      <span className="font-bold text-slate-800">
                        {sec.enrolledStudents} / {sec.capacity}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct >= 90 ? 'bg-rose-500' : 'bg-brand-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Allocated Subjects</span>
                    <span className="font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
                      {sec.allocatedSubjects} subject(s)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-slate-400">
            No sections found for the active academic year yet.
          </div>
        )}
      </Card>
    </div>
  );
};

export default AcademicsDashboardPage;
