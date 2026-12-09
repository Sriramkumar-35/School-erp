import React, { useState, useEffect, useCallback } from 'react';
import { CalendarOff, Plus, Trash2, RotateCcw } from 'lucide-react';
import attendanceService from '../../services/attendanceService';
import academicsService from '../../services/academicsService';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import Card from '../../components/common/Card';
import { getTodayISTKey } from '../../utils/attendanceHelpers';
import { useToast } from '../../hooks/useToast';

const INITIAL_FORM = {
  date: getTodayISTKey(),
  name: '',
  type: 'school',
  isWorkingDay: false,
  academicYear: '',
  remarks: ''
};

export const HolidaysPage = () => {
  const toast = useToast();

  const [holidays, setHolidays] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [filterYear, setFilterYear] = useState('');
  const [filterType, setFilterType] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [deleteModal, setDeleteModal] = useState({ open: false, holiday: null });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    academicsService
      .getAcademicYears({ limit: 100 })
      .then((res) => setAcademicYears(res.data.academicYears || []))
      .catch(() => {});
  }, []);

  const fetchHolidays = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { limit: 100 };
      if (filterYear) params.academicYear = filterYear;
      if (filterType) params.type = filterType;

      const res = await attendanceService.getHolidays(params);
      setHolidays(res.data.holidays || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load holidays';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [filterYear, filterType, toast]);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const handleOpenCreate = () => {
    const currentYear = academicYears.find((y) => y.isCurrent);
    setFormState({
      ...INITIAL_FORM,
      academicYear: currentYear?._id || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formState.date || !formState.name.trim()) {
      toast.error('Holiday date and name are required');
      return;
    }

    try {
      setSubmitting(true);
      await attendanceService.createHoliday({
        ...formState,
        name: formState.name.trim(),
        academicYear: formState.academicYear || null
      });
      toast.success('Holiday / calendar rule added');
      setModalOpen(false);
      fetchHolidays();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save holiday');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal.holiday) return;
    try {
      setDeleting(true);
      await attendanceService.deleteHoliday(deleteModal.holiday._id);
      toast.success(`Removed '${deleteModal.holiday.name}'`);
      setDeleteModal({ open: false, holiday: null });
      fetchHolidays();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete holiday');
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      header: 'Date (IST)',
      accessor: 'date',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-900">
          {String(row.date).slice(0, 10)}
        </span>
      )
    },
    {
      header: 'Holiday / Rule Name',
      accessor: 'name',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{row.name}</p>
          {row.remarks && <p className="text-[11px] text-slate-400">{row.remarks}</p>}
        </div>
      )
    },
    {
      header: 'Type',
      accessor: 'type',
      render: (row) => (
        <Badge
          variant={
            row.type === 'public'
              ? 'danger'
              : row.type === 'weekend-override'
                ? 'success'
                : 'primary'
          }
          size="sm"
        >
          {row.type}
        </Badge>
      )
    },
    {
      header: 'School Status',
      accessor: 'isWorkingDay',
      render: (row) => (
        <Badge variant={row.isWorkingDay ? 'active' : 'warning'} size="sm" dot>
          {row.isWorkingDay ? 'Working Day Override' : 'Non-Working Holiday'}
        </Badge>
      )
    },
    {
      header: 'Academic Year',
      accessor: 'academicYear',
      render: (row) => (
        <span className="text-xs text-slate-600">{row.academicYear?.name || 'All Years'}</span>
      )
    },
    {
      header: 'Actions',
      accessor: 'actions',
      render: (row) => (
        <Button
          variant="ghost"
          size="sm"
          icon={Trash2}
          className="text-rose-600 hover:bg-rose-50"
          onClick={() => setDeleteModal({ open: true, holiday: row })}
        >
          Remove
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Holidays & Working Calendar
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Mark school holidays, public holidays, or weekend working-day overrides (IST)
          </p>
        </div>

        <Button variant="primary" size="sm" icon={Plus} onClick={handleOpenCreate}>
          Add Holiday / Override
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <Select
            label="Academic Year"
            placeholder="All Academic Years"
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            options={academicYears.map((y) => ({ value: y._id, label: y.name }))}
          />
          <Select
            label="Holiday Type"
            placeholder="All Types"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            options={[
              { value: 'school', label: 'School Holiday' },
              { value: 'public', label: 'Public Holiday' },
              { value: 'weekend-override', label: 'Weekend Working Override' }
            ]}
          />
          <div>
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                setFilterYear('');
                setFilterType('');
              }}
            >
              Reset Filters
            </Button>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchHolidays}>
            Retry
          </Button>
        </div>
      )}

      <Table
        columns={columns}
        data={holidays}
        isLoading={loading}
        emptyMessage="No holidays or calendar rules configured yet."
      />

      {/* Create Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Holiday or Working-Day Rule"
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Date (IST)"
            type="date"
            required
            value={formState.date}
            onChange={(e) => setFormState((prev) => ({ ...prev, date: e.target.value }))}
          />
          <Input
            label="Holiday / Event Name"
            required
            placeholder="e.g. Republic Day / Winter Break"
            value={formState.name}
            onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
          />
          <Select
            label="Type"
            value={formState.type}
            onChange={(e) => {
              const type = e.target.value;
              setFormState((prev) => ({
                ...prev,
                type,
                isWorkingDay: type === 'weekend-override' ? true : prev.isWorkingDay
              }));
            }}
            options={[
              { value: 'school', label: 'School Holiday' },
              { value: 'public', label: 'Public Holiday' },
              { value: 'weekend-override', label: 'Weekend Working Override' }
            ]}
          />
          <Select
            label="Academic Year (Optional)"
            placeholder="Applies to all years"
            value={formState.academicYear}
            onChange={(e) => setFormState((prev) => ({ ...prev, academicYear: e.target.value }))}
            options={academicYears.map((y) => ({ value: y._id, label: y.name }))}
          />
          <Input
            label="Remarks (Optional)"
            placeholder="Additional details..."
            value={formState.remarks}
            onChange={(e) => setFormState((prev) => ({ ...prev, remarks: e.target.value }))}
          />
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={formState.isWorkingDay}
              onChange={(e) =>
                setFormState((prev) => ({ ...prev, isWorkingDay: e.target.checked }))
              }
              className="w-4 h-4 rounded text-brand-600 border-slate-300"
            />
            <span>Mark as a Working School Day (overrides default Sunday weekend block)</span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" isLoading={submitting} icon={CalendarOff}>
              Save Rule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, holiday: null })}
        title="Remove Holiday"
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Are you sure you want to remove <strong>{deleteModal.holiday?.name}</strong> (
            {deleteModal.holiday ? String(deleteModal.holiday.date).slice(0, 10) : ''})?
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteModal({ open: false, holiday: null })}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              className="bg-rose-600 hover:bg-rose-700"
              onClick={handleConfirmDelete}
              isLoading={deleting}
            >
              Remove
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default HolidaysPage;
