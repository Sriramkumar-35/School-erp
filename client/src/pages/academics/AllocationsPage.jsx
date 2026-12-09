import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  GitBranch,
  PlusCircle,
  RotateCcw,
  Edit,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import academicsService from '../../services/academicsService';
import teacherService from '../../services/teacherService';
import { allocationFormSchema } from '../../schemas/academicsSchema';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useToast } from '../../hooks/useToast';

export const AllocationsPage = () => {
  const toast = useToast();

  // Reference lookups
  const [academicYears, setAcademicYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // Filters & Pagination
  const [filterYear, setFilterYear] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterTeacher, setFilterTeacher] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Data
  const [allocations, setAllocations] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Modals
  const [formModal, setFormModal] = useState({ open: false, editing: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, allocation: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [modalError, setModalError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(allocationFormSchema),
    defaultValues: {
      academicYear: '',
      class: '',
      section: '',
      subject: '',
      teacher: '',
      periodsPerWeek: 5,
      status: 'active'
    }
  });

  const watchedYear = watch('academicYear');
  const watchedClass = watch('class');

  // Load lookup dropdown data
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
        setAcademicYears(yrs);
        setClasses(clsRes.data.classes || []);
        setSections(secRes.data.sections || []);
        setSubjects(subRes.data.subjects || []);
        setTeachers(tchRes.data.teachers || []);

        const currentYr = yrs.find((y) => y.isCurrent);
        if (currentYr) {
          setFilterYear((prev) => prev || currentYr._id);
        }
      } catch {
        toast.error('Failed to load academic lookup options');
      }
    };
    loadLookups();
  }, [toast]);

  const fetchAllocations = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit };
      if (filterYear) params.academicYear = filterYear;
      if (filterClass) params.class = filterClass;
      if (filterSection) params.section = filterSection;
      if (filterSubject) params.subject = filterSubject;
      if (filterTeacher) params.teacher = filterTeacher;

      const res = await academicsService.getAllocations(params);
      setAllocations(res.data.allocations);
      setPagination(res.data.pagination);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load subject allocations';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, filterYear, filterClass, filterSection, filterSubject, filterTeacher, toast]);

  useEffect(() => {
    fetchAllocations();
  }, [fetchAllocations]);

  useEffect(() => {
    setPage(1);
  }, [filterYear, filterClass, filterSection, filterSubject, filterTeacher]);

  // Filtered sections for filter bar
  const filterSectionOptions = useMemo(() => {
    return sections.filter((s) => {
      const matchYear = !filterYear || String(s.academicYear?._id || s.academicYear) === filterYear;
      const matchClass = !filterClass || String(s.class?._id || s.class) === filterClass;
      return matchYear && matchClass;
    });
  }, [sections, filterYear, filterClass]);

  // Filtered sections for Modal form
  const formSectionOptions = useMemo(() => {
    return sections.filter((s) => {
      const matchYear = !watchedYear || String(s.academicYear?._id || s.academicYear) === watchedYear;
      const matchClass = !watchedClass || String(s.class?._id || s.class) === watchedClass;
      return matchYear && matchClass;
    });
  }, [sections, watchedYear, watchedClass]);

  const openCreateModal = () => {
    const currentYr = academicYears.find((y) => y.isCurrent);
    setModalError('');
    reset({
      academicYear: filterYear || currentYr?._id || academicYears[0]?._id || '',
      class: filterClass || classes[0]?._id || '',
      section: '',
      subject: '',
      teacher: '',
      periodsPerWeek: 5,
      status: 'active'
    });
    setFormModal({ open: true, editing: null });
  };

  const openEditModal = (alloc) => {
    setModalError('');
    reset({
      academicYear: alloc.academicYear?._id || alloc.academicYear || '',
      class: alloc.class?._id || alloc.class || '',
      section: alloc.section?._id || alloc.section || '',
      subject: alloc.subject?._id || alloc.subject || '',
      teacher: alloc.teacher?._id || alloc.teacher || '',
      periodsPerWeek: alloc.periodsPerWeek ?? 5,
      status: alloc.status || 'active'
    });
    setFormModal({ open: true, editing: alloc });
  };

  const onSubmitForm = async (data) => {
    try {
      setActionLoading(true);
      setModalError('');
      if (formModal.editing) {
        await academicsService.updateAllocation(formModal.editing._id, data);
        toast.success('Subject allocation updated');
      } else {
        await academicsService.createAllocation(data);
        toast.success('Subject & teacher allocated successfully');
      }
      setFormModal({ open: false, editing: null });
      fetchAllocations();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save allocation';
      setModalError(msg);
      toast.error(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.allocation) return;
    try {
      setActionLoading(true);
      await academicsService.deleteAllocation(deleteModal.allocation._id);
      toast.success('Allocation removed successfully');
      setDeleteModal({ open: false, allocation: null });
      fetchAllocations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove allocation');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      header: 'Class & Section',
      accessor: 'class',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center shrink-0">
            {row.section?.name || '-'}
          </div>
          <div>
            <span className="font-semibold text-slate-900 block">
              {row.class?.name || '-'} – {row.section?.name || '-'}
            </span>
            <span className="text-[11px] text-slate-400">
              {row.academicYear?.name || '-'}
            </span>
          </div>
        </div>
      )
    },
    {
      header: 'Subject',
      accessor: 'subject',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-800 block">
            {row.subject?.name || '-'}
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-[11px] font-mono text-slate-500">
              {row.subject?.code}
            </span>
            {row.subject?.type && (
              <Badge variant={row.subject.type} size="sm">
                {row.subject.type}
              </Badge>
            )}
          </div>
        </div>
      )
    },
    {
      header: 'Assigned Teacher',
      accessor: 'teacher',
      render: (row) => (
        <div>
          <span className="font-semibold text-slate-900 block">
            {row.teacher ? `${row.teacher.firstName} ${row.teacher.lastName}` : '-'}
          </span>
          <span className="text-[11px] text-slate-400">
            {row.teacher?.teacherId} • {row.teacher?.department}
          </span>
        </div>
      )
    },
    {
      header: 'Periods / Week',
      accessor: 'periodsPerWeek',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
          {row.periodsPerWeek} / wk
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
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
            title="Edit Allocation"
            onClick={() => openEditModal(row)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Remove Allocation"
            onClick={() => setDeleteModal({ open: true, allocation: row })}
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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Teacher & Subject Allocations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Assign subjects and subject teachers to each class section per academic year
          </p>
        </div>
        <Button variant="primary" size="md" icon={PlusCircle} onClick={openCreateModal}>
          Assign Subject Teacher
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Select
            placeholder="All Academic Years"
            value={filterYear}
            onChange={(e) => {
              setFilterYear(e.target.value);
              setFilterSection('');
            }}
            options={academicYears.map((y) => ({
              value: y._id,
              label: y.isCurrent ? `${y.name} (Current)` : y.name
            }))}
          />
          <Select
            placeholder="All Classes"
            value={filterClass}
            onChange={(e) => {
              setFilterClass(e.target.value);
              setFilterSection('');
            }}
            options={classes.map((c) => ({ value: c._id, label: c.name }))}
          />
          <Select
            placeholder="All Sections"
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            options={filterSectionOptions.map((s) => ({
              value: s._id,
              label: `${s.class?.name || ''} – ${s.name}`
            }))}
          />
          <Select
            placeholder="All Subjects"
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            options={subjects.map((sub) => ({
              value: sub._id,
              label: `${sub.code} – ${sub.name}`
            }))}
          />
          <Select
            placeholder="All Teachers"
            value={filterTeacher}
            onChange={(e) => setFilterTeacher(e.target.value)}
            options={teachers.map((t) => ({
              value: t._id,
              label: `${t.firstName} ${t.lastName}`
            }))}
          />
        </div>
        <div className="flex justify-end pt-2 border-t border-slate-100">
          <Button
            variant="ghost"
            size="sm"
            icon={RotateCcw}
            onClick={() => {
              setFilterYear('');
              setFilterClass('');
              setFilterSection('');
              setFilterSubject('');
              setFilterTeacher('');
              setPage(1);
            }}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchAllocations}>
            Retry
          </Button>
        </div>
      )}

      <Table
        columns={columns}
        data={allocations}
        isLoading={loading}
        emptyMessage="No subject allocations found. Click 'Assign Subject Teacher' to create one."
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
        title={formModal.editing ? 'Edit Subject Allocation' : 'Assign Subject & Teacher'}
        description="Preventing duplicate subject assignments in the same section and academic year."
      >
        <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4">
          {modalError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Academic Year"
              required
              placeholder="Select Academic Year"
              options={academicYears.map((y) => ({
                value: y._id,
                label: y.isCurrent ? `${y.name} (Current)` : y.name
              }))}
              error={errors.academicYear?.message}
              {...register('academicYear', {
                onChange: () => setValue('section', '')
              })}
            />
            <Select
              label="Class"
              required
              placeholder="Select Class"
              options={classes.map((c) => ({ value: c._id, label: c.name }))}
              error={errors.class?.message}
              {...register('class', {
                onChange: () => setValue('section', '')
              })}
            />
          </div>

          <Select
            label="Section"
            required
            placeholder={
              formSectionOptions.length > 0
                ? 'Select Section'
                : 'No sections found for selected class & year'
            }
            options={formSectionOptions.map((s) => ({
              value: s._id,
              label: `${s.class?.name || ''} – Section ${s.name}`
            }))}
            error={errors.section?.message}
            {...register('section')}
          />

          <Select
            label="Subject"
            required
            placeholder="Select Subject"
            options={subjects.map((sub) => ({
              value: sub._id,
              label: `${sub.code} – ${sub.name} (${sub.type})`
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Periods Per Week"
              type="number"
              min="1"
              max="40"
              required
              error={errors.periodsPerWeek?.message}
              {...register('periodsPerWeek')}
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

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setFormModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={actionLoading} icon={GitBranch}>
              {formModal.editing ? 'Save Changes' : 'Save Allocation'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, allocation: null })}
        title="Remove Subject Allocation"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModal({ open: false, allocation: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete} isLoading={actionLoading}>
              Remove Allocation
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Remove allocation of{' '}
          <strong>{deleteModal.allocation?.subject?.name}</strong> taught by{' '}
          <strong>
            {deleteModal.allocation?.teacher?.firstName}{' '}
            {deleteModal.allocation?.teacher?.lastName}
          </strong>{' '}
          for{' '}
          <strong>
            {deleteModal.allocation?.class?.name} – {deleteModal.allocation?.section?.name}
          </strong>
          ?
        </p>
      </Modal>
    </div>
  );
};

export default AllocationsPage;
