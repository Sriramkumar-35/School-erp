import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  ClipboardEdit,
  Award,
  TrendingUp,
  RefreshCw,
  ArrowRight,
  PlusCircle,
  CalendarDays,
  FileSpreadsheet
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
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { formatExamDateDisplay } from '../../utils/examinationHelpers';
import { useToast } from '../../hooks/useToast';

export const ExamDashboardPage = () => {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [recentExams, setRecentExams] = useState([]);
  const [subjectChart, setSubjectChart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const [statsRes, examsRes] = await Promise.all([
        examinationService.getDashboardStats(),
        examinationService.getExams({ limit: 6, sortBy: 'startDate', sortOrder: 'desc' })
      ]);
      const statsData = statsRes.data;
      setStats(statsData);
      setRecentExams(examsRes.data.exams || []);

      if (statsData?.latestPublishedExam?.examId) {
        try {
          const subjRes = await examinationService.getSubjectAnalysis({
            examId: statsData.latestPublishedExam.examId
          });
          setSubjectChart(
            (subjRes.data.subjects || []).map((s) => ({
              name: s.subjectCode || s.subjectName,
              passPct: s.passPercentage,
              avgPct: s.averagePercentage
            }))
          );
        } catch {
          setSubjectChart([]);
        }
      } else {
        setSubjectChart([]);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load examination dashboard';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const statCards = [
    {
      title: 'Upcoming Exams',
      value: stats?.upcomingExams ?? 0,
      helper: `${stats?.ongoingExams ?? 0} ongoing right now`,
      icon: CalendarClock,
      color: 'bg-indigo-50 text-indigo-600',
      border: 'border-indigo-100',
      to: '/examinations/exams'
    },
    {
      title: 'Marks Pending',
      value: stats?.examsWithMarksPending ?? 0,
      helper: 'Unpublished exams awaiting completion',
      icon: ClipboardEdit,
      color: 'bg-amber-50 text-amber-600',
      border: 'border-amber-100',
      to: '/examinations/marks'
    },
    {
      title: 'Published Results',
      value: stats?.publishedResultsCount ?? 0,
      helper: `${stats?.publishedStudentResultsCount ?? 0} student result cards`,
      icon: Award,
      color: 'bg-emerald-50 text-emerald-600',
      border: 'border-emerald-100',
      to: '/examinations/exams'
    },
    {
      title: 'Latest Pass Percentage',
      value: stats?.latestPublishedExam
        ? `${stats.latestPublishedExam.overallPassPercentage}%`
        : 'N/A',
      helper: stats?.latestPublishedExam
        ? `${stats.latestPublishedExam.name} (${stats.latestPublishedExam.className})`
        : 'No published exams yet',
      icon: TrendingUp,
      color: 'bg-brand-50 text-brand-600',
      border: 'border-brand-100',
      to: '/examinations/exams'
    }
  ];

  const fallbackChartData = [
    { name: 'Upcoming', count: stats?.upcomingExams ?? 0 },
    { name: 'Ongoing', count: stats?.ongoingExams ?? 0 },
    { name: 'Marks Pending', count: stats?.examsWithMarksPending ?? 0 },
    { name: 'Published', count: stats?.publishedResultsCount ?? 0 }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Examination Dashboard
            </h1>
            {stats?.currentAcademicYear?.name && (
              <Badge variant="primary" size="sm">
                AY {stats.currentAcademicYear.name}
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Exam schedules, marks completion status, publishing workflow, and latest pass rates
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchDashboard}
            isLoading={loading}
            icon={RefreshCw}
          >
            Refresh
          </Button>
          <Link to="/examinations/marks">
            <Button variant="outline" size="sm" icon={FileSpreadsheet}>
              Enter Marks
            </Button>
          </Link>
          <Link to="/examinations/exams">
            <Button variant="primary" size="sm" icon={PlusCircle}>
              Manage Exams
            </Button>
          </Link>
        </div>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchDashboard}>
            Retry
          </Button>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.title}
            to={card.to}
            className={`group bg-white rounded-2xl p-5 border ${card.border} shadow-xs hover:shadow-md transition-all`}
          >
            <div className="flex items-start justify-between">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-600 transition-colors" />
            </div>
            <p className="text-xs font-semibold text-slate-500 mt-4">{card.title}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {loading ? '...' : card.value}
            </p>
            <p className="text-[11px] text-slate-500 mt-1 truncate">{card.helper}</p>
          </Link>
        ))}
      </div>

      {/* Chart + Recent Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          className="lg:col-span-7"
          title={
            subjectChart.length > 0
              ? `Subject Performance — ${stats?.latestPublishedExam?.name}`
              : 'Examination Pipeline Overview'
          }
          subtitle={
            subjectChart.length > 0
              ? 'Pass percentage and average score across scheduled subjects'
              : 'Current academic year exam status counts'
          }
        >
          <div className="h-72 w-full pt-2">
            {loading ? (
              <div className="h-full bg-slate-100 rounded-xl animate-pulse" />
            ) : subjectChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectChart} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="passPct" name="Pass %" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avgPct" name="Avg Score %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fallbackChartData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      borderColor: '#e2e8f0',
                      fontSize: '12px'
                    }}
                  />
                  <Bar dataKey="count" name="Exams" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card
          className="lg:col-span-5"
          title="Recent & Upcoming Exams"
          subtitle="Quick links to schedules and mark sheets"
          action={
            <Link to="/examinations/exams" className="text-xs font-semibold text-brand-600 hover:underline">
              View All
            </Link>
          }
        >
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : recentExams.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              <CalendarDays className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              No exams created yet. Create an exam to configure subjects and marks.
            </div>
          ) : (
            <div className="space-y-3">
              {recentExams.map((exam) => (
                <div
                  key={exam._id}
                  className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold text-slate-900 truncate">{exam.name}</p>
                      <Badge variant={exam.status} size="sm" dot>
                        {exam.status}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 truncate">
                      {exam.class?.name || '-'} • {formatExamDateDisplay(exam.startDate)} –{' '}
                      {formatExamDateDisplay(exam.endDate)} • {exam.subjectCount || 0} subject(s)
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link to={`/examinations/exams/${exam._id}/schedule`}>
                      <Button variant="outline" size="sm">
                        Schedule
                      </Button>
                    </Link>
                    <Link to={`/examinations/marks?examId=${exam._id}`}>
                      <Button variant="ghost" size="sm">
                        Marks
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default ExamDashboardPage;
