import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  FileSpreadsheet,
  Save,
  Lock,
  Unlock,
  Send,
  AlertTriangle,
  CheckCircle2,
  CalendarDays,
  Keyboard
} from 'lucide-react';
import examinationService from '../../services/examinationService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import {
  ExamLockModal,
  ExamPublishPreviewModal
} from '../../components/examinations/ExamLifecycleModals';
import { useToast } from '../../hooks/useToast';

export const MarksEntryPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialExamId = searchParams.get('examId') || '';
  const initialSubjectId = searchParams.get('examSubjectId') || '';

  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(initialExamId);
  const [examSubjects, setExamSubjects] = useState([]);
  const [selectedExamSubjectId, setSelectedExamSubjectId] = useState(initialSubjectId);
  const [classSections, setClassSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState('');

  // Roster & Draft state
  const [rosterData, setRosterData] = useState(null);
  const [rows, setRows] = useState([]);
  const [baselineMap, setBaselineMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [discardModal, setDiscardModal] = useState({ open: false, onConfirm: null });
  const [lockModalOpen, setLockModalOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);

  // Refs for spreadsheet Enter/Tab keyboard navigation across student marks inputs
  const markInputRefs = useRef([]);

  useEffect(() => {
    examinationService
      .getExams({ limit: 100, sortBy: 'startDate', sortOrder: 'desc' })
      .then((res) => {
        const list = res.data.exams || [];
        setExams(list);
        if (!initialExamId && list.length > 0) {
          setSelectedExamId(list[0]._id);
        }
      })
      .catch(() => {});
  }, [initialExamId]);

  // Load exam subjects & sections when selectedExamId changes
  useEffect(() => {
    if (!selectedExamId) {
      setExamSubjects([]);
      setClassSections([]);
      setSelectedExamSubjectId('');
      setSelectedSectionId('');
      return;
    }

    examinationService
      .getExamSubjects(selectedExamId)
      .then(async (res) => {
        const examDoc = res.data.exam;
        const slots = (res.data.subjects || []).filter((s) => s.status !== 'cancelled');
        setExamSubjects(slots);

        if (slots.length > 0) {
          const validInitial = slots.find((s) => s._id === selectedExamSubjectId);
          setSelectedExamSubjectId(validInitial ? validInitial._id : slots[0]._id);
        } else {
          setSelectedExamSubjectId('');
        }

        if (examDoc?.class && examDoc?.academicYear) {
          const secRes = await academicsService.getSections({
            class: examDoc.class._id || examDoc.class,
            academicYear: examDoc.academicYear._id || examDoc.academicYear,
            status: 'active',
            limit: 100
          });
          setClassSections(secRes.data.sections || []);
        }
      })
      .catch(() => {
        setExamSubjects([]);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedExamId]);

  const activeExamSubject = useMemo(
    () => examSubjects.find((s) => s._id === selectedExamSubjectId) || null,
    [examSubjects, selectedExamSubjectId]
  );

  const allowedSections = useMemo(() => {
    if (!activeExamSubject?.sections || activeExamSubject.sections.length === 0) {
      return classSections;
    }
    const allowedIds = new Set(activeExamSubject.sections.map((s) => String(s._id || s)));
    return classSections.filter((s) => allowedIds.has(String(s._id)));
  }, [activeExamSubject, classSections]);

  const loadRoster = useCallback(async () => {
    if (!selectedExamId || !selectedExamSubjectId) {
      setRosterData(null);
      setRows([]);
      setBaselineMap({});
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const params = {
        exam: selectedExamId,
        examSubject: selectedExamSubjectId
      };
      if (selectedSectionId) params.section = selectedSectionId;

      const res = await examinationService.getMarkRoster(params);
      const data = res.data;
      setRosterData(data);

      const initialRows = (data.roster || []).map((item) => ({
        student: item.student,
        markId: item.markId,
        marksObtained:
          item.marksObtained !== null && item.marksObtained !== undefined
            ? String(item.marksObtained)
            : '',
        isAbsent: Boolean(item.isAbsent),
        isExempt: Boolean(item.isExempt),
        remarks: item.remarks || ''
      }));

      const snap = {};
      initialRows.forEach((r) => {
        snap[r.student._id] = {
          marksObtained: r.marksObtained,
          isAbsent: r.isAbsent,
          isExempt: r.isExempt,
          remarks: r.remarks
        };
      });
      setRows(initialRows);
      setBaselineMap(snap);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load student marks sheet';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedExamId, selectedExamSubjectId, selectedSectionId, toast]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  // Dirty check & validation
  const maxMarks = rosterData?.examSubject?.maxMarks ?? 100;
  const passMarks = rosterData?.examSubject?.passMarks ?? 33;
  const isLocked = Boolean(rosterData?.exam?.isMarksLocked || rosterData?.exam?.published);

  const rowErrors = useMemo(() => {
    const errs = {};
    rows.forEach((r) => {
      if (r.isAbsent || r.isExempt) return;
      if (r.marksObtained === '') return;
      const val = Number(r.marksObtained);
      if (Number.isNaN(val) || val < 0 || val > maxMarks) {
        errs[r.student._id] = `Must be 0–${maxMarks}`;
      }
    });
    return errs;
  }, [rows, maxMarks]);

  const dirtyRows = useMemo(() => {
    return rows.filter((r) => {
      const base = baselineMap[r.student._id];
      if (!base) return false;
      return (
        r.marksObtained !== base.marksObtained ||
        r.isAbsent !== base.isAbsent ||
        r.isExempt !== base.isExempt ||
        r.remarks !== base.remarks
      );
    });
  }, [rows, baselineMap]);

  const isDirty = dirtyRows.length > 0;
  const hasValidationErrors = Object.keys(rowErrors).length > 0;

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const confirmNavigationIfDirty = (applyChange) => {
    if (!isDirty) {
      applyChange();
      return;
    }
    setDiscardModal({ open: true, onConfirm: applyChange });
  };

  const handleExamChange = (newExamId) => {
    confirmNavigationIfDirty(() => {
      setSelectedExamId(newExamId);
      setSelectedExamSubjectId('');
      setSelectedSectionId('');
      setSearchParams(newExamId ? { examId: newExamId } : {});
    });
  };

  const handleSubjectChange = (newSlotId) => {
    confirmNavigationIfDirty(() => {
      setSelectedExamSubjectId(newSlotId);
      setSelectedSectionId('');
    });
  };

  const handleSectionChange = (newSecId) => {
    confirmNavigationIfDirty(() => {
      setSelectedSectionId(newSecId);
    });
  };

  const updateRow = (idx, updater) => {
    setRows((prev) => prev.map((row, i) => (i === idx ? updater(row) : row)));
  };

  const handleToggleAbsent = (idx) => {
    if (isLocked) return;
    updateRow(idx, (r) => {
      const next = !r.isAbsent;
      return {
        ...r,
        isAbsent: next,
        isExempt: false,
        marksObtained: next ? '' : r.marksObtained
      };
    });
  };

  const handleToggleExempt = (idx) => {
    if (isLocked) return;
    updateRow(idx, (r) => {
      const next = !r.isExempt;
      return {
        ...r,
        isExempt: next,
        isAbsent: false,
        marksObtained: next ? '' : r.marksObtained
      };
    });
  };

  // Spreadsheet Enter / Tab / Arrow keyboard navigation across students
  const focusStepRow = (startIdx, step) => {
    for (let i = startIdx + step; i >= 0 && i < rows.length; i += step) {
      const el = markInputRefs.current[i];
      if (el && !el.disabled) {
        el.focus();
        el.select();
        return;
      }
    }
  };

  const handleMarksKeyDown = (e, idx) => {
    if (e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey) || e.key === 'ArrowDown') {
      e.preventDefault();
      focusStepRow(idx, 1);
    } else if ((e.key === 'Tab' && e.shiftKey) || e.key === 'ArrowUp') {
      e.preventDefault();
      focusStepRow(idx, -1);
    }
  };

  const statsSummary = useMemo(() => {
    let entered = 0;
    let passing = 0;
    let failing = 0;
    let absent = 0;
    let exempt = 0;
    rows.forEach((r) => {
      if (r.isAbsent) {
        absent++;
        entered++;
      } else if (r.isExempt) {
        exempt++;
        entered++;
      } else if (r.marksObtained !== '') {
        entered++;
        const n = Number(r.marksObtained);
        if (!Number.isNaN(n) && n >= passMarks && n <= maxMarks) passing++;
        else if (!Number.isNaN(n)) failing++;
      }
    });
    return { total: rows.length, entered, passing, failing, absent, exempt };
  }, [rows, passMarks, maxMarks]);

  const entriesToSave = useMemo(() => {
    return rows.filter((r) => r.isAbsent || r.isExempt || r.marksObtained !== '');
  }, [rows]);

  const handleOpenSaveConfirm = () => {
    if (hasValidationErrors) {
      toast.error(`Please fix out-of-range marks (0–${maxMarks}) before saving.`);
      return;
    }
    if (entriesToSave.length === 0) {
      toast.error('Enter at least one mark, absent, or exempt flag before saving.');
      return;
    }
    setSaveModalOpen(true);
  };

  const handleConfirmSave = async () => {
    try {
      setSaving(true);
      const payload = {
        exam: selectedExamId,
        examSubject: selectedExamSubjectId,
        ...(selectedSectionId ? { section: selectedSectionId } : {}),
        entries: entriesToSave.map((r) => ({
          student: r.student._id,
          marksObtained: r.isAbsent || r.isExempt ? null : Number(r.marksObtained),
          isAbsent: r.isAbsent,
          isExempt: r.isExempt,
          remarks: r.remarks.trim()
        }))
      };
      const res = await examinationService.bulkSaveMarks(payload);
      toast.success(
        `Saved marks (${res.data.createdCount} created, ${res.data.updatedCount} updated)`
      );
      setSaveModalOpen(false);
      await loadRoster();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save marks');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Marks Entry</h1>
          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
            <span>Enter student marks in bulk, mark absent/exempt students, and save safely.</span>
            <span className="inline-flex items-center gap-1 text-brand-700 font-medium bg-brand-50 px-2 py-0.5 rounded-md">
              <Keyboard className="w-3.5 h-3.5" /> Enter or Tab moves to next student
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {rosterData?.exam && !rosterData.exam.published && (
            <Button
              variant="outline"
              size="sm"
              icon={isLocked ? Unlock : Lock}
              onClick={() => setLockModalOpen(true)}
            >
              {isLocked ? 'Unlock Marks' : 'Lock Marks'}
            </Button>
          )}
          {rosterData?.exam && !rosterData.exam.published && (
            <Button
              variant="outline"
              size="sm"
              icon={Send}
              disabled={isDirty}
              onClick={() => setPublishModalOpen(true)}
            >
              Preview & Publish
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            icon={Save}
            onClick={handleOpenSaveConfirm}
            disabled={loading || isLocked || hasValidationErrors || rows.length === 0}
          >
            Save Marks {isDirty ? `(${dirtyRows.length})` : ''}
          </Button>
        </div>
      </div>

      {/* Selector Bar */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Exam</label>
            <select
              value={selectedExamId}
              onChange={(e) => handleExamChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Select exam</option>
              {exams.map((ex) => (
                <option key={ex._id} value={ex._id}>
                  {ex.name} ({ex.class?.name || ''})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              Scheduled Subject
            </label>
            <select
              value={selectedExamSubjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              disabled={examSubjects.length === 0}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50"
            >
              {examSubjects.length === 0 ? (
                <option value="">No scheduled subjects</option>
              ) : (
                examSubjects.map((slot) => (
                  <option key={slot._id} value={slot._id}>
                    {slot.subject?.name} ({slot.subject?.code}) — Max {slot.maxMarks}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Section</label>
            <select
              value={selectedSectionId}
              onChange={(e) => handleSectionChange(e.target.value)}
              disabled={!selectedExamSubjectId}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Scheduled Sections</option>
              {allowedSections.map((sec) => (
                <option key={sec._id} value={sec._id}>
                  Section {sec.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Banners */}
      {isLocked && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              <strong>Read-Only:</strong> Marks are locked for this exam
              {rosterData?.exam?.published ? ' because results are published.' : '.'}
            </span>
          </span>
        </div>
      )}

      {isDirty && !isLocked && (
        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              You have <strong>{dirtyRows.length} unsaved change(s)</strong>. Click{' '}
              <strong>Save Marks</strong> to persist them before switching subjects.
            </span>
          </span>
          <Button variant="primary" size="sm" onClick={handleOpenSaveConfirm} disabled={hasValidationErrors}>
            Save Now
          </Button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={loadRoster}>
            Retry
          </Button>
        </div>
      )}

      {/* Spreadsheet Grid */}
      {!selectedExamId || !selectedExamSubjectId ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">
              {selectedExamId && examSubjects.length === 0
                ? 'This exam has no scheduled subjects yet'
                : 'Select an exam and subject to load the marks sheet'}
            </p>
            {selectedExamId && examSubjects.length === 0 && (
              <Link
                to={`/examinations/exams/${selectedExamId}/schedule`}
                className="inline-block mt-2 text-brand-600 font-semibold hover:underline"
              >
                Go to Exam Schedule to add subjects →
              </Link>
            )}
          </div>
        </Card>
      ) : loading ? (
        <Card>
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </Card>
      ) : rows.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            No active enrolled students found for the selected exam and section.
          </div>
        </Card>
      ) : (
        <Card
          title={`${rosterData?.examSubject?.subject?.name || 'Subject'} Marks Sheet`}
          subtitle={`Max Marks: ${maxMarks} • Pass Marks: ${passMarks} • Entered: ${statsSummary.entered}/${statsSummary.total}`}
          action={
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge variant="pass" size="sm">
                Pass: {statsSummary.passing}
              </Badge>
              <Badge variant="fail" size="sm">
                Fail: {statsSummary.failing}
              </Badge>
              <Badge variant="absent" size="sm">
                Absent: {statsSummary.absent}
              </Badge>
              <Badge variant="exempt" size="sm">
                Exempt: {statsSummary.exempt}
              </Badge>
            </div>
          }
        >
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-3 font-semibold min-w-[210px]">Student</th>
                  <th className="py-3 px-3 font-semibold">Sec</th>
                  <th className="py-3 px-3 font-semibold min-w-[155px]">
                    Marks (0–{maxMarks})
                  </th>
                  <th className="py-3 px-3 font-semibold min-w-[180px]">Flags</th>
                  <th className="py-3 px-3 font-semibold">Live Status</th>
                  <th className="py-3 px-3 font-semibold min-w-[160px]">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row, idx) => {
                  const s = row.student;
                  const err = rowErrors[s._id];
                  const numVal = row.marksObtained !== '' ? Number(row.marksObtained) : null;
                  let liveBadge = <Badge variant="default" size="sm">Pending</Badge>;
                  if (row.isAbsent) {
                    liveBadge = <Badge variant="absent" size="sm">Absent</Badge>;
                  } else if (row.isExempt) {
                    liveBadge = <Badge variant="exempt" size="sm">Exempt</Badge>;
                  } else if (err) {
                    liveBadge = <Badge variant="danger" size="sm">Invalid</Badge>;
                  } else if (numVal !== null) {
                    liveBadge =
                      numVal >= passMarks ? (
                        <Badge variant="pass" size="sm">Pass</Badge>
                      ) : (
                        <Badge variant="fail" size="sm">Fail</Badge>
                      );
                  }

                  return (
                    <tr key={s._id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">
                          {s.rollNumber ? `${s.rollNumber}. ` : ''}
                          {s.firstName} {s.lastName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">{s.studentId}</div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-600">
                        {s.sectionRef?.name || '-'}
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          ref={(el) => {
                            markInputRefs.current[idx] = el;
                          }}
                          type="number"
                          min="0"
                          max={maxMarks}
                          step="0.5"
                          disabled={isLocked || row.isAbsent || row.isExempt}
                          value={row.marksObtained}
                          placeholder={row.isAbsent ? 'AB' : row.isExempt ? 'EX' : 'Enter'}
                          onKeyDown={(e) => handleMarksKeyDown(e, idx)}
                          onChange={(e) =>
                            updateRow(idx, (r) => ({ ...r, marksObtained: e.target.value }))
                          }
                          aria-label={`Marks for ${s.firstName} ${s.lastName}`}
                          className={`w-28 min-h-[42px] rounded-xl border px-3 py-2 text-sm font-mono font-semibold focus:outline-none focus:ring-2 ${
                            err
                              ? 'border-rose-400 bg-rose-50 text-rose-800 focus:ring-rose-500'
                              : 'border-slate-200 bg-white text-slate-900 focus:ring-brand-500'
                          } disabled:bg-slate-100 disabled:text-slate-400`}
                        />
                        {err && <p className="text-[11px] text-rose-600 font-medium mt-1">{err}</p>}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            tabIndex={-1}
                            disabled={isLocked}
                            onClick={() => handleToggleAbsent(idx)}
                            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                              row.isAbsent
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            } disabled:opacity-50`}
                          >
                            Absent
                          </button>
                          <button
                            type="button"
                            tabIndex={-1}
                            disabled={isLocked}
                            onClick={() => handleToggleExempt(idx)}
                            className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                              row.isExempt
                                ? 'bg-purple-600 text-white border-purple-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            } disabled:opacity-50`}
                          >
                            Exempt
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">{liveBadge}</td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          tabIndex={-1}
                          disabled={isLocked}
                          value={row.remarks}
                          placeholder="Optional note"
                          onChange={(e) =>
                            updateRow(idx, (r) => ({ ...r, remarks: e.target.value }))
                          }
                          className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-100"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Save Confirmation Modal */}
      <Modal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title="Save Marks Sheet"
        description={rosterData?.examSubject?.subject?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSaveModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={CheckCircle2}
              onClick={handleConfirmSave}
              isLoading={saving}
            >
              Confirm & Save Marks
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-xs text-slate-600">
          <p>
            You are saving <strong>{entriesToSave.length}</strong> student mark entry/entries for{' '}
            <strong>{rosterData?.exam?.name}</strong>:
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800">
              <p className="font-bold text-base">{statsSummary.passing}</p>
              <p>Passing</p>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-800">
              <p className="font-bold text-base">{statsSummary.failing}</p>
              <p>Failing</p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-800">
              <p className="font-bold text-base">{statsSummary.absent}</p>
              <p>Absent</p>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-50 text-purple-800">
              <p className="font-bold text-base">{statsSummary.exempt}</p>
              <p>Exempt</p>
            </div>
          </div>
        </div>
      </Modal>

      {/* Unsaved Changes Switch Guard Modal */}
      <Modal
        isOpen={discardModal.open}
        onClose={() => setDiscardModal({ open: false, onConfirm: null })}
        title="Unsaved Changes"
        description={`You have ${dirtyRows.length} unsaved mark edit(s).`}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDiscardModal({ open: false, onConfirm: null })}
            >
              Stay & Save
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                const fn = discardModal.onConfirm;
                setDiscardModal({ open: false, onConfirm: null });
                fn?.();
              }}
            >
              Discard Changes
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Switching selections now will discard unsaved mark edits on this sheet.
        </p>
      </Modal>

      <ExamLockModal
        isOpen={lockModalOpen}
        onClose={() => setLockModalOpen(false)}
        exam={rosterData?.exam}
        onSuccess={loadRoster}
      />
      <ExamPublishPreviewModal
        isOpen={publishModalOpen}
        onClose={() => setPublishModalOpen(false)}
        exam={rosterData?.exam}
        onPublished={loadRoster}
      />
    </div>
  );
};

export default MarksEntryPage;
