import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Filter,
  RotateCcw,
  PlusCircle,
  Eye,
  Edit,
  Trash2,
  Archive,
  RefreshCw,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import studentService from '../../services/studentService';
import academicsService from '../../services/academicsService';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const StudentListPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // Filters & Pagination State
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 400);

  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [showArchived, setShowArchived] = useState(false);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  // Data State
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(false);

  // Dynamic Class/Section Filter Options
  const [academicClasses, setAcademicClasses] = useState([]);
  const [academicSections, setAcademicSections] = useState([]);

  useEffect(() => {
    const loadFilters = async () => {
      try {
        const [clsRes, secRes] = await Promise.all([
          academicsService.getClasses({ limit: 100, status: 'active' }),
          academicsService.getSections({ limit: 100, status: 'active' })
        ]);
        setAcademicClasses(clsRes.data.classes || []);
        setAcademicSections(secRes.data.sections || []);
      } catch {
        // Fallback to static options below
      }
    };
    loadFilters();
  }, []);

  // Modals State
  const [statusModal, setStatusModal] = useState({ open: false, student: null, newStatus: 'active' });
  const [archiveModal, setArchiveModal] = useState({ open: false, student: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, student: null });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        sortBy,
        sortOrder,
        isArchived: showArchived
      };

      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedGrade) params.classRef = selectedGrade;
      if (selectedSection) params.section = selectedSection;
      if (selectedStatus) params.status = selectedStatus;

      const res = await studentService.getStudents(params);
      setStudents(res.data.students);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load students list');
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, sortOrder, showArchived, debouncedSearch, selectedGrade, selectedSection, selectedStatus]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  // Reset page when search or filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedGrade, selectedSection, selectedStatus, showArchived]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedGrade('');
    setSelectedSection('');
    setSelectedStatus('');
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

  // Status Change Execution
  const handleUpdateStatus = async () => {
    if (!statusModal.student) return;
    try {
      setActionLoading(true);
      await studentService.updateStatus(statusModal.student._id, statusModal.newStatus);
      toast.success(`Status updated to '${statusModal.newStatus}'`);
      setStatusModal({ open: false, student: null, newStatus: 'active' });
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  // Archive / Restore Execution
  const handleToggleArchive = async () => {
    if (!archiveModal.student) return;
    try {
      setActionLoading(true);
      await studentService.toggleArchive(archiveModal.student._id, !archiveModal.student.isArchived);
      const action = archiveModal.student.isArchived ? 'restored' : 'archived';
      toast.success(`Student successfully ${action}`);
      setArchiveModal({ open: false, student: null });
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update archive status');
    } finally {
      setActionLoading(false);
    }
  };

  // Permanent Delete Execution (with archive safety guard)
  const handleDeleteStudent = async () => {
    if (!deleteModal.student) return;
    try {
      setActionLoading(true);
      await studentService.deleteStudent(deleteModal.student._id);
      toast.success('Student record deleted permanently');
      setDeleteModal({ open: false, student: null });
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete student');
    } finally {
      setActionLoading(false);
    }
  };

  // Table Columns Definition
  const columns = [
    {
      header: 'Student',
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
              to={`/students/${row._id}`}
              className="font-semibold text-slate-900 hover:text-brand-600 transition-colors block text-sm"
            >
              {row.firstName} {row.lastName}
            </Link>
            <span className="text-xs text-slate-400 font-mono">
              Adm: {row.admissionNumber}
            </span>
          </div>
        </div>
      )
    },
    {
      header: 'Student ID',
      accessor: 'studentId',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg border border-brand-200/60">
          {row.studentId}
        </span>
      )
    },
    {
      header: 'Grade & Section',
      accessor: 'grade',
      sortable: true,
      render: (row) => (
        <div className="text-xs">
          <span className="font-medium text-slate-800">{row.classRef?.name || row.grade}</span>
          <span className="text-slate-400 ml-1.5 font-bold">
            Sec {row.sectionRef?.name || row.section}
          </span>
          {(row.academicYearRef?.name || row.academicYear) && (
            <p className="text-[11px] text-slate-400">
              {row.academicYearRef?.name || row.academicYear}
              {row.rollNumber ? ` • Roll: ${row.rollNumber}` : ''}
            </p>
          )}
        </div>
      )
    },
    {
      header: 'Gender',
      accessor: 'gender',
      render: (row) => <span className="text-xs text-slate-600">{row.gender}</span>
    },
    {
      header: 'Attendance',
      accessor: 'attendanceSummary',
      render: (row) => {
        const sum = row.attendanceSummary;
        if (!sum || sum.countedDays === 0) {
          return <span className="text-xs text-slate-400">-</span>;
        }
        return (
          <Badge variant={sum.percentage >= 75 ? 'present' : 'absent'} size="sm">
            {sum.percentage}%
          </Badge>
        );
      }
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
      header: 'Admission Date',
      accessor: 'admissionDate',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-500">
          {new Date(row.admissionDate || row.createdAt).toLocaleDateString()}
        </span>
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
            to={`/students/${row._id}`}
            title="View Profile"
            className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
          >
            <Eye className="w-4 h-4" />
          </Link>

          <Link
            to={`/students/${row._id}/edit`}
            title="Edit Details"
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
                student: row,
                newStatus: row.status
              })
            }
            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
          >
            <CheckCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            title={row.isArchived ? 'Restore Student' : 'Archive Student'}
            onClick={() => setArchiveModal({ open: true, student: row })}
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
            onClick={() => setDeleteModal({ open: true, student: row })}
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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Students Directory</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage all enrolled students, search records, update status, and track profiles
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/students/new">
            <Button variant="primary" size="md" icon={PlusCircle}>
              Enroll New Student
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search Box */}
          <div className="lg:col-span-2">
            <Input
              placeholder="Search by name, ID, or admission no..."
              icon={Search}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Class Filter */}
          <Select
            placeholder="All Classes"
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            options={academicClasses.map((c) => ({ value: c._id, label: c.name }))}
          />

          {/* Section Filter */}
          <Select
            placeholder="All Sections"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            options={Array.from(
              new Set(
                academicSections
                  .filter((s) => !selectedGrade || String(s.class?._id || s.class) === selectedGrade)
                  .map((s) => s.name)
              )
            ).sort()}
          />

          {/* Status Filter */}
          <Select
            placeholder="All Statuses"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
              { value: 'transferred', label: 'Transferred' }
            ]}
          />
        </div>

        {/* Filter Toolbar Options */}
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

          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            icon={RotateCcw}
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* Main Table */}
      <Table
        columns={columns}
        data={students}
        isLoading={loading}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        emptyMessage={
          debouncedSearch || selectedGrade || selectedSection || selectedStatus
            ? 'No students found matching your filters.'
            : 'No students enrolled yet. Click "Enroll New Student" to get started.'
        }
      />

      {/* Pagination Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Rows per page:</span>
          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span className="ml-2">
            Showing{' '}
            <strong className="text-slate-700">
              {students.length > 0 ? (page - 1) * limit + 1 : 0}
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
        onClose={() => setStatusModal({ open: false, student: null, newStatus: 'active' })}
        title="Update Student Status"
        description={`Change enrollment status for ${statusModal.student?.firstName} ${statusModal.student?.lastName} (${statusModal.student?.studentId})`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setStatusModal({ open: false, student: null, newStatus: 'active' })}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleUpdateStatus}
              isLoading={actionLoading}
            >
              Confirm Update
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <label className="text-xs font-semibold text-slate-700 block">Select New Status</label>
          <div className="grid grid-cols-3 gap-3">
            {['active', 'inactive', 'transferred'].map((st) => (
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
                {st}
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Modal 2: Archive / Restore Confirmation */}
      <Modal
        isOpen={archiveModal.open}
        onClose={() => setArchiveModal({ open: false, student: null })}
        title={archiveModal.student?.isArchived ? 'Restore Student' : 'Archive Student'}
        description={`Are you sure you want to ${
          archiveModal.student?.isArchived ? 'restore' : 'archive'
        } ${archiveModal.student?.firstName} ${archiveModal.student?.lastName}?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setArchiveModal({ open: false, student: null })}
            >
              Cancel
            </Button>
            <Button
              variant={archiveModal.student?.isArchived ? 'success' : 'danger'}
              onClick={handleToggleArchive}
              isLoading={actionLoading}
            >
              {archiveModal.student?.isArchived ? 'Restore Record' : 'Archive Record'}
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          {archiveModal.student?.isArchived
            ? 'Restoring will make this student visible again in the active directory and count towards enrollment metrics.'
            : 'Archiving hides the student from the regular active list. You can restore them anytime or permanently delete them once archived.'}
        </p>
      </Modal>

      {/* Modal 3: Permanent Delete Guard */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, student: null })}
        title="Permanent Student Deletion"
        description={`Delete record of ${deleteModal.student?.firstName} ${deleteModal.student?.lastName}?`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteModal({ open: false, student: null })}
            >
              Cancel
            </Button>
            {deleteModal.student?.isArchived ? (
              <Button
                variant="danger"
                onClick={handleDeleteStudent}
                isLoading={actionLoading}
              >
                Delete Permanently
              </Button>
            ) : (
              <Button
                variant="warning"
                onClick={async () => {
                  try {
                    setActionLoading(true);
                    await studentService.toggleArchive(deleteModal.student._id, true);
                    toast.info('Student archived. You may now permanently delete.');
                    setDeleteModal((prev) => ({
                      ...prev,
                      student: { ...prev.student, isArchived: true }
                    }));
                  } catch (e) {
                    toast.error('Failed to archive student');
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
        {deleteModal.student?.isArchived ? (
          <div className="flex items-start gap-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
            <p>
              <strong>Caution:</strong> This action cannot be undone. All personal records, documents, and profile data will be permanently removed from the database and Cloudinary storage.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold mb-1">Archive Safety Guard Active:</p>
              <p>
                Active students cannot be deleted directly. The system requires archiving the student record first to prevent accidental loss of active student profiles.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentListPage;
