import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  UserMinus,
  Archive,
  ArrowRight,
  RefreshCw,
  PlusCircle,
  GraduationCap
} from 'lucide-react';
import studentService from '../../services/studentService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { useToast } from '../../hooks/useToast';

export const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [currentYear, setCurrentYear] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const fetchStats = async () => {
    try {
      setLoading(true);
      const [studentRes, acadRes] = await Promise.all([
        studentService.getDashboardStats(),
        academicsService.getStats().catch(() => null)
      ]);
      setStats(studentRes.data);
      setCurrentYear(acadRes?.data?.currentAcademicYear || null);
    } catch (err) {
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    {
      title: 'Total Enrolled',
      value: stats?.totals?.all ?? 0,
      icon: Users,
      color: 'bg-indigo-50 text-indigo-600',
      border: 'border-indigo-100'
    },
    {
      title: 'Active Students',
      value: stats?.totals?.active ?? 0,
      icon: UserCheck,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-100'
    },
    {
      title: 'Inactive / On Leave',
      value: stats?.totals?.inactive ?? 0,
      icon: UserX,
      color: 'bg-slate-100 text-slate-600',
      border: 'border-slate-200'
    },
    {
      title: 'Transferred',
      value: stats?.totals?.transferred ?? 0,
      icon: UserMinus,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-100'
    },
    {
      title: 'Archived Records',
      value: stats?.totals?.archived ?? 0,
      icon: Archive,
      color: 'bg-rose-50 text-rose-600',
      border: 'border-rose-100'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Student Overview</h1>
            {currentYear && (
              <Badge variant="primary" size="sm">
                Session: {currentYear.name}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real-time enrollment statistics, class distribution, and quick actions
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
          <Link to="/students/new">
            <Button variant="primary" size="sm" icon={PlusCircle}>
              Enroll New Student
            </Button>
          </Link>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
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
                  <div className="h-7 w-16 bg-slate-200 rounded animate-pulse" />
                ) : (
                  card.value
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Middle Row: Class Distribution & Gender Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Class/Section Distribution */}
        <Card
          className="lg:col-span-2"
          title="Class & Section Distribution"
          subtitle="Active student counts grouped by grade and section"
        >
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 bg-slate-100 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : stats?.classSectionDistribution?.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {stats.classSectionDistribution.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
                      {item.section}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800">{item.grade}</p>
                      <p className="text-[11px] text-slate-500">Section {item.section}</p>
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
              No class distribution data yet. Enroll students to see breakdown.
            </p>
          )}
        </Card>

        {/* Gender Breakdown */}
        <Card
          title="Gender Demographics"
          subtitle="Breakdown of enrolled student population"
        >
          {loading ? (
            <div className="h-32 bg-slate-100 rounded-lg animate-pulse" />
          ) : (
            <div className="space-y-4 pt-2">
              {[
                { label: 'Male', count: stats?.genderRatio?.Male || 0, color: 'bg-blue-500' },
                { label: 'Female', count: stats?.genderRatio?.Female || 0, color: 'bg-rose-500' },
                { label: 'Other', count: stats?.genderRatio?.Other || 0, color: 'bg-amber-500' }
              ].map((item) => {
                const total = stats?.totals?.all || 1;
                const percentage = Math.round((item.count / total) * 100) || 0;

                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">{item.label}</span>
                      <span className="text-slate-500">
                        {item.count} ({percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all duration-500`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recently Admitted Students Table */}
      <Card
        title="Recently Enrolled Students"
        subtitle="Last 5 admissions to the institution"
        action={
          <Link
            to="/students"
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
                <th className="px-6 py-3">Student</th>
                <th className="px-6 py-3">Student ID</th>
                <th className="px-6 py-3">Admission No</th>
                <th className="px-6 py-3">Class & Sec</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats?.recentlyAdmitted?.length > 0 ? (
                stats.recentlyAdmitted.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {st.firstName} {st.lastName}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-brand-600 font-semibold">
                      {st.studentId}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-500">{st.admissionNumber}</td>
                    <td className="px-6 py-3.5 text-xs">
                      {st.classRef?.name || st.grade || '-'} - {st.sectionRef?.name || st.section || '-'}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={st.status} dot size="sm">
                        {st.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Link
                        to={`/students/${st._id}`}
                        className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                      >
                        Profile →
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-xs text-slate-400">
                    No recent admissions recorded.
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

export default DashboardPage;
