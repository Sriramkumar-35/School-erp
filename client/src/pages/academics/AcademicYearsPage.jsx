import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Calendar,
  PlusCircle,
  Search,
  RotateCcw,
  Star,
  Edit,
  Archive,
  Trash2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import academicsService from '../../services/academicsService';
import { academicYearFormSchema } from '../../schemas/academicsSchema';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const AcademicYearsPage = () => {
  const toast = useToast();

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState('startDate');
  const [sortOrder, setSortOrder] = useState('desc');

  // Data
  const [years, setYears] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [formModal, setFormModal] = useState({ open: false, editing: null });
  const [currentModal, setCurrentModal] = useState({ open: false, year: null });
  const [archiveModal, setArchiveModal] = useState({ open: false, year: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, year: null });
  const [actionLoading, setActionLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(academicYearFormSchema),
    defaultValues: {
      name: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      status: 'active'
    }
  });

  const fetchYears = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit, sortBy, sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedStatus) params.status = selectedStatus;

      const res = await academicsService.getAcademicYears(params);
      setYears(res.data.academicYears);
      setPagination(res.data.pagination);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load academic years';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, debouncedSearch, selectedStatus, toast]);

  useEffect(() => {
    fetchYears();
  }, [fetchYears]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedStatus]);

  const openCreateModal = () => {
    reset({
      name: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      status: 'active'
    });
    setFormModal({ open: true, editing: null });
  };

  const openEditModal = (year) => {
    reset({
      name: year.name || '',
      startDate: year.startDate ? new Date(year.startDate).toISOString().split('T')[0] : '',
      endDate: year.endDate ? new Date(year.endDate).toISOString().split('T')[0] : '',
      isCurrent: Boolean(year.isCurrent),
      status: year.status || 'active'
    });
    setFormModal({ open: true, editing: year });
  };

  const onSubmitForm = async (data) => {
    try {
      setActionLoading(true);
      if (formModal.editing) {
        await academicsService.updateAcademicYear(formModal.editing._id, data);
        toast.success('Academic year updated successfully');
      } else {
        await academicsService.createAcademicYear(data);
        toast.success('Academic year created successfully');
      }
      setFormModal({ open: false, editing: null });
      fetchYears();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save academic year');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetCurrent = async () => {
    if (!currentModal.year) return;
    try {
      setActionLoading(true);
      await academicsService.setCurrentAcademicYear(currentModal.year._id);
      toast.success(`'${currentModal.year.name}' is now the current academic year`);
      setCurrentModal({ open: false, year: null });
      fetchYears();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set current academic year');
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!archiveModal.year) return;
    const nextStatus = archiveModal.year.status === 'archived' ? 'active' : 'archived';
    try {
      setActionLoading(true);
      await academicsService.updateAcademicYearStatus(archiveModal.year._id, nextStatus);
      toast.success(`Academic year marked as '${nextStatus}'`);
      setArchiveModal({ open: false, year: null });
      fetchYears();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update academic year status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.year) return;
    try {
      setActionLoading(true);
      await academicsService.deleteAcademicYear(deleteModal.year._id);
      toast.success('Academic year deleted successfully');
      setDeleteModal({ open: false, year: null });
      fetchYears();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete academic year');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const currentYear = years.find((y) => y.isCurrent);

  const columns = [
    {
      header: 'Academic Year',
      accessor: 'name',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <span className="font-semibold text-slate-900">{row.name}</span>
            {row.isCurrent && (
              <Badge variant="success" size="sm" className="ml-2">
                Current
              </Badge>
            )}
          </div>
        </div>
      )
    },
    {
      header: 'Start Date',
      accessor: 'startDate',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-600">
          {new Date(row.startDate).toLocaleDateString()}
        </span>
      )
    },
    {
      header: 'End Date',
      accessor: 'endDate',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-600">
          {new Date(row.endDate).toLocaleDateString()}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      sortable: true,
      render: (row) => (
        <Badge variant={row.status} dot size="sm" className="capitalize">
          {row.status}
        </Badge>
      )
    },
    {
      header: 'Actions',
      accessor: '_id',
      headerClassName: 'text-right sticky right-0 bg-slate-50',
      className: 'text-right sticky right-0 bg-white shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.08)]',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          {!row.isCurrent && row.status !== 'archived' && (
            <button
              type="button"
              title="Set as Current Year"
              onClick={() => setCurrentModal({ open: true, year: row })}
              className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
            >
              <Star className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            title="Edit Academic Year"
            onClick={() => openEditModal(row)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={row.status === 'archived' ? 'Restore to Active' : 'Archive Year'}
            onClick={() => setArchiveModal({ open: true, year: row })}
            className={`p-1.5 rounded-lg transition-colors ${
              row.status === 'archived'
                ? 'text-emerald-600 hover:bg-emerald-50'
                : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
            }`}
          >
            <Archive className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete Academic Year"
            onClick={() => setDeleteModal({ open: true, year: row })}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Academic Years</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure academic sessions, date ranges, and the active current school year
          </p>
        </div>
        <Button variant="primary" size="md" icon={PlusCircle} onClick={openCreateModal}>
          Add Academic Year
        </Button>
      </div>

      {/* Current Year Highlight */}
      {currentYear && (
        <Card className="bg-gradient-to-r from-brand-50 via-white to-emerald-50/50 border-brand-200/70">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-brand-700 uppercase tracking-wider">
                  Active Current Academic Year
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {currentYear.name}{' '}
                  <span className="text-xs font-normal text-slate-500 ml-2">
                    ({new Date(currentYear.startDate).toLocaleDateString()} –{' '}
                    {new Date(currentYear.endDate).toLocaleDateString()})
                  </span>
                </p>
              </div>
            </div>
            <Badge variant="active" dot>
              Active Session
            </Badge>
          </div>
        </Card>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <Input
            placeholder="Search academic year (e.g. 2026-2027)..."
            icon={Search}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Select
            placeholder="All Statuses"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'active', label: 'Active' },
              { value: 'completed', label: 'Completed' },
              { value: 'archived', label: 'Archived' }
            ]}
          />
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              icon={RotateCcw}
              onClick={() => {
                setSearchTerm('');
                setSelectedStatus('');
                setPage(1);
              }}
            >
              Reset Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchYears}>
            Retry
          </Button>
        </div>
      )}

      {/* Table */}
      <Table
        columns={columns}
        data={years}
        isLoading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        emptyMessage="No academic years configured yet. Click 'Add Academic Year' to create one."
      />

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Rows per page:</span>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
          </select>
          <span className="ml-2">
            Total: <strong className="text-slate-700">{pagination.total}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page <= 1 || loading}
            icon={ChevronLeft}
          >
            Previous
          </Button>
          <span className="text-xs font-semibold px-3 py-1 bg-white border border-slate-200 rounded-lg">
            {page} / {pagination.totalPages || 1}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPages))}
            disabled={page >= pagination.totalPages || loading}
          >
            Next
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        title={formModal.editing ? 'Edit Academic Year' : 'Create Academic Year'}
        description="Define the session label and start/end dates."
      >
        <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
          <Input
            label="Session Name"
            placeholder="e.g. 2026-2027"
            required
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Start Date"
              type="date"
              required
              error={errors.startDate?.message}
              {...register('startDate')}
            />
            <Input
              label="End Date"
              type="date"
              required
              error={errors.endDate?.message}
              {...register('endDate')}
            />
          </div>

          <Select
            label="Status"
            options={[
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'active', label: 'Active' },
              { value: 'completed', label: 'Completed' },
              { value: 'archived', label: 'Archived' }
            ]}
            error={errors.status?.message}
            {...register('status')}
          />

          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
              {...register('isCurrent')}
            />
            <span>Set as current active academic year (automatically unsets any previous current year)</span>
          </label>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              variant="outline"
              onClick={() => setFormModal({ open: false, editing: null })}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={actionLoading}>
              {formModal.editing ? 'Save Changes' : 'Create Year'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Set Current Confirmation Modal */}
      <Modal
        isOpen={currentModal.open}
        onClose={() => setCurrentModal({ open: false, year: null })}
        title="Set Current Academic Year"
        description={`Switch the active school session to '${currentModal.year?.name}'?`}
        footer={
          <>
            <Button variant="outline" onClick={() => setCurrentModal({ open: false, year: null })}>
              Cancel
            </Button>
            <Button variant="success" onClick={handleSetCurrent} isLoading={actionLoading}>
              Confirm Switch
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Only one academic year can be current at a time. The existing current year will remain intact and have its current flag cleared.
        </p>
      </Modal>

      {/* Archive / Restore Confirmation Modal */}
      <Modal
        isOpen={archiveModal.open}
        onClose={() => setArchiveModal({ open: false, year: null })}
        title={archiveModal.year?.status === 'archived' ? 'Restore Academic Year' : 'Archive Academic Year'}
        footer={
          <>
            <Button variant="outline" onClick={() => setArchiveModal({ open: false, year: null })}>
              Cancel
            </Button>
            <Button
              variant={archiveModal.year?.status === 'archived' ? 'success' : 'danger'}
              onClick={handleArchiveToggle}
              isLoading={actionLoading}
            >
              {archiveModal.year?.status === 'archived' ? 'Restore to Active' : 'Confirm Archive'}
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          {archiveModal.year?.status === 'archived'
            ? `Restore '${archiveModal.year?.name}' back to active status?`
            : `Archive '${archiveModal.year?.name}'? Historical sections and student references are preserved safely.`}
        </p>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, year: null })}
        title="Delete Academic Year"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModal({ open: false, year: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} isLoading={actionLoading}>
              Delete Year
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          <p>
            Deleting <strong>{deleteModal.year?.name}</strong> is only allowed if it is not the current year and is not referenced by any sections, students, allocations, or timetable slots. Otherwise, archive it instead.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default AcademicYearsPage;
