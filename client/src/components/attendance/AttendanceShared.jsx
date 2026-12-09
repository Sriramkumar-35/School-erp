import React from 'react';
import { AlertTriangle, CheckCircle2, CalendarOff } from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import Input from '../common/Input';

/**
 * Displays a circular avatar image with fallback initials.
 */
export const PersonAvatar = ({ person, colorClass = 'bg-brand-100 text-brand-700' }) => {
  const initials =
    `${person?.firstName?.[0] || ''}${person?.lastName?.[0] || ''}`.toUpperCase() || '?';

  if (person?.avatar?.url) {
    return (
      <img
        src={person.avatar.url}
        alt={`${person.firstName || ''} ${person.lastName || ''}`.trim()}
        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
      />
    );
  }

  return (
    <div
      className={`w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${colorClass}`}
    >
      {initials}
    </div>
  );
};

/**
 * Shared banners for future dates, non-working holidays/weekends, and already-marked edit mode.
 */
export const AttendanceStatusBanners = ({
  isFutureDate,
  workingDay,
  markedCount,
  totalCount,
  date
}) => {
  return (
    <div className="space-y-3">
      {isFutureDate && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Future date selected ({date})</p>
            <p className="mt-0.5 text-rose-700">
              Attendance cannot be marked for future dates. Select today or an earlier date.
            </p>
          </div>
        </div>
      )}

      {!isFutureDate && workingDay && workingDay.isWorkingDay === false && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
          <CalendarOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Non-working day ({date})</p>
            <p className="mt-0.5 text-amber-700">
              {workingDay.reason}. Attendance cannot be saved unless a working-day override is set in Holidays.
            </p>
          </div>
        </div>
      )}

      {!isFutureDate && workingDay?.isWorkingDay !== false && markedCount > 0 && (
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Attendance already marked for {date} ({markedCount}/{totalCount} recorded)
            </p>
            <p className="mt-0.5 text-amber-700">
              Existing statuses and remarks have been loaded below. Any changes you save will be logged in the audit trail.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Confirmation modal shown before saving bulk student or teacher attendance.
 */
export const SaveAttendanceConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  saving,
  title,
  subtitle,
  counts,
  statusOptions,
  isEditingExisting,
  reason,
  onReasonChange
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
      <div className="space-y-4 text-xs">
        <p className="text-slate-600">{subtitle}</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {statusOptions.map((opt) => (
            <div
              key={opt.value}
              className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between"
            >
              <span className="font-medium text-slate-700">{opt.label}</span>
              <span className="font-bold text-slate-900 text-sm">{counts[opt.value] ?? 0}</span>
            </div>
          ))}
        </div>

        <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between text-indigo-800">
          <span className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Total entries to save
          </span>
          <span className="font-bold text-sm">{counts.totalMarked ?? 0}</span>
        </div>

        {isEditingExisting && (
          <Input
            label="Edit Reason (Optional Audit Note)"
            placeholder="e.g. Late arrival correction / Parent verification"
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
          />
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={onConfirm} isLoading={saving}>
            Confirm & Save Attendance
          </Button>
        </div>
      </div>
    </Modal>
  );
};
