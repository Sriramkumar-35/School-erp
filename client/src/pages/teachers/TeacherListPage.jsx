import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  PlusCircle,
  Eye,
  Edit,
  Trash2,
  Archive,
  CheckCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import teacherService from '../../services/teacherService';
import academicsService from '../../services/academicsService';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

const DEPARTMENT_OPTIONS = [
  'Mathematics',
  'Science',
  'English',
  'Social Studies',
  'Computer Science',
  'Languages',
  'Physical Education',
  'Arts & Music',
  'Administration'
];

export const TeacherListPage = () => {
  const toast = useToast();

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);

  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [designationFilter, setDesignationFilter] = useState('');
  const debouncedDesignation = useDebounce(designationFilter, 400);
  const [selectedEmploymentType, setSelectedEmploymentType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Data
  const [teachers, setTeachers] = useState([]);
  const [academicSubjects, setAcademicSubjects] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    academicsService
      .getSubjects({ limit: 100, status: 'active' })
      .then((res) => setAcademicSubjects(res.data.subjects || []))
      .catch(() => {});
  }, []);

  // Modals
  const [statusModal, setStatusModal] = useState({ open: false, teacher: null, newStatus: 'active' });
  const [archiveModal, setArchiveModal] = useState({ open: false, teacher: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, teacher: null });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchTeachers = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = {
        page,
        limit,
        sortBy,
        sortOrder,
        isArchived: showArchived
      };

      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedDepartment) params.department = selectedDepartment;
      if (debouncedDesignation) params.designation = debouncedDesignation;
      if (selectedEmploymentType) params.employmentType = selectedEmploymentType;
      if (selectedStatus) params.status = selectedStatus;
      if (selectedSubject) params.subject = selectedSubject;

      const res = await teacherService.getTeachers(params);
      setTeachers(res.data.teachers);
      setPagination(res.data.pagination);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load teachers list';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, showArchived, debouncedSearch, selectedDepartment, debouncedDesignation, selectedEmploymentType, selectedStatus, selectedSubject]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedDepartment, debouncedDesignation, selectedEmploymentType, selectedStatus, selectedSubject, showArchived]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedDepartment('');
    setDesignationFilter('');
    setSelectedEmploymentType('');
    setSelectedStatus('');
    setSelectedSubject('');
    setShowArchived(false);
    setPage(1);
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleUpdateStatus = async () => {
    if (!statusModal.teacher) return;
    try {
      setActionLoading(true);
      await teacherService.updateStatus(statusModal.teacher._id, statusModal.newStatus);
      toast.success(`Status updated to '${statusModal.newStatus}'`);
      setStatusModal({ open: false, teacher: null, newStatus: 'active' });
      fetchTeachers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!archiveModal.teacher) return;
    try {
      setActionLoading(true);
      await teacherService.toggleArchive(archiveModal.teacher._id, !archiveModal.teacher.isArchived);
      const action = archiveModal.teacher.isArchived ? 'restored' : 'archived';
      toast.success(`Teacher successfully ${action}`);
      setArchiveModal({ open: false, teacher: null });
      fetchTeachers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update archive status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteTeacher = async () => {
    if (!deleteModal.teacher) return;
    try {
      setActionLoading(true);
      await teacherService.deleteTeacher(deleteModal.teacher._id);
      toast.success('Teacher record deleted permanently');
      setDeleteModal({ open: false, teacher: null });
      fetchTeachers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete teacher');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      header: 'Teacher',
      accessor: 'firstName',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center font-bold text-xs text-brand-600">
            {row.avatar?.url ? (
              <img
                src={row.avatar.url}
                alt={row.fullName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              `${row.firstName?.[0] || ''}${row.lastName?.[0] || ''}`
            )}
          </div>
          <div>
            <Link
              to={`/teachers/${row._id}`}
              className="font-semibold text-slate-900 hover:text-brand-600 transition-colors block text-sm"
            >
              {row.firstName} {row.lastName}
            </Link>
            <span className="text-[11px] text-slate-400">{row.email}</span>
          </div>
        </div>
      )
    },
    {
      header: 'Teacher ID',
      accessor: 'teacherId',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg border border-brand-200/60">
          {row.teacherId}
        </span>
      )
    },
    {
      header: 'Employee ID',
      accessor: 'employeeId',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs text-slate-700 font-medium">{row.employeeId}</span>
      )
    },
    {
      header: 'Designation',
      accessor: 'designation',
      sortable: true,
      render: (row) => (
        <div className="text-xs">
          <span className="font-medium text-slate-800 block">{row.designation}</span>
          <Badge variant={row.employmentType} size="sm" className="mt-1">
            {row.employmentType}
          </Badge>
        </div>
      )
    },
    {
      header: 'Department',
      accessor: 'department',
      sortable: true,
      render: (row) => <span className="text-xs font-semibold text-slate-700">{row.department}</span>
    },
    {
      header: 'Subjects & Class',
      accessor: 'subjects',
      render: (row) => {
        const subjectLabels =
          row.subjectRefs?.length > 0
            ? row.subjectRefs.map((sub) => (typeof sub === 'object' ? sub.name : sub))
            : row.subjects || [];
        const classTeacherLabel =
          row.classTeacherSectionRef && typeof row.classTeacherSectionRef === 'object'
            ? `${row.classTeacherSectionRef.class?.name || ''} ${row.classTeacherSectionRef.name || ''}`.trim()
            : row.classTeacherOf;

        return (
          <div className="space-y-1 max-w-[200px]">
            <div className="flex flex-wrap gap-1">
              {subjectLabels.length > 0 ? (
                <>
                  {subjectLabels.slice(0, 2).map((sub, i) => (
                    <Badge key={i} variant="default" size="sm">
                      {sub}
                    </Badge>
                  ))}
                  {subjectLabels.length > 2 && (
                    <Badge variant="primary" size="sm">
                      +{subjectLabels.length - 2}
                    </Badge>
                  )}
                </>
              ) : (
                <span className="text-xs text-slate-400">-</span>
              )}
            </div>
            {classTeacherLabel && (
              <p className="text-[11px] font-medium text-emerald-700">
                Class Teacher: {classTeacherLabel}
              </p>
            )}
          </div>
        );
      }
    },
    {
      header: 'Contact',
      accessor: 'phone',
      render: (row) => <span className="text-xs text-slate-600 font-medium">{row.phone || '-'}</span>
    },
    {
      header: 'Joining Date',
      accessor: 'joiningDate',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-500">
          {new Date(row.joiningDate || row.createdAt).toLocaleDateString()}
        </span>
      )
    },
    {
      header: 'Status',
      accessor: 'status',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={row.status} dot size="sm">
            {row.status}
          </Badge>
          {row.isArchived && (
            <Badge variant="danger" size="sm">
              Archived
            </Badge>
          )}
        </div>
      )
    },
    {
      header: 'Actions',
      accessor: '_id',
      headerClassName: 'text-right sticky right-0 bg-slate-50',
      className: 'text-right sticky right-0 bg-white shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.08)]',
      render: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Link
            to={`/teachers/${row._id}`}
            title="View Profile"
            className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
          >
            <Eye className="w-4 h-4" />
          </Link>

          <Link
            to={`/teachers/${row._id}/edit`}
            title="Edit Teacher"
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
          </Link>

          <button
            type="button"
            title="Change Status"
            onClick={() =>
              setStatusModal({
                open: true,
                teacher: row,
                newStatus: row.status
              })
            }
            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
          >
            <CheckCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            title={row.isArchived ? 'Restore Teacher' : 'Archive Teacher'}
            onClick={() => setArchiveModal({ open: true, teacher: row })}
            className={`p-1.5 rounded-lg transition-colors ${
              row.isArchived
                ? 'text-emerald-600 hover:bg-emerald-50'
                : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50'
            }`}
          >
            <Archive className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Delete Permanently"
            onClick={() => setDeleteModal({ open: true, teacher: row })}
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
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Teachers Directory</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage teaching staff, subjects, class assignments, and employment statuses
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/teachers/new">
            <Button variant="primary" size="md" icon={PlusCircle}>
              Add New Teacher
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search by name, teacher ID, or employee ID..."
              icon={Search}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <Select
            placeholder="All Departments"
            value={selectedDepartment}
            onChange={(e) => setSelectedDepartment(e.target.value)}
            options={DEPARTMENT_OPTIONS}
          />

          <Input
            placeholder="Filter designation..."
            value={designationFilter}
            onChange={(e) => setDesignationFilter(e.target.value)}
          />

          <Select
            placeholder="Employment Type"
            value={selectedEmploymentType}
            onChange={(e) => setSelectedEmploymentType(e.target.value)}
            options={[
              { value: 'full-time', label: 'Full-Time' },
              { value: 'part-time', label: 'Part-Time' },
              { value: 'contract', label: 'Contract' }
            ]}
          />

          <Select
            placeholder="All Statuses"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'on-leave', label: 'On Leave' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'resigned', label: 'Resigned' }
            ]}
          />

          <Select
            placeholder="All Subjects"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            options={academicSubjects.map((sub) => ({
              value: sub.name,
              label: `${sub.name}${sub.code ? ` (${sub.code})` : ''}`
            }))}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700 select-none">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500 border-slate-300"
            />
            <span>Show Archived Records Only</span>
          </label>

          <Button variant="ghost" size="sm" onClick={handleResetFilters} icon={RotateCcw}>
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Error State Banner */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchTeachers}>
            Retry
          </Button>
        </div>
      )}

      {/* Main Table */}
      <Table
        columns={columns}
        data={teachers}
        isLoading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        emptyMessage={
          debouncedSearch || selectedDepartment || selectedEmploymentType || selectedStatus
            ? 'No teachers found matching your filters.'
            : 'No teachers added yet. Click "Add New Teacher" to onboard faculty.'
        }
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
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span className="ml-2">
            Showing{' '}
            <strong className="text-slate-700">
              {teachers.length > 0 ? (page - 1) * limit + 1 : 0}
            </strong>{' '}
            to{' '}
            <strong className="text-slate-700">
              {Math.min(page * limit, pagination.total)}
            </strong>{' '}
            of <strong className="text-slate-700">{pagination.total}</strong> entries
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

      {/* Modal 1: Quick Status Update */}
      <Modal
        isOpen={statusModal.open}
        onClose={() => setStatusModal({ open: false, teacher: null, newStatus: 'active' })}
        title="Update Teacher Status"
        description={`Change status for ${statusModal.teacher?.firstName} ${statusModal.teacher?.lastName} (${statusModal.teacher?.teacherId})`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setStatusModal({ open: false, teacher: null, newStatus: 'active' })}
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleUpdateStatus} isLoading={actionLoading}>
              Confirm Update
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="text-xs font-semibold text-slate-700 block">Select New Status</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {['active', 'on-leave', 'inactive', 'resigned'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusModal((prev) => ({ ...prev, newStatus: st }))}
                className={`p-3 rounded-xl border text-center text-xs font-semibold capitalize transition-all ${
                  statusModal.newStatus === st
                    ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                {st.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Modal 2: Archive / Restore Confirmation */}
      <Modal
        isOpen={archiveModal.open}
        onClose={() => setArchiveModal({ open: false, teacher: null })}
        title={archiveModal.teacher?.isArchived ? 'Restore Teacher' : 'Archive Teacher'}
        description={`Are you sure you want to ${
          archiveModal.teacher?.isArchived ? 'restore' : 'archive'
        } ${archiveModal.teacher?.firstName} ${archiveModal.teacher?.lastName}?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setArchiveModal({ open: false, teacher: null })}
            >
              Cancel
            </Button>
            <Button
              variant={archiveModal.teacher?.isArchived ? 'success' : 'danger'}
              onClick={handleToggleArchive}
              isLoading={actionLoading}
            >
              {archiveModal.teacher?.isArchived ? 'Restore Record' : 'Archive Record'}
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          {archiveModal.teacher?.isArchived
            ? 'Restoring will make this teacher visible again in the active directory.'
            : 'Archiving hides the teacher from the active faculty list. You can restore them anytime or permanently delete once archived.'}
        </p>
      </Modal>

      {/* Modal 3: Permanent Delete Guard */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, teacher: null })}
        title="Permanent Teacher Deletion"
        description={`Delete record of ${deleteModal.teacher?.firstName} ${deleteModal.teacher?.lastName}?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteModal({ open: false, teacher: null })}
            >
              Cancel
            </Button>
            {deleteModal.teacher?.isArchived ? (
              <Button variant="danger" onClick={handleDeleteTeacher} isLoading={actionLoading}>
                Delete Permanently
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={async () => {
                  try {
                    setActionLoading(true);
                    await teacherService.toggleArchive(deleteModal.teacher._id, true);
                    toast.info('Teacher archived. You may now permanently delete.');
                    setDeleteModal((prev) => ({
                      ...prev,
                      teacher: { ...prev.teacher, isArchived: true }
                    }));
                    fetchTeachers();
                  } catch (e) {
                    toast.error('Failed to archive teacher');
                  } finally {
                    setActionLoading(false);
                  }
                }}
                isLoading={actionLoading}
              >
                Archive First
              </Button>
            )}
          </>
        }
      >
        {deleteModal.teacher?.isArchived ? (
          <div className="flex items-start gap-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
            <p>
              <strong>Caution:</strong> This action cannot be undone. All teacher profile records and documents will be permanently removed.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold mb-1">Archive Safety Guard Active:</p>
              <p>
                Active teachers cannot be deleted directly. Archive the teacher record first before permanent deletion.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TeacherListPage;
