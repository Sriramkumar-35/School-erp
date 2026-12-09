import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Clock,
  Plus,
  Edit,
  Trash2,
  AlertTriangle,
  Users,
  Grid,
  RefreshCw
} from 'lucide-react';
import academicsService from '../../services/academicsService';
import teacherService from '../../services/teacherService';
import { timetableFormSchema } from '../../schemas/academicsSchema';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useToast } from '../../hooks/useToast';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_PERIOD_TIMES = {
  1: { start: '08:30', end: '09:15' },
  2: { start: '09:20', end: '10:05' },
  3: { start: '10:15', end: '11:00' },
  4: { start: '11:05', end: '11:50' },
  5: { start: '12:30', end: '13:15' },
  6: { start: '13:20', end: '14:05' },
  7: { start: '14:10', end: '14:55' },
  8: { start: '15:00', end: '15:45' }
};

export const TimetablePage = () => {
  const toast = useToast();

  // View mode: 'section' or 'teacher'
  const [viewMode, setViewMode] = useState('section');

  // Lookups
  const [academicYears, setAcademicYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // Active Filter Selection
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState('');

  // Timetable Entries
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [slotModal, setSlotModal] = useState({ open: false, editing: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, entry: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [conflictError, setConflictError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(timetableFormSchema),
    defaultValues: {
      academicYear: '',
      section: '',
      day: 'Monday',
      periodNumber: 1,
      startTime: '08:30',
      endTime: '09:15',
      subject: '',
      teacher: '',
      room: ''
    }
  });

  // Load initial lookups
  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [yrRes, clsRes, secRes, subRes, tchRes] = await Promise.all([
          academicsService.getAcademicYears({ limit: 100 }),
          academicsService.getClasses({ limit: 100, status: 'active' }),
          academicsService.getSections({ limit: 100, status: 'active' }),
          academicsService.getSubjects({ limit: 100, status: 'active' }),
          teacherService.getTeachers({ limit: 100, status: 'active' })
        ]);
        const yrs = yrRes.data.academicYears || [];
        const secs = secRes.data.sections || [];
        const tchs = tchRes.data.teachers || [];

        setAcademicYears(yrs);
        setClasses(clsRes.data.classes || []);
        setSections(secs);
        setSubjects(subRes.data.subjects || []);
        setTeachers(tchs);

        const currentYr = yrs.find((y) => y.isCurrent) || yrs[0];
        if (currentYr) {
          setSelectedYear(currentYr._id);
          const firstSec = secs.find(
            (s) => String(s.academicYear?._id || s.academicYear) === currentYr._id
          );
          if (firstSec) {
            setSelectedClass(String(firstSec.class?._id || firstSec.class));
            setSelectedSection(firstSec._id);
          }
        }
        if (tchs.length > 0) {
          setSelectedTeacher(tchs[0]._id);
        }
      } catch {
        toast.error('Failed to load timetable configuration data');
      }
    };
    loadLookups();
  }, [toast]);

  // Filtered sections based on year and class
  const filteredSections = useMemo(() => {
    return sections.filter((s) => {
      const matchYear = !selectedYear || String(s.academicYear?._id || s.academicYear) === selectedYear;
      const matchClass = !selectedClass || String(s.class?._id || s.class) === selectedClass;
      return matchYear && matchClass;
    });
  }, [sections, selectedYear, selectedClass]);

  const fetchTimetable = useCallback(async () => {
    if (!selectedYear) return;
    if (viewMode === 'section' && !selectedSection) {
      setEntries([]);
      return;
    }
    if (viewMode === 'teacher' && !selectedTeacher) {
      setEntries([]);
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const params = { academicYear: selectedYear };
      if (viewMode === 'section') params.section = selectedSection;
      if (viewMode === 'teacher') params.teacher = selectedTeacher;

      const res = await academicsService.getTimetable(params);
      setEntries(res.data.entries || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load timetable';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedYear, viewMode, selectedSection, selectedTeacher, toast]);

  useEffect(() => {
    fetchTimetable();
  }, [fetchTimetable]);

  // Map entries by `${day}-${periodNumber}` for O(1) cell lookup
  const slotMap = useMemo(() => {
    const map = new Map();
    entries.forEach((entry) => {
      map.set(`${entry.day}-${entry.periodNumber}`, entry);
    });
    return map;
  }, [entries]);

  const maxPeriod = useMemo(() => {
    const maxFound = entries.reduce((acc, e) => Math.max(acc, e.periodNumber || 1), 8);
    return Math.min(Math.max(maxFound, 8), 12);
  }, [entries]);

  const periodRows = useMemo(
    () => Array.from({ length: maxPeriod }, (_, i) => i + 1),
    [maxPeriod]
  );

  const openAddSlotModal = (day = 'Monday', periodNumber = 1) => {
    setConflictError('');
    const defaults = DEFAULT_PERIOD_TIMES[periodNumber] || { start: '09:00', end: '09:45' };
    reset({
      academicYear: selectedYear || '',
      section: viewMode === 'section' ? selectedSection : filteredSections[0]?._id || '',
      day,
      periodNumber,
      startTime: defaults.start,
      endTime: defaults.end,
      subject: '',
      teacher: viewMode === 'teacher' ? selectedTeacher : '',
      room: ''
    });
    setSlotModal({ open: true, editing: null });
  };

  const openEditSlotModal = (entry) => {
    setConflictError('');
    reset({
      academicYear: entry.academicYear?._id || entry.academicYear || selectedYear,
      section: entry.section?._id || entry.section || '',
      day: entry.day,
      periodNumber: entry.periodNumber,
      startTime: entry.startTime,
      endTime: entry.endTime,
      subject: entry.subject?._id || entry.subject || '',
      teacher: entry.teacher?._id || entry.teacher || '',
      room: entry.room || ''
    });
    setSlotModal({ open: true, editing: entry });
  };

  const onSubmitSlot = async (data) => {
    try {
      setActionLoading(true);
      setConflictError('');
      if (slotModal.editing) {
        await academicsService.updateTimetableSlot(slotModal.editing._id, data);
        toast.success('Timetable slot updated');
      } else {
        await academicsService.createTimetableSlot(data);
        toast.success('Timetable slot scheduled');
      }
      setSlotModal({ open: false, editing: null });
      fetchTimetable();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to schedule timetable slot';
      setConflictError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSlot = async () => {
    if (!deleteModal.entry) return;
    try {
      setActionLoading(true);
      await academicsService.deleteTimetableSlot(deleteModal.entry._id);
      toast.success('Timetable slot removed');
      setDeleteModal({ open: false, entry: null });
      fetchTimetable();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove slot');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Weekly Timetable</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage section schedules and teacher-wise timetables with automatic clash detection
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" icon={RefreshCw} onClick={fetchTimetable}>
            Refresh
          </Button>
          <Button
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => openAddSlotModal('Monday', 1)}
            disabled={!selectedYear}
          >
            Add Period Slot
          </Button>
        </div>
      </div>

      {/* View Mode Switch & Selectors */}
      <Card>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setViewMode('section')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'section'
                    ? 'bg-white text-brand-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Section Timetable</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('teacher')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                  viewMode === 'teacher'
                    ? 'bg-white text-brand-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Teacher Timetable</span>
              </button>
            </div>

            <span className="text-xs text-slate-500">
              Showing <strong>{entries.length}</strong> scheduled period(s)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Academic Year"
              value={selectedYear}
              onChange={(e) => {
                const yrId = e.target.value;
                setSelectedYear(yrId);
                const firstSec = sections.find(
                  (s) => String(s.academicYear?._id || s.academicYear) === yrId
                );
                setSelectedSection(firstSec?._id || '');
              }}
              placeholder="Select Academic Year"
              options={academicYears.map((y) => ({
                value: y._id,
                label: y.isCurrent ? `${y.name} (Current)` : y.name
              }))}
            />

            {viewMode === 'section' ? (
              <>
                <Select
                  label="Class (Filter)"
                  value={selectedClass}
                  onChange={(e) => {
                    const clsId = e.target.value;
                    setSelectedClass(clsId);
                    const matchingSec = sections.find(
                      (s) =>
                        (!selectedYear ||
                          String(s.academicYear?._id || s.academicYear) === selectedYear) &&
                        (!clsId || String(s.class?._id || s.class) === clsId)
                    );
                    setSelectedSection(matchingSec?._id || '');
                  }}
                  placeholder="All Classes"
                  options={[
                    { value: '', label: 'All Classes' },
                    ...classes.map((c) => ({ value: c._id, label: c.name }))
                  ]}
                />

                <Select
                  label="Section"
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  placeholder={
                    filteredSections.length > 0 ? 'Select Section' : 'No sections available'
                  }
                  options={filteredSections.map((s) => ({
                    value: s._id,
                    label: `${s.class?.name || ''} – Section ${s.name}`
                  }))}
                />
              </>
            ) : (
              <div className="sm:col-span-2">
                <Select
                  label="Teacher"
                  value={selectedTeacher}
                  onChange={(e) => setSelectedTeacher(e.target.value)}
                  placeholder="Select Teacher"
                  options={teachers.map((t) => ({
                    value: t._id,
                    label: `${t.firstName} ${t.lastName} (${t.teacherId} • ${t.department})`
                  }))}
                />
              </div>
            )}
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchTimetable}>
            Retry
          </Button>
        </div>
      )}

      {/* Weekly Grid */}
      {loading ? (
        <Card>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </Card>
      ) : (viewMode === 'section' && !selectedSection) ||
        (viewMode === 'teacher' && !selectedTeacher) ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-400">
            Select an academic year and {viewMode === 'section' ? 'section' : 'teacher'} above to view or manage the weekly timetable.
          </div>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <table className="w-full text-left text-xs border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 uppercase font-semibold">
                <th className="px-4 py-3.5 w-24 border-r border-slate-200/60">Period</th>
                {DAYS.map((day) => (
                  <th key={day} className="px-3 py-3.5 min-w-[140px]">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {periodRows.map((period) => {
                const defaultTime = DEFAULT_PERIOD_TIMES[period];
                return (
                  <tr key={period} className="hover:bg-slate-50/30">
                    <td className="px-4 py-3 border-r border-slate-200/60 bg-slate-50/50 align-top">
                      <span className="font-bold text-slate-800 block">Period {period}</span>
                      {defaultTime && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          {defaultTime.start}–{defaultTime.end}
                        </span>
                      )}
                    </td>

                    {DAYS.map((day) => {
                      const entry = slotMap.get(`${day}-${period}`);
                      if (!entry) {
                        return (
                          <td key={day} className="p-2 align-top">
                            <button
                              type="button"
                              onClick={() => openAddSlotModal(day, period)}
                              className="w-full h-20 rounded-xl border border-dashed border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 text-slate-300 hover:text-brand-600 flex flex-col items-center justify-center gap-1 transition-all group"
                            >
                              <Plus className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                              <span className="text-[10px] font-medium opacity-0 group-hover:opacity-100">
                                Add Slot
                              </span>
                            </button>
                          </td>
                        );
                      }

                      return (
                        <td key={day} className="p-2 align-top">
                          <div className="p-2.5 rounded-xl bg-brand-50/70 border border-brand-200/80 space-y-1.5 min-h-[80px] flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-1">
                                <span className="font-bold text-slate-900 leading-tight">
                                  {entry.subject?.name || 'Subject'}
                                </span>
                                <span className="text-[10px] font-mono text-brand-700 bg-white px-1.5 py-0.5 rounded border border-brand-200/60 shrink-0">
                                  {entry.subject?.code}
                                </span>
                              </div>

                              {viewMode === 'section' ? (
                                <p className="text-[11px] text-slate-600 mt-1 font-medium">
                                  {entry.teacher
                                    ? `${entry.teacher.firstName} ${entry.teacher.lastName}`
                                    : '-'}
                                </p>
                              ) : (
                                <p className="text-[11px] text-brand-700 mt-1 font-semibold">
                                  {entry.class?.name || ''} – Sec {entry.section?.name || ''}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between pt-1.5 border-t border-brand-200/50">
                              <span className="text-[10px] font-mono text-slate-500">
                                {entry.startTime}–{entry.endTime}
                                {entry.room ? ` • Rm ${entry.room}` : ''}
                              </span>
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  title="Edit Slot"
                                  onClick={() => openEditSlotModal(entry)}
                                  className="p-1 text-slate-500 hover:text-brand-700 rounded"
                                >
                                  <Edit className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Remove Slot"
                                  onClick={() => setDeleteModal({ open: true, entry })}
                                  className="p-1 text-slate-500 hover:text-rose-600 rounded"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Add / Edit Timetable Slot */}
      <Modal
        isOpen={slotModal.open}
        onClose={() => setSlotModal({ open: false, editing: null })}
        title={slotModal.editing ? 'Edit Timetable Slot' : 'Schedule Period Slot'}
        description="Conflicts are automatically checked for teacher double-booking and section clashes."
      >
        <form onSubmit={handleSubmit(onSubmitSlot)} className="space-y-4">
          {conflictError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="font-semibold">Schedule Conflict Detected</p>
                <p className="mt-0.5">{conflictError}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Academic Year"
              required
              options={academicYears.map((y) => ({
                value: y._id,
                label: y.isCurrent ? `${y.name} (Current)` : y.name
              }))}
              error={errors.academicYear?.message}
              {...register('academicYear')}
            />
            <Select
              label="Section"
              required
              placeholder="Select Section"
              options={sections
                .filter(
                  (s) =>
                    !selectedYear ||
                    String(s.academicYear?._id || s.academicYear) === selectedYear
                )
                .map((s) => ({
                  value: s._id,
                  label: `${s.class?.name || ''} – Section ${s.name}`
                }))}
              error={errors.section?.message}
              {...register('section')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Day"
              required
              options={DAYS}
              error={errors.day?.message}
              {...register('day')}
            />
            <Input
              label="Period Number (1–12)"
              type="number"
              min="1"
              max="12"
              required
              error={errors.periodNumber?.message}
              {...register('periodNumber')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Time (HH:mm)"
              type="time"
              required
              error={errors.startTime?.message}
              {...register('startTime')}
            />
            <Input
              label="End Time (HH:mm)"
              type="time"
              required
              error={errors.endTime?.message}
              {...register('endTime')}
            />
          </div>

          <Select
            label="Subject"
            required
            placeholder="Select Subject"
            options={subjects.map((sub) => ({
              value: sub._id,
              label: `${sub.code} – ${sub.name}`
            }))}
            error={errors.subject?.message}
            {...register('subject')}
          />

          <Select
            label="Teacher"
            required
            placeholder="Select Teacher"
            options={teachers.map((t) => ({
              value: t._id,
              label: `${t.firstName} ${t.lastName} (${t.teacherId} • ${t.department})`
            }))}
            error={errors.teacher?.message}
            {...register('teacher')}
          />

          <Input label="Room (Optional)" placeholder="e.g. 101 or Lab 2" {...register('room')} />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setSlotModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={actionLoading} icon={Clock}>
              {slotModal.editing ? 'Save Slot' : 'Schedule Slot'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Slot Confirmation */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, entry: null })}
        title="Remove Timetable Slot"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModal({ open: false, entry: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteSlot} isLoading={actionLoading}>
              Remove Slot
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Remove <strong>{deleteModal.entry?.subject?.name}</strong> scheduled on{' '}
          <strong>
            {deleteModal.entry?.day} Period {deleteModal.entry?.periodNumber}
          </strong>
          ?
        </p>
      </Modal>
    </div>
  );
};

export default TimetablePage;
