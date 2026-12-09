import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  PlusCircle,
  CalendarDays,
  Clock,
  Edit,
  Trash2,
  FileSpreadsheet,
  Lock,
  Unlock,
  Send,
  EyeOff
} from 'lucide-react';
import examinationService from '../../services/examinationService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import {
  ExamLockModal,
  ExamPublishPreviewModal,
  ExamUnpublishModal
} from '../../components/examinations/ExamLifecycleModals';
import { formatExamDateDisplay, toISTDateInput } from '../../utils/examinationHelpers';
import { useToast } from '../../hooks/useToast';

export const ExamSchedulePage = () => {
  const { examId } = useParams();
  const toast = useToast();

  const [exam, setExam] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [classSections, setClassSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Add / Edit Subject Slot Modal
  const [slotModal, setSlotModal] = useState({ open: false, editing: null });
  const [slotForm, setSlotForm] = useState({
    subject: '',
    wholeClass: true,
    sections: [],
    examDate: '',
    startTime: '09:00',
    endTime: '12:00',
    maxMarks: 100,
    passMarks: 33,
    room: '',
    status: 'scheduled'
  });
  const [saving, setSaving] = useState(false);

  // Remove / Lifecycle modals
  const [deleteModal, setDeleteModal] = useState({ open: false, slot: null });
  const [lockModal, setLockModal] = useState(false);
  const [publishModal, setPublishModal] = useState(false);
  const [unpublishModal, setUnpublishModal] = useState(false);
  const [removing, setRemoving] = useState(false);

  const loadSchedule = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const [schedRes, subjRes] = await Promise.all([
        examinationService.getExamSubjects(examId),
        academicsService.getSubjects({ limit: 100, status: 'active' })
      ]);
      const examData = schedRes.data.exam;
      setExam(examData);
      setSchedules(schedRes.data.subjects || []);
      setAllSubjects(subjRes.data.subjects || []);

      if (examData?.class && examData?.academicYear) {
        const secRes = await academicsService.getSections({
          class: examData.class._id || examData.class,
          academicYear: examData.academicYear._id || examData.academicYear,
          status: 'active',
          limit: 100
        });
        setClassSections(secRes.data.sections || []);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load exam schedule';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [examId, toast]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const scheduledByDate = useMemo(() => {
    const groups = new Map();
    for (const s of schedules) {
      const key = toISTDateInput(s.examDate);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [schedules]);

  const openAddSlot = () => {
    setSlotForm({
      subject: '',
      wholeClass: true,
      sections: [],
      examDate: toISTDateInput(exam?.startDate),
      startTime: '09:00',
      endTime: '12:00',
      maxMarks: 100,
      passMarks: 33,
      room: '',
      status: 'scheduled'
    });
    setSlotModal({ open: true, editing: null });
  };

  const openEditSlot = (slot) => {
    const secs = (slot.sections || []).map((s) => String(s._id || s));
    setSlotForm({
      subject: String(slot.subject?._id || slot.subject),
      wholeClass: secs.length === 0,
      sections: secs,
      examDate: toISTDateInput(slot.examDate),
      startTime: slot.startTime || '09:00',
      endTime: slot.endTime || '12:00',
      maxMarks: slot.maxMarks ?? 100,
      passMarks: slot.passMarks ?? 33,
      room: slot.room || '',
      status: slot.status || 'scheduled'
    });
    setSlotModal({ open: true, editing: slot });
  };

  const toggleSection = (secId) => {
    setSlotForm((prev) => ({
      ...prev,
      sections: prev.sections.includes(secId)
        ? prev.sections.filter((id) => id !== secId)
        : [...prev.sections, secId]
    }));
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    if (!slotModal.editing && !slotForm.subject) {
      toast.error('Please select a subject.');
      return;
    }
    if (!slotForm.examDate) {
      toast.error('Exam date is required.');
      return;
    }
    if (slotForm.endTime <= slotForm.startTime) {
      toast.error('End time must be after start time.');
      return;
    }
    if (Number(slotForm.passMarks) > Number(slotForm.maxMarks)) {
      toast.error('Pass marks cannot exceed max marks.');
      return;
    }
    if (!slotForm.wholeClass && slotForm.sections.length === 0) {
      toast.error('Select at least one section or enable Whole Class.');
      return;
    }

    const payload = {
      ...(slotModal.editing ? {} : { subject: slotForm.subject }),
      sections: slotForm.wholeClass ? [] : slotForm.sections,
      examDate: slotForm.examDate,
      startTime: slotForm.startTime,
      endTime: slotForm.endTime,
      maxMarks: Number(slotForm.maxMarks),
      passMarks: Number(slotForm.passMarks),
      room: slotForm.room.trim(),
      status: slotForm.status
    };

    try {
      setSaving(true);
      if (slotModal.editing) {
        await examinationService.updateExamSubject(examId, slotModal.editing._id, payload);
        toast.success('Exam subject slot updated');
      } else {
        await examinationService.addExamSubject(examId, payload);
        toast.success('Subject added to exam schedule');
      }
      setSlotModal({ open: false, editing: null });
      loadSchedule();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save exam subject');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSlot = async () => {
    if (!deleteModal.slot) return;
    try {
      setRemoving(true);
      await examinationService.removeExamSubject(examId, deleteModal.slot._id);
      toast.success('Removed subject from exam schedule');
      setDeleteModal({ open: false, slot: null });
      loadSchedule();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot remove scheduled subject');
    } finally {
      setRemoving(false);
    }
  };

  const isLockedOrPublished = Boolean(exam?.isMarksLocked || exam?.published);
  const startKey = toISTDateInput(exam?.startDate);
  const endKey = toISTDateInput(exam?.endDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link
            to="/examinations/exams"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Exams
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {exam ? `${exam.name} — Timetable` : 'Exam Schedule'}
            </h1>
            {exam && (
              <Badge variant={exam.status} size="sm" dot>
                {exam.status}
              </Badge>
            )}
            {exam?.isMarksLocked && (
              <Badge variant="warning" size="sm">
                <Lock className="w-3 h-3" /> Marks Locked
              </Badge>
            )}
          </div>
          {exam && (
            <p className="text-xs text-slate-500 mt-1">
              {exam.class?.name || '-'} • {exam.academicYear?.name || '-'} •{' '}
              {formatExamDateDisplay(exam.startDate)} – {formatExamDateDisplay(exam.endDate)}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {exam && !exam.published && (
            <Button
              variant="outline"
              size="sm"
              icon={exam.isMarksLocked ? Unlock : Lock}
              onClick={() => setLockModal(true)}
            >
              {exam.isMarksLocked ? 'Unlock Marks' : 'Lock Marks'}
            </Button>
          )}
          {exam && !exam.published && (
            <Button variant="outline" size="sm" icon={Send} onClick={() => setPublishModal(true)}>
              Preview & Publish
            </Button>
          )}
          {exam?.published && (
            <Button variant="outline" size="sm" icon={EyeOff} onClick={() => setUnpublishModal(true)}>
              Unpublish
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            icon={PlusCircle}
            onClick={openAddSlot}
            disabled={loading || isLockedOrPublished}
          >
            Add Subject
          </Button>
        </div>
      </div>

      {isLockedOrPublished && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
          Schedule modifications are disabled while this exam is{' '}
          <strong>{exam?.published ? 'published' : 'locked'}</strong>.
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={loadSchedule}>
            Retry
          </Button>
        </div>
      )}

      {/* Timetable Grid View */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : scheduledByDate.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <CalendarDays className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No subjects scheduled yet</p>
            <p className="mt-1">Add subjects with exam dates, timings, and max/pass marks.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {scheduledByDate.map(([dateKey, items]) => (
            <Card
              key={dateKey}
              title={formatExamDateDisplay(items[0].examDate)}
              subtitle={`${items.length} scheduled exam paper(s)`}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {items.map((slot) => {
                  const pct =
                    slot.expectedStudents > 0
                      ? Math.min(100, Math.round((slot.enteredMarksCount / slot.expectedStudents) * 100))
                      : 0;
                  return (
                    <div
                      key={slot._id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-bold text-slate-900">
                              {slot.subject?.name}
                            </h4>
                            <span className="font-mono text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded-md text-slate-600">
                              {slot.subject?.code}
                            </span>
                            <Badge variant={slot.status} size="sm">
                              {slot.status}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mt-1.5">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {slot.startTime} – {slot.endTime}
                            </span>
                            {slot.room && <span>Room: {slot.room}</span>}
                          </div>
                        </div>

                        <div className="text-right text-xs">
                          <span className="font-bold text-slate-900">Max: {slot.maxMarks}</span>
                          <p className="text-[11px] text-slate-500">Pass: {slot.passMarks}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-slate-500 font-medium">Sections:</span>
                        {!slot.sections || slot.sections.length === 0 ? (
                          <Badge variant="primary" size="sm">
                            Whole Class
                          </Badge>
                        ) : (
                          slot.sections.map((sec) => (
                            <Badge key={sec._id} variant="default" size="sm">
                              Sec {sec.name}
                            </Badge>
                          ))
                        )}
                      </div>

                      {slot.allocations?.length > 0 && (
                        <p className="text-[11px] text-slate-500">
                          Teachers:{' '}
                          {slot.allocations
                            .map((a) => `${a.teacherName} (Sec ${a.sectionName})`)
                            .join(', ')}
                        </p>
                      )}

                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] text-slate-500">
                          <span>Marks Progress</span>
                          <span className="font-semibold text-slate-700">
                            {slot.enteredMarksCount} / {slot.expectedStudents} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-brand-600 rounded-full transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-200/70">
                        <Link to={`/examinations/marks?examId=${examId}&examSubjectId=${slot._id}`}>
                          <Button variant="outline" size="sm" icon={FileSpreadsheet}>
                            Marks Sheet
                          </Button>
                        </Link>
                        {!isLockedOrPublished && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Edit}
                              onClick={() => openEditSlot(slot)}
                            >
                              Edit
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={Trash2}
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => setDeleteModal({ open: true, slot })}
                            >
                              Remove
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Subject Slot Modal */}
      <Modal
        isOpen={slotModal.open}
        onClose={() => setSlotModal({ open: false, editing: null })}
        maxWidth="max-w-xl"
        title={slotModal.editing ? 'Edit Scheduled Subject' : 'Add Subject to Exam Timetable'}
        description={exam?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSlotModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveSlot} isLoading={saving}>
              {slotModal.editing ? 'Save Changes' : 'Add to Schedule'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          {!slotModal.editing && (
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Subject <span className="text-rose-500">*</span>
              </label>
              <select
                value={slotForm.subject}
                onChange={(e) => setSlotForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select subject</option>
                {allSubjects.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Exam Date"
              type="date"
              required
              min={startKey || undefined}
              max={endKey || undefined}
              value={slotForm.examDate}
              onChange={(e) => setSlotForm((p) => ({ ...p, examDate: e.target.value }))}
            />
            <Input
              label="Start Time"
              type="time"
              required
              value={slotForm.startTime}
              onChange={(e) => setSlotForm((p) => ({ ...p, startTime: e.target.value }))}
            />
            <Input
              label="End Time"
              type="time"
              required
              value={slotForm.endTime}
              onChange={(e) => setSlotForm((p) => ({ ...p, endTime: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Max Marks"
              type="number"
              required
              min="1"
              step="1"
              value={slotForm.maxMarks}
              onChange={(e) => setSlotForm((p) => ({ ...p, maxMarks: e.target.value }))}
            />
            <Input
              label="Pass Marks"
              type="number"
              required
              min="0"
              max={slotForm.maxMarks}
              step="1"
              value={slotForm.passMarks}
              onChange={(e) => setSlotForm((p) => ({ ...p, passMarks: e.target.value }))}
            />
            <Input
              label="Room (Optional)"
              placeholder="e.g. Hall A"
              value={slotForm.room}
              onChange={(e) => setSlotForm((p) => ({ ...p, room: e.target.value }))}
            />
          </div>

          {/* Section Scope */}
          <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={slotForm.wholeClass}
                onChange={(e) => setSlotForm((p) => ({ ...p, wholeClass: e.target.checked }))}
              />
              Apply to Whole Class (all active sections)
            </label>
            {!slotForm.wholeClass && (
              <div className="flex flex-wrap gap-2 pt-1">
                {classSections.map((sec) => {
                  const selected = slotForm.sections.includes(sec._id);
                  return (
                    <button
                      key={sec._id}
                      type="button"
                      onClick={() => toggleSection(sec._id)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        selected
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      Section {sec.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, slot: null })}
        title="Remove Scheduled Subject"
        description={deleteModal.slot?.subject?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteModal({ open: false, slot: null })}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleRemoveSlot} isLoading={removing}>
              Remove Subject
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Subjects that already have saved student marks cannot be removed.
        </p>
      </Modal>

      <ExamLockModal
        isOpen={lockModal}
        onClose={() => setLockModal(false)}
        exam={exam}
        onSuccess={loadSchedule}
      />
      <ExamPublishPreviewModal
        isOpen={publishModal}
        onClose={() => setPublishModal(false)}
        exam={exam}
        onPublished={loadSchedule}
      />
      <ExamUnpublishModal
        isOpen={unpublishModal}
        onClose={() => setUnpublishModal(false)}
        exam={exam}
        onUnpublished={loadSchedule}
      />
    </div>
  );
};

export default ExamSchedulePage;
