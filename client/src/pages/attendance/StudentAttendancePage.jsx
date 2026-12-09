import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCheck,
  Save,
  RefreshCw,
  Users,
  CalendarCheck
} from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import academicsService from '../../services/academicsService';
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
  STUDENT_STATUS_OPTIONS,
  countStatusEntries
} from '../../utils/attendanceHelpers';
import { useToast } from '../../hooks/useToast';

export const StudentAttendancePage = () => {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const todayKey = getTodayISTKey();

  const [selectedDate, setSelectedDate] = useState(searchParams.get('date') || todayKey);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState(searchParams.get('section') || '');

  // Academic dropdowns
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [lookupsLoading, setLookupsLoading] = useState(true);

  // Roster state
  const [rosterData, setRosterData] = useState(null);
  const [marksMap, setMarksMap] = useState({});
  const [rosterLoading, setRosterLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Save & confirmation modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadAcademics = async () => {
      try {
        setLookupsLoading(true);
        const [clsRes, secRes] = await Promise.all([
          academicsService.getClasses({ limit: 100, status: 'active' }),
          academicsService.getSections({ limit: 100, status: 'active' })
        ]);
        const clsList = clsRes.data.classes || [];
        const secList = secRes.data.sections || [];
        setClasses(clsList);
        setSections(secList);

        const paramSecId = searchParams.get('section');
        if (paramSecId) {
          const matched = secList.find((s) => s._id === paramSecId);
          if (matched) {
            setSelectedClassId(matched.class?._id || matched.class || '');
            setSelectedSectionId(matched._id);
          }
        } else if (clsList.length > 0 && secList.length > 0) {
          const firstSec = secList[0];
          setSelectedClassId(firstSec.class?._id || firstSec.class || clsList[0]._id);
          setSelectedSectionId(firstSec._id);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load classes and sections');
      } finally {
        setLookupsLoading(false);
      }
    };
    loadAcademics();
  }, [searchParams, toast]);

  const filteredSections = useMemo(() => {
    if (!selectedClassId) return sections;
    return sections.filter((s) => String(s.class?._id || s.class) === selectedClassId);
  }, [sections, selectedClassId]);

  const fetchRoster = useCallback(async () => {
    if (!selectedSectionId || !selectedDate) {
      setRosterData(null);
      setMarksMap({});
      return;
    }

    try {
      setRosterLoading(true);
      setErrorMsg('');
      const res = await attendanceService.getStudentRoster({
        section: selectedSectionId,
        date: selectedDate
      });
      const data = res.data;
      setRosterData(data);

      const initialMarks = {};
      (data.roster || []).forEach((item) => {
        initialMarks[item.student._id] = {
          status: item.status || '',
          remarks: item.remarks || ''
        };
      });
      setMarksMap(initialMarks);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load section attendance roster';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setRosterLoading(false);
    }
  }, [selectedSectionId, selectedDate, toast]);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const handleClassChange = (classId) => {
    setSelectedClassId(classId);
    const matching = sections.filter((s) => String(s.class?._id || s.class) === classId);
    setSelectedSectionId(matching[0]?._id || '');
  };

  const handleStatusChange = (studentId, status) => {
    setMarksMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { remarks: '' }),
        status
      }
    }));
  };

  const handleRemarksChange = (studentId, remarks) => {
    setMarksMap((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || { status: '' }),
        remarks
      }
    }));
  };

  const handleMarkAllPresent = () => {
    if (!rosterData?.roster?.length) return;
    setMarksMap((prev) => {
      const next = { ...prev };
      rosterData.roster.forEach((item) => {
        next[item.student._id] = {
          ...(next[item.student._id] || {}),
          status: 'present'
        };
      });
      return next;
    });
    toast.info('Marked all students as Present. Review and click Save Attendance.');
  };

  const isFuture = isFutureDateKey(selectedDate) || Boolean(rosterData?.isFutureDate);
  const isNonWorkingDay = rosterData?.workingDay?.isWorkingDay === false;
  const counts = useMemo(
    () => countStatusEntries(marksMap, STUDENT_STATUS_OPTIONS),
    [marksMap]
  );

  const canSave =
    Boolean(selectedSectionId) &&
    !isFuture &&
    !isNonWorkingDay &&
    (rosterData?.roster?.length || 0) > 0 &&
    counts.totalMarked > 0;

  const handleOpenConfirm = () => {
    if (!canSave) {
      toast.warning('Please mark at least one student before saving.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSave = async () => {
    try {
      setSaving(true);
      const entries = Object.entries(marksMap)
        .filter(([, val]) => Boolean(val.status))
        .map(([studentId, val]) => ({
          student: studentId,
          status: val.status,
          remarks: val.remarks || ''
        }));

      const res = await attendanceService.bulkMarkStudents({
        section: selectedSectionId,
        date: selectedDate,
        entries,
        reason: editReason.trim()
      });

      toast.success(
        `Saved attendance for ${res.data.processedCount} student(s).${
          res.data.notificationsTriggered > 0
            ? ` ${res.data.notificationsTriggered} absence notification(s) processed.`
            : ''
        }`
      );
      setConfirmOpen(false);
      setEditReason('');
      fetchRoster();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save attendance');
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
            Mark Student Attendance
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Select date, class, and section to record daily student roll-call (IST)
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
            onClick={handleOpenConfirm}
            disabled={!canSave || rosterLoading}
          >
            Save Attendance
          </Button>
        </div>
      </div>

      {/* Filters Card */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <Input
            label="Attendance Date (IST)"
            type="date"
            max={todayKey}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            error={isFuture ? 'Future dates are not allowed' : ''}
          />

          <Select
            label="Class / Grade"
            placeholder={lookupsLoading ? 'Loading classes...' : 'Select Class'}
            value={selectedClassId}
            onChange={(e) => handleClassChange(e.target.value)}
            options={classes.map((c) => ({ value: c._id, label: c.name }))}
          />

          <Select
            label="Section"
            placeholder={
              filteredSections.length > 0 ? 'Select Section' : 'No active sections'
            }
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            options={filteredSections.map((s) => ({
              value: s._id,
              label: `Section ${s.name} (${s.academicYear?.name || ''})`
            }))}
          />
        </div>
      </Card>

      {/* Banners (Future Date / Holiday / Already Marked) */}
      <AttendanceStatusBanners
        isFutureDate={isFuture}
        workingDay={rosterData?.workingDay}
        markedCount={rosterData?.markedCount || 0}
        totalCount={rosterData?.totalStudents || 0}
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

      {/* Live Tally Bar */}
      {rosterData?.roster?.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-xs text-xs">
          <span className="font-semibold text-slate-700 mr-1">
            Tally ({counts.totalMarked}/{rosterData.totalStudents}):
          </span>
          {STUDENT_STATUS_OPTIONS.map((opt) => (
            <Badge key={opt.value} variant={opt.value} size="sm">
              {opt.label}: {counts[opt.value] || 0}
            </Badge>
          ))}
        </div>
      )}

      {/* Roster List */}
      {lookupsLoading || rosterLoading ? (
        <Card>
          <div className="space-y-3 py-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        </Card>
      ) : classes.length === 0 || sections.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No active classes or sections found</p>
            <p className="mt-1 mb-4">Configure classes and sections in Academics before marking attendance.</p>
            <Link to="/academics/classes">
              <Button variant="outline" size="sm">
                Go to Classes & Sections
              </Button>
            </Link>
          </div>
        </Card>
      ) : !selectedSectionId ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <CalendarCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">Select a section to load the student roster</p>
          </div>
        </Card>
      ) : rosterData?.roster?.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No active enrolled students in this section</p>
            <p className="mt-1">Only active, non-archived students enrolled in this section appear here.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {rosterData?.roster?.map((item) => {
            const { student } = item;
            const current = marksMap[student._id] || { status: '', remarks: '' };
            const isDisabled = isFuture || isNonWorkingDay;

            return (
              <div
                key={student._id}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                {/* Student Identity */}
                <div className="flex items-center gap-3 min-w-0">
                  <PersonAvatar person={student} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900 text-sm truncate">
                        {student.firstName} {student.lastName}
                      </p>
                      {student.rollNumber && (
                        <Badge variant="default" size="sm">
                          Roll #{student.rollNumber}
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {student.studentId} • {student.admissionNumber}
                    </p>
                  </div>
                </div>

                {/* Status Buttons + Remarks (mobile/tablet friendly wrap) */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 lg:justify-end">
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Status for ${student.firstName}`}>
                    {STUDENT_STATUS_OPTIONS.map((opt) => {
                      const isActive = current.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => handleStatusChange(student._id, opt.value)}
                          className={`px-3 py-2 sm:py-1.5 rounded-xl text-xs font-semibold border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                            isActive ? opt.activeClass : opt.idleClass
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="sm:w-48 lg:w-52">
                    <input
                      type="text"
                      disabled={isDisabled}
                      placeholder="Remarks (optional)..."
                      value={current.remarks || ''}
                      onChange={(e) => handleRemarksChange(student._id, e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 sm:py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 disabled:opacity-50"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Save Confirmation Modal */}
      <SaveAttendanceConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmSave}
        saving={saving}
        title="Confirm Student Attendance"
        subtitle={`Review attendance summary for ${rosterData?.section?.class?.name || ''} - Section ${rosterData?.section?.name || ''} on ${selectedDate}.`}
        counts={counts}
        statusOptions={STUDENT_STATUS_OPTIONS}
        isEditingExisting={(rosterData?.markedCount || 0) > 0}
        reason={editReason}
        onReasonChange={setEditReason}
      />
    </div>
  );
};

export default StudentAttendancePage;
