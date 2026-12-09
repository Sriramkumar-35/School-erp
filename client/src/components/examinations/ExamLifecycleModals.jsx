import React, { useState, useEffect } from 'react';
import { Lock, Unlock, CheckCircle2, AlertTriangle, Eye, Send } from 'lucide-react';
import examinationService from '../../services/examinationService';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Badge from '../common/Badge';
import Input from '../common/Input';
import { useToast } from '../../hooks/useToast';

/**
 * Reusable Lock / Unlock confirmation modal with mandatory reason for unlock.
 */
export const ExamLockModal = ({ isOpen, onClose, exam, onSuccess }) => {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isLocked = Boolean(exam?.isMarksLocked);

  useEffect(() => {
    if (isOpen) setReason('');
  }, [isOpen]);

  const handleConfirm = async () => {
    if (isLocked && reason.trim().length < 5) {
      toast.error('Please enter an unlock reason of at least 5 characters.');
      return;
    }

    try {
      setSubmitting(true);
      if (isLocked) {
        await examinationService.unlockExamMarks(exam._id, { reason: reason.trim() });
        toast.success(`Unlocked marks for '${exam.name}'`);
      } else {
        await examinationService.lockExamMarks(exam._id, {
          reason: reason.trim() || 'Marks locked by admin'
        });
        toast.success(`Locked marks for '${exam.name}'`);
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update marks lock status');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isLocked ? 'Unlock Exam Marks' : 'Lock Exam Marks'}
      description={exam ? `${exam.name} (${exam.class?.name || ''})` : ''}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant={isLocked ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleConfirm}
            isLoading={submitting}
            icon={isLocked ? Unlock : Lock}
          >
            {isLocked ? 'Confirm Unlock' : 'Confirm Lock'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs text-slate-600">
        {isLocked ? (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              Unlocking allows admins to modify existing marks. This action is logged in the exam
              audit trail.
            </span>
          </div>
        ) : (
          <p>
            Locking freezes mark entry across all subjects for <strong>{exam?.name}</strong> while
            keeping results unpublished for final review.
          </p>
        )}

        <Input
          label={isLocked ? 'Reason for Unlocking' : 'Lock Note (Optional)'}
          required={isLocked}
          placeholder={
            isLocked ? 'e.g. Correcting moderation marks for Math' : 'Optional note for audit trail'
          }
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
    </Modal>
  );
};

/**
 * Results Preview & Publish confirmation modal before locking and publishing exam results.
 */
export const ExamPublishPreviewModal = ({ isOpen, onClose, exam, onPublished }) => {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [preview, setPreview] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [enableGraceMarks, setEnableGraceMarks] = useState(false);
  const [reason, setReason] = useState('');

  const loadPreview = async (graceFlag = enableGraceMarks) => {
    if (!exam?._id) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await examinationService.previewResults(exam._id, {
        enableGraceMarks: graceFlag
      });
      setPreview(res.data);
    } catch (err) {
      setPreview(null);
      setErrorMsg(err.response?.data?.message || 'Failed to compute results preview');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && exam?._id) {
      setReason('');
      loadPreview(enableGraceMarks);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, exam?._id]);

  const handleGraceToggle = (checked) => {
    setEnableGraceMarks(checked);
    loadPreview(checked);
  };

  const handlePublish = async () => {
    if (!exam?._id) return;
    try {
      setPublishing(true);
      const res = await examinationService.publishResults(exam._id, {
        enableGraceMarks,
        reason: reason.trim() || 'Results published by admin'
      });
      toast.success(`Published results for ${res.data.publishedCount} student(s)!`);
      onPublished?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish exam results');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-4xl"
      title="Results Preview & Publish"
      description={
        exam
          ? `${exam.name} • ${exam.class?.name || ''} • ${exam.academicYear?.name || ''}`
          : ''
      }
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={publishing}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handlePublish}
            isLoading={publishing}
            disabled={loading || !preview?.isReadyToPublish}
            icon={Send}
          >
            Lock Marks & Publish Results
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              checked={enableGraceMarks}
              onChange={(e) => handleGraceToggle(e.target.checked)}
              disabled={loading || publishing}
            />
            Apply configurable grace marks rule for borderline single-subject fails
          </label>
          <Button variant="ghost" size="sm" icon={Eye} onClick={() => loadPreview()} isLoading={loading}>
            Recompute Preview
          </Button>
        </div>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {errorMsg}
          </div>
        ) : preview ? (
          <>
            {!preview.isReadyToPublish && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Cannot publish yet: {preview.missingCount} student mark entry/entries are still
                    missing.
                  </span>
                </div>
                {preview.missingDetails?.length > 0 && (
                  <div className="max-h-28 overflow-y-auto space-y-1 pl-6 text-[11px]">
                    {preview.missingDetails.slice(0, 12).map((m, idx) => (
                      <div key={idx}>
                        {m.studentName} ({m.studentCode}, Sec {m.sectionName}) — missing{' '}
                        <strong>{m.subjectName}</strong>
                      </div>
                    ))}
                    {preview.missingDetails.length > 12 && (
                      <div className="italic">
                        ...and {preview.missingDetails.length - 12} more pending entries
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-slate-500">Evaluated Students</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {preview.summary?.totalStudents ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-emerald-700">Pass Rate</p>
                <p className="text-lg font-bold text-emerald-800 mt-0.5">
                  {preview.summary?.passPercentage ?? 0}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="text-indigo-700">Average %</p>
                <p className="text-lg font-bold text-indigo-800 mt-0.5">
                  {preview.summary?.averagePercentage ?? 0}%
                </p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                <p className="text-rose-700">Failed / Absent</p>
                <p className="text-lg font-bold text-rose-800 mt-0.5">
                  {(preview.summary?.failedCount ?? 0) + (preview.summary?.absentCount ?? 0)}
                </p>
              </div>
            </div>

            {preview.results?.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-64 overflow-y-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Rank</th>
                      <th className="py-2.5 px-3 font-semibold">Student</th>
                      <th className="py-2.5 px-3 font-semibold">Sec</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                      <th className="py-2.5 px-3 font-semibold text-right">%</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Grade</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.results.map((r) => (
                      <tr key={String(r.student)} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono font-semibold text-slate-800">
                          {r.rank ? `#${r.rank}` : '-'}
                        </td>
                        <td className="py-2 px-3 font-medium text-slate-900">
                          {r.studentInfo?.firstName} {r.studentInfo?.lastName}{' '}
                          <span className="text-slate-400 font-mono text-[11px]">
                            ({r.studentInfo?.studentId})
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600">{r.sectionName || '-'}</td>
                        <td className="py-2 px-3 text-right font-mono">
                          {r.totalObtained} / {r.totalMaxMarks}
                        </td>
                        <td className="py-2 px-3 text-right font-semibold">{r.percentage}%</td>
                        <td className="py-2 px-3 text-center font-semibold">{r.grade}</td>
                        <td className="py-2 px-3 text-center">
                          <Badge variant={r.resultStatus} size="sm">
                            {r.resultStatus.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {preview.isReadyToPublish && (
              <Input
                label="Publish Note (Optional)"
                placeholder="e.g. Approved by Examination Committee"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            )}
          </>
        ) : null}
      </div>
    </Modal>
  );
};

/**
 * Unpublish confirmation modal requiring audit trail reason and optional marks unlock.
 */
export const ExamUnpublishModal = ({ isOpen, onClose, exam, onUnpublished }) => {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [unlockMarks, setUnlockMarks] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setUnlockMarks(true);
    }
  }, [isOpen]);

  const handleConfirm = async () => {
    if (reason.trim().length < 5) {
      toast.error('Please enter a reason of at least 5 characters.');
      return;
    }

    try {
      setSubmitting(true);
      await examinationService.unpublishResults(exam._id, {
        reason: reason.trim(),
        unlockMarks
      });
      toast.success(`Unpublished results for '${exam.name}'`);
      onUnpublished?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unpublish results');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Unpublish Exam Results"
      description={exam?.name}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={handleConfirm} isLoading={submitting}>
            Confirm Unpublish
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs text-slate-600">
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Unpublishing clears the frozen result snapshots and moves the exam back to{' '}
            <strong>completed</strong> status. This action is recorded in the audit log.
          </span>
        </div>

        <Input
          label="Reason for Unpublishing"
          required
          placeholder="e.g. Re-evaluation requested for Science marks"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />

        <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            checked={unlockMarks}
            onChange={(e) => setUnlockMarks(e.target.checked)}
          />
          Also unlock marks so corrections can be entered immediately
        </label>
      </div>
    </Modal>
  );
};
