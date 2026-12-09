import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import examinationService from '../../services/examinationService';
import academicsService from '../../services/academicsService';
import Button from '../../components/common/Button';
import ReportCardSheet from '../../components/examinations/ReportCardSheet';
import { useToast } from '../../hooks/useToast';

export const BulkReportCardsPage = () => {
  const { examId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [sectionId, setSectionId] = useState(searchParams.get('sectionId') || '');
  const [sections, setSections] = useState([]);
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    academicsService
      .getSections({ limit: 100, status: 'active' })
      .then((res) => setSections(res.data.sections || []))
      .catch(() => {});
  }, []);

  const loadBulkCards = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = {};
      if (sectionId) params.sectionId = sectionId;
      const res = await examinationService.getBulkReportCards(examId, params);
      setPayload(res.data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load bulk report cards';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [examId, sectionId, toast]);

  useEffect(() => {
    loadBulkCards();
  }, [loadBulkCards]);

  const examSections = useMemo(() => {
    if (!payload?.exam) return [];
    const clsId = String(payload.exam.class?._id || payload.exam.class);
    const yrId = String(payload.exam.academicYear?._id || payload.exam.academicYear);
    return sections.filter(
      (s) =>
        String(s.class?._id || s.class) === clsId &&
        String(s.academicYear?._id || s.academicYear) === yrId
    );
  }, [sections, payload]);

  const handleSectionFilter = (newSecId) => {
    setSectionId(newSecId);
    setSearchParams(newSecId ? { sectionId: newSecId } : {});
  };

  const cards = payload?.cards || [];

  return (
    <div className="space-y-6">
      {/* Print Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 max-w-[210mm] mx-auto bg-white p-4 rounded-2xl border border-slate-200 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={`/examinations/results?examId=${examId}`}>
            <Button variant="outline" size="sm" icon={ArrowLeft}>
              Back to Results
            </Button>
          </Link>

          <select
            value={sectionId}
            onChange={(e) => handleSectionFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="">All Sections ({payload?.totalCards ?? 0} cards)</option>
            {examSections.map((s) => (
              <option key={s._id} value={s._id}>
                Section {s.name}
              </option>
            ))}
          </select>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Printer}
          disabled={loading || cards.length === 0}
          onClick={() => window.print()}
        >
          Print All ({cards.length}) A4 Report Cards
        </Button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs max-w-[210mm] mx-auto print:hidden">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="h-[520px] max-w-[210mm] mx-auto bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : cards.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500 max-w-[210mm] mx-auto">
          No published report cards found for this selection.
        </div>
      ) : (
        <div className="space-y-8 print:space-y-0">
          {cards.map((card) => (
            <ReportCardSheet
              key={card._id}
              exam={payload.exam}
              gradingScale={payload.gradingScale}
              reportCard={card}
              pageBreak
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default BulkReportCardsPage;
