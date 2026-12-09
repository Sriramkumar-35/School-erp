import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookOpen,
  PlusCircle,
  Search,
  RotateCcw,
  Edit,
  Power,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import academicsService from '../../services/academicsService';
import { subjectFormSchema } from '../../schemas/academicsSchema';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const SubjectsPage = () => {
  const toast = useToast();

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [selectedType, setSelectedType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  // Data
  const [subjects, setSubjects] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [formModal, setFormModal] = useState({ open: false, editing: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, subject: null });
  const [actionLoading, setActionLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(subjectFormSchema),
    defaultValues: {
      name: '',
      code: '',
      type: 'core',
      description: '',
      status: 'active'
    }
  });

  const fetchSubjects = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit, sortBy, sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedType) params.type = selectedType;
      if (selectedStatus) params.status = selectedStatus;

      const res = await academicsService.getSubjects(params);
      setSubjects(res.data.subjects);
      setPagination(res.data.pagination);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load subjects';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, debouncedSearch, selectedType, selectedStatus, toast]);

  useEffect(() => {
    fetchSubjects();
  }, [fetchSubjects]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedType, selectedStatus]);

  const openCreateModal = () => {
    reset({ name: '', code: '', type: 'core', description: '', status: 'active' });
    setFormModal({ open: true, editing: null });
  };

  const openEditModal = (sub) => {
    reset({
      name: sub.name,
      code: sub.code,
      type: sub.type,
      description: sub.description || '',
      status: sub.status
    });
    setFormModal({ open: true, editing: sub });
  };

  const onSubmitForm = async (data) => {
    try {
      setActionLoading(true);
      if (formModal.editing) {
        await academicsService.updateSubject(formModal.editing._id, data);
        toast.success('Subject updated successfully');
      } else {
        await academicsService.createSubject(data);
        toast.success('Subject created successfully');
      }
      setFormModal({ open: false, editing: null });
      fetchSubjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save subject');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (sub) => {
    const nextStatus = sub.status === 'active' ? 'inactive' : 'active';
    try {
      await academicsService.updateSubjectStatus(sub._id, nextStatus);
      toast.success(`Subject '${sub.name}' marked as ${nextStatus}`);
      fetchSubjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.subject) return;
    try {
      setActionLoading(true);
      await academicsService.deleteSubject(deleteModal.subject._id);
      toast.success('Subject deleted successfully');
      setDeleteModal({ open: false, subject: null });
      fetchSubjects();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete subject');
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

  const columns = [
    {
      header: 'Code',
      accessor: 'code',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg border border-brand-200/60">
          {row.code}
        </span>
      )
    },
    {
      header: 'Subject Name',
      accessor: 'name',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4 text-brand-600" />
          </div>
          <div>
            <span className="font-semibold text-slate-900 block">{row.name}</span>
            {row.description && (
              <span className="text-[11px] text-slate-400">{row.description}</span>
            )}
          </div>
        </div>
      )
    },
    {
      header: 'Type',
      accessor: 'type',
      sortable: true,
      render: (row) => (
        <Badge variant={row.type} size="sm" className="capitalize">
          {row.type}
        </Badge>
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
          <button
            type="button"
            title="Edit Subject"
            onClick={() => openEditModal(row)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={row.status === 'active' ? 'Deactivate' : 'Activate'}
            onClick={() => handleToggleStatus(row)}
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
          >
            <Power className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete Subject"
            onClick={() => setDeleteModal({ open: true, subject: row })}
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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Subjects Catalog</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage core, elective, and co-curricular subjects with unique subject codes
          </p>
        </div>
        <Button variant="primary" size="md" icon={PlusCircle} onClick={openCreateModal}>
          Add Subject
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search by subject name or code..."
              icon={Search}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select
            placeholder="All Types"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            options={[
              { value: 'core', label: 'Core' },
              { value: 'elective', label: 'Elective' },
              { value: 'co-curricular', label: 'Co-Curricular' }
            ]}
          />
          <Select
            placeholder="All Statuses"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' }
            ]}
          />
        </div>
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            onClick={() => {
              setSearchTerm('');
              setSelectedType('');
              setSelectedStatus('');
              setPage(1);
            }}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchSubjects}>
            Retry
          </Button>
        </div>
      )}

      {/* Table */}
      <Table
        columns={columns}
        data={subjects}
        isLoading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        emptyMessage="No subjects found. Click 'Add Subject' to build the curriculum catalog."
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
            <option value={50}>50</option>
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
        title={formModal.editing ? 'Edit Subject' : 'Add New Subject'}
      >
        <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Subject Name"
              placeholder="e.g. Mathematics"
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label="Subject Code"
              placeholder="e.g. MATH-101"
              required
              error={errors.code?.message}
              {...register('code')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Type"
              options={[
                { value: 'core', label: 'Core' },
                { value: 'elective', label: 'Elective' },
                { value: 'co-curricular', label: 'Co-Curricular' }
              ]}
              error={errors.type?.message}
              {...register('type')}
            />
            <Select
              label="Status"
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' }
              ]}
              {...register('status')}
            />
          </div>

          <Input
            label="Description (Optional)"
            placeholder="Brief syllabus or notes"
            {...register('description')}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setFormModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={actionLoading}>
              {formModal.editing ? 'Save Subject' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, subject: null })}
        title="Delete Subject"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModal({ open: false, subject: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} isLoading={actionLoading}>
              Delete Subject
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          <p>
            Deleting <strong>{deleteModal.subject?.name} ({deleteModal.subject?.code})</strong> is blocked if it is referenced by teachers, allocations, or timetable entries.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default SubjectsPage;
