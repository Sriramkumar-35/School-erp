import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Award, FileText, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import examinationService from '../../services/examinationService';
import Card from '../common/Card';
import Badge from '../common/Badge';
import Button from '../common/Button';
import { formatExamDateDisplay } from '../../utils/examinationHelpers';

/**
 * Exams & Results tab for StudentDetailPage showing longitudinal exam progress & report cards.
 */
export const StudentExamsTab = ({ studentId }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadHistory = useCallback(async () => {
    if (!studentId) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await examinationService.getStudentResultsHistory(studentId);
      setData(res.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to load student examination history');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  if (loading) {
    return (
      <Card title="Exams & Results">
        <div className="space-y-3 py-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  if (errorMsg) {
    return (
      <Card title="Exams & Results">
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={loadHistory}>
            Retry
          </Button>
        </div>
      </Card>
    );
  }

  const results = data?.results || [];
  const summary = data?.summary || {};
  const chartData = results.map((r) => ({
    name: r.exam?.name || 'Exam',
    percentage: r.percentage
  }));

  return (
    <div className="space-y-6">
      {/* KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl bg-white border border-slate-200">
          <p className="text-slate-500 font-semibold">Published Exams</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{summary.totalExams ?? 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
          <p className="text-emerald-700 font-semibold">Exams Passed</p>
          <p className="text-xl font-bold text-emerald-800 mt-1">{summary.passedCount ?? 0}</p>
        </div>
        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200">
          <p className="text-indigo-700 font-semibold">Average Score</p>
          <p className="text-xl font-bold text-indigo-800 mt-1">{summary.averagePercentage ?? 0}%</p>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
          <p className="text-amber-700 font-semibold">Best Percentage</p>
          <p className="text-xl font-bold text-amber-800 mt-1">{summary.bestPercentage ?? 0}%</p>
        </div>
      </div>

      {/* Progress Line Chart */}
      {chartData.length > 0 && (
        <Card title="Exam Percentage Progress" subtitle="Performance trend across published exams">
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="percentage"
                  name="Percentage %"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#4f46e5' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Published Results History */}
      <Card
        title="Published Exam Results"
        subtitle="Click Report Card to view or save A4 PDF"
        action={<TrendingUp className="w-4 h-4 text-slate-400" />}
      >
        {results.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            <Award className="w-9 h-9 text-slate-300 mx-auto mb-2" />
            No published exam results recorded for this student yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-3 font-semibold">Exam</th>
                  <th className="py-3 px-3 font-semibold">Date</th>
                  <th className="py-3 px-3 font-semibold text-right">Total</th>
                  <th className="py-3 px-3 font-semibold text-right">%</th>
                  <th className="py-3 px-3 font-semibold text-center">Grade</th>
                  <th className="py-3 px-3 font-semibold text-center">Rank</th>
                  <th className="py-3 px-3 font-semibold text-center">Status</th>
                  <th className="py-3 px-3 font-semibold text-right">Report Card</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{r.exam?.name || 'Exam'}</p>
                      <p className="text-[11px] text-slate-500">
                        {r.exam?.examType?.name || ''} • {r.class?.name || ''} Sec {r.section?.name || ''}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {formatExamDateDisplay(r.exam?.startDate)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono">
                      {r.totalObtained} / {r.totalMaxMarks}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-slate-900">{r.percentage}%</td>
                    <td className="py-3 px-3 text-center font-bold text-brand-700">{r.grade}</td>
                    <td className="py-3 px-3 text-center font-mono">
                      {r.rank ? `#${r.rank}` : '-'}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge variant={r.resultStatus} size="sm" dot>
                        {r.resultStatus.replace(/_/g, ' ')}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link to={`/examinations/report-cards/${r.exam?._id}/${studentId}`}>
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
        )}
      </Card>
    </div>
  );
};

export default StudentExamsTab;
