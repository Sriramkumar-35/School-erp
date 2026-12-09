import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import examinationService from '../../services/examinationService';
import Button from '../../components/common/Button';
import ReportCardSheet from '../../components/examinations/ReportCardSheet';
import { useToast } from '../../hooks/useToast';

export const ReportCardPage = () => {
  const { examId, studentId } = useParams();
  const toast = useToast();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const loadReportCard = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await examinationService.getSingleReportCard(examId, studentId);
      setPayload(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load student report card';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [examId, studentId, toast]);

  useEffect(() => {
    loadReportCard();
  }, [loadReportCard]);

  return (
    <div className="space-y-6">
      {/* Screen Toolbar (Hidden when printing A4 PDF) */}
      <div className="flex flex-wrap items-center justify-between gap-3 max-w-[210mm] mx-auto print:hidden">
        <div className="flex items-center gap-3">
          <Link to={`/examinations/results?examId=${examId}`}>
            <Button variant="outline" size="sm" icon={ArrowLeft}>
              Back to Results
            </Button>
          </Link>
          <Link
            to={`/students/${studentId}`}
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            View Student Profile
          </Link>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Printer}
          disabled={loading || !payload}
          onClick={() => window.print()}
        >
          Print / Save as A4 PDF
        </Button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs max-w-[210mm] mx-auto print:hidden">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="h-[520px] max-w-[210mm] mx-auto bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : payload ? (
        <ReportCardSheet
          exam={payload.exam}
          gradingScale={payload.gradingScale}
          reportCard={payload.reportCard}
          cohortSizes={payload.cohortSizes}
        />
      ) : null}
    </div>
  );
};

export default ReportCardPage;
