import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCheck, Save, RefreshCw, Users } from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Badge from '../../components/common/Badge';
import {
  PersonAvatar,
  AttendanceStatusBanners,
  SaveAttendanceConfirmModal
} from '../../components/attendance/AttendanceShared';
import {
  getTodayISTKey,
  isFutureDateKey,
  TEACHER_STATUS_OPTIONS,
  countStatusEntries
} from '../../utils/attendanceHelpers';
import { useToast } from '../../hooks/useToast';

const DEPARTMENT_OPTIONS = [
  'Mathematics',
  'Science',
  'English',
  'Social Studies',
  'Computer Science',
  'Languages',
  'Arts',
  'Physical Education',
  'Administration'
];

export const TeacherAttendancePage = () => {
  const toast = useToast();
  const todayKey = getTodayISTKey();

  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [selectedDepartment, setSelectedDepartment] = useState('');

  const [rosterData, setRosterData] = useState(null);
  const [marksMap, setMarksMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchRoster = useCallback(async () => {
    if (!selectedDate) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { date: selectedDate };
      if (selectedDepartment) params.department = selectedDepartment;

      const res = await attendanceService.getTeacherRoster(params);
      const data = res.data;
      setRosterData(data);

      const initialMarks = {};
      (data.roster || []).forEach((item) => {
        initialMarks[item.teacher._id] = {
          status: item.status || '',
          checkInTime: item.checkInTime || '',
          checkOutTime: item.checkOutTime || '',
          remarks: item.remarks || ''
        };
      });
      setMarksMap(initialMarks);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load teacher attendance roster';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedDate, selectedDepartment, toast]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const handleFieldChange = (teacherId, field, value) => {
    setMarksMap((prev) => ({
      ...prev,
      [teacherId]: {
        ...(prev[teacherId] || { status: '', checkInTime: '', checkOutTime: '', remarks: '' }),
        [field]: value
      }
    }));
  };

  const handleMarkAllPresent = () => {
    if (!rosterData?.roster?.length) return;
    setMarksMap((prev) => {
      const next = { ...prev };
      rosterData.roster.forEach((item) => {
        const defaultStatus = item.teacher.status === 'on-leave' ? 'on-leave' : 'present';
        next[item.teacher._id] = {
          ...(next[item.teacher._id] || {}),
          status: defaultStatus
        };
      });
      return next;
    });
    toast.info('Marked active faculty as Present (respecting On Leave status). Review and save.');
  };

  const isFuture = isFutureDateKey(selectedDate) || Boolean(rosterData?.isFutureDate);
  const isNonWorkingDay = rosterData?.workingDay?.isWorkingDay === false;
  const counts = useMemo(
    () => countStatusEntries(marksMap, TEACHER_STATUS_OPTIONS),
    [marksMap]
  );

  const canSave =
    !isFuture &&
    !isNonWorkingDay &&
    (rosterData?.roster?.length || 0) > 0 &&
    counts.totalMarked > 0;

  const handleConfirmSave = async () => {
    try {
      setSaving(true);
      const entries = Object.entries(marksMap)
        .filter(([, val]) => Boolean(val.status))
        .map(([teacherId, val]) => ({
          teacher: teacherId,
          status: val.status,
          checkInTime: val.checkInTime || '',
          checkOutTime: val.checkOutTime || '',
          remarks: val.remarks || ''
        }));

      const payload = {
        date: selectedDate,
        entries,
        reason: editReason.trim()
      };
      if (selectedDepartment) payload.department = selectedDepartment;

      const res = await attendanceService.bulkMarkTeachers(payload);
      toast.success(`Saved attendance for ${res.data.processedCount} teacher(s).`);
      setConfirmOpen(false);
      setEditReason('');
      fetchRoster();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save teacher attendance');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Mark Teacher Attendance
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Record daily faculty attendance, check-in/out times, and leave status (IST)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            icon={CheckCheck}
            onClick={handleMarkAllPresent}
            disabled={isFuture || isNonWorkingDay || !(rosterData?.roster?.length > 0)}
          >
            Mark All Present
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Save}
            onClick={() => setConfirmOpen(true)}
            disabled={!canSave || loading}
          >
            Save Attendance
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <Input
            label="Attendance Date (IST)"
            type="date"
            max={todayKey}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            error={isFuture ? 'Future dates are not allowed' : ''}
          />

          <Select
            label="Filter by Department"
            placeholder="All Departments"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            options={DEPARTMENT_OPTIONS}
          />
        </div>
      </Card>

      {/* Status Banners */}
      <AttendanceStatusBanners
        isFutureDate={isFuture}
        workingDay={rosterData?.workingDay}
        markedCount={rosterData?.markedCount || 0}
        totalCount={rosterData?.totalTeachers || 0}
        date={selectedDate}
      />

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchRoster} icon={RefreshCw}>
            Retry
          </Button>
        </div>
      )}

      {/* Tally Bar */}
      {rosterData?.roster?.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-xs text-xs">
          <span className="font-semibold text-slate-700 mr-1">
            Tally ({counts.totalMarked}/{rosterData.totalTeachers}):
          </span>
          {TEACHER_STATUS_OPTIONS.map((opt) => (
            <Badge
              key={opt.value}
              variant={opt.value === 'on-leave' ? 'on-leave' : opt.value}
              size="sm"
            >
              {opt.label}: {counts[opt.value] || 0}
            </Badge>
          ))}
        </div>
      )}

      {/* Roster */}
      {loading ? (
        <Card>
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </Card>
      ) : rosterData?.roster?.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No active teachers found</p>
            <p className="mt-1 mb-4">Add teachers or clear department filter to view the roster.</p>
            <Link to="/teachers">
              <Button variant="outline" size="sm">
                View Teachers Directory
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {rosterData?.roster?.map((item) => {
            const { teacher } = item;
            const current = marksMap[teacher._id] || {
              status: '',
              checkInTime: '',
              checkOutTime: '',
              remarks: ''
            };
            const isDisabled = isFuture || isNonWorkingDay;

            return (
              <div
                key={teacher._id}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  {/* Teacher Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <PersonAvatar
                      person={teacher}
                      colorClass="bg-indigo-100 text-indigo-700"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900 text-sm truncate">
                          {teacher.firstName} {teacher.lastName}
                        </p>
                        <Badge variant="default" size="sm">
                          {teacher.department}
                        </Badge>
                        {teacher.status === 'on-leave' && (
                          <Badge variant="on-leave" size="sm">
                            Profile: On Leave
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {teacher.teacherId} • {teacher.employeeId} • {teacher.designation}
                      </p>
                    </div>
                  </div>

                  {/* Quick Status Buttons */}
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Status for ${teacher.firstName}`}>
                    {TEACHER_STATUS_OPTIONS.map((opt) => {
                      const isActive = current.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleFieldChange(teacher._id, 'status', opt.value)}
                          className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            isActive ? opt.activeClass : opt.idleClass
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Check-in / Check-out / Remarks */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Check-in
                    </label>
                    <input
                      type="time"
                      disabled={isDisabled}
                      value={current.checkInTime || ''}
                      onChange={(e) =>
                        handleFieldChange(teacher._id, 'checkInTime', e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Check-out
                    </label>
                    <input
                      type="time"
                      disabled={isDisabled}
                      value={current.checkOutTime || ''}
                      onChange={(e) =>
                        handleFieldChange(teacher._id, 'checkOutTime', e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 disabled:opacity-50"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Remarks
                    </label>
                    <input
                      type="text"
                      disabled={isDisabled}
                      placeholder="Optional note..."
                      value={current.remarks || ''}
                      onChange={(e) =>
                        handleFieldChange(teacher._id, 'remarks', e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Modal */}
      <SaveAttendanceConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSave}
        saving={saving}
        title="Confirm Teacher Attendance"
        subtitle={`Review faculty attendance summary for ${selectedDate}${
          selectedDepartment ? ` (${selectedDepartment})` : ''
        }.`}
        counts={counts}
        statusOptions={TEACHER_STATUS_OPTIONS}
        isEditingExisting={(rosterData?.markedCount || 0) > 0}
        reason={editReason}
        onReasonChange={setEditReason}
      />
    </div>
  );
};

export default TeacherAttendancePage;
