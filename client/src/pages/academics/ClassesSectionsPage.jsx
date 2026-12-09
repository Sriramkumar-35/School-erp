import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Layers,
  Grid,
  PlusCircle,
  Search,
  RotateCcw,
  Edit,
  Trash2,
  UserCheck,
  Power,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import academicsService from '../../services/academicsService';
import teacherService from '../../services/teacherService';
import { classFormSchema, sectionFormSchema } from '../../schemas/academicsSchema';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Modal from '../../components/common/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const ClassesSectionsPage = () => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('classes');

  // Shared Reference Dropdown Data
  const [academicYears, setAcademicYears] = useState([]);
  const [allClasses, setAllClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // Classes State
  const [classSearch, setClassSearch] = useState('');
  const debouncedClassSearch = useDebounce(classSearch, 350);
  const [classStatus, setClassStatus] = useState('');
  const [classPage, setClassPage] = useState(1);
  const [classLimit, setClassLimit] = useState(10);
  const [classes, setClasses] = useState([]);
  const [classPagination, setClassPagination] = useState({ total: 0, totalPages: 1 });
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState('');

  // Sections State
  const [sectionSearch, setSectionSearch] = useState('');
  const debouncedSectionSearch = useDebounce(sectionSearch, 350);
  const [sectionYearFilter, setSectionYearFilter] = useState('');
  const [sectionClassFilter, setSectionClassFilter] = useState('');
  const [sectionStatusFilter, setSectionStatusFilter] = useState('');
  const [sectionPage, setSectionPage] = useState(1);
  const [sectionLimit, setSectionLimit] = useState(10);
  const [sections, setSections] = useState([]);
  const [sectionPagination, setSectionPagination] = useState({ total: 0, totalPages: 1 });
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [sectionsError, setSectionsError] = useState('');

  // Modals
  const [classModal, setClassModal] = useState({ open: false, editing: null });
  const [deleteClassModal, setDeleteClassModal] = useState({ open: false, cls: null });
  const [sectionModal, setSectionModal] = useState({ open: false, editing: null });
  const [assignTeacherModal, setAssignTeacherModal] = useState({
    open: false,
    section: null,
    teacherId: ''
  });
  const [deleteSectionModal, setDeleteSectionModal] = useState({ open: false, section: null });
  const [actionLoading, setActionLoading] = useState(false);

  // Forms
  const classForm = useForm({
    resolver: zodResolver(classFormSchema),
    defaultValues: { name: '', level: 1, description: '', status: 'active' }
  });

  const sectionForm = useForm({
    resolver: zodResolver(sectionFormSchema),
    defaultValues: {
      name: '',
      class: '',
      academicYear: '',
      capacity: 40,
      classTeacher: '',
      roomNumber: '',
      status: 'active'
    }
  });

  // Load lookup options (Academic Years, all Classes, Active Teachers)
  const loadLookups = useCallback(async () => {
    try {
      const [yearsRes, clsRes, teachersRes] = await Promise.all([
        academicsService.getAcademicYears({ limit: 100 }),
        academicsService.getClasses({ limit: 100 }),
        teacherService.getTeachers({ limit: 100, status: 'active' })
      ]);
      const yrs = yearsRes.data.academicYears || [];
      setAcademicYears(yrs);
      setAllClasses(clsRes.data.classes || []);
      setTeachers(teachersRes.data.teachers || []);

      // Default section academic year filter to current year if not set
      const currentYr = yrs.find((y) => y.isCurrent);
      if (currentYr) {
        setSectionYearFilter((prev) => prev || currentYr._id);
      }
    } catch {
      // Non-fatal lookup failure handled individually
    }
  }, []);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  const fetchClasses = useCallback(async () => {
    try {
      setClassesLoading(true);
      setClassesError('');
      const params = { page: classPage, limit: classLimit, sortBy: 'level', sortOrder: 'asc' };
      if (debouncedClassSearch) params.search = debouncedClassSearch;
      if (classStatus) params.status = classStatus;

      const res = await academicsService.getClasses(params);
      setClasses(res.data.classes);
      setClassPagination(res.data.pagination);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load classes';
      setClassesError(msg);
      toast.error(msg);
    } finally {
      setClassesLoading(false);
    }
  }, [classPage, classLimit, debouncedClassSearch, classStatus, toast]);

  const fetchSections = useCallback(async () => {
    try {
      setSectionsLoading(true);
      setSectionsError('');
      const params = { page: sectionPage, limit: sectionLimit, sortBy: 'name', sortOrder: 'asc' };
      if (debouncedSectionSearch) params.search = debouncedSectionSearch;
      if (sectionYearFilter) params.academicYear = sectionYearFilter;
      if (sectionClassFilter) params.class = sectionClassFilter;
      if (sectionStatusFilter) params.status = sectionStatusFilter;

      const res = await academicsService.getSections(params);
      setSections(res.data.sections);
      setSectionPagination(res.data.pagination);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load sections';
      setSectionsError(msg);
      toast.error(msg);
    } finally {
      setSectionsLoading(false);
    }
  }, [
    sectionPage,
    sectionLimit,
    debouncedSectionSearch,
    sectionYearFilter,
    sectionClassFilter,
    sectionStatusFilter,
    toast
  ]);

  useEffect(() => {
    fetchClasses();
  }, [fetchClasses]);

  useEffect(() => {
    fetchSections();
  }, [fetchSections]);

  useEffect(() => {
    setClassPage(1);
  }, [debouncedClassSearch, classStatus]);

  useEffect(() => {
    setSectionPage(1);
  }, [debouncedSectionSearch, sectionYearFilter, sectionClassFilter, sectionStatusFilter]);

  // Class CRUD Handlers
  const openCreateClassModal = () => {
    classForm.reset({ name: '', level: allClasses.length + 1, description: '', status: 'active' });
    setClassModal({ open: true, editing: null });
  };

  const openEditClassModal = (cls) => {
    classForm.reset({
      name: cls.name,
      level: cls.level,
      description: cls.description || '',
      status: cls.status
    });
    setClassModal({ open: true, editing: cls });
  };

  const onClassSubmit = async (data) => {
    try {
      setActionLoading(true);
      if (classModal.editing) {
        await academicsService.updateClass(classModal.editing._id, data);
        toast.success('Class updated successfully');
      } else {
        await academicsService.createClass(data);
        toast.success('Class created successfully');
      }
      setClassModal({ open: false, editing: null });
      fetchClasses();
      loadLookups();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save class');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleClassStatus = async (cls) => {
    const nextStatus = cls.status === 'active' ? 'inactive' : 'active';
    try {
      await academicsService.updateClassStatus(cls._id, nextStatus);
      toast.success(`Class '${cls.name}' marked as ${nextStatus}`);
      fetchClasses();
      loadLookups();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update class status');
    }
  };

  const handleDeleteClass = async () => {
    if (!deleteClassModal.cls) return;
    try {
      setActionLoading(true);
      await academicsService.deleteClass(deleteClassModal.cls._id);
      toast.success('Class deleted successfully');
      setDeleteClassModal({ open: false, cls: null });
      fetchClasses();
      loadLookups();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete class');
    } finally {
      setActionLoading(false);
    }
  };

  // Section CRUD Handlers
  const openCreateSectionModal = () => {
    const currentYr = academicYears.find((y) => y.isCurrent);
    sectionForm.reset({
      name: '',
      class: sectionClassFilter || allClasses[0]?._id || '',
      academicYear: sectionYearFilter || currentYr?._id || academicYears[0]?._id || '',
      capacity: 40,
      classTeacher: '',
      roomNumber: '',
      status: 'active'
    });
    setSectionModal({ open: true, editing: null });
  };

  const openEditSectionModal = (sec) => {
    sectionForm.reset({
      name: sec.name,
      class: sec.class?._id || sec.class || '',
      academicYear: sec.academicYear?._id || sec.academicYear || '',
      capacity: sec.capacity ?? 40,
      classTeacher: sec.classTeacher?._id || '',
      roomNumber: sec.roomNumber || '',
      status: sec.status || 'active'
    });
    setSectionModal({ open: true, editing: sec });
  };

  const onSectionSubmit = async (data) => {
    try {
      setActionLoading(true);
      const payload = {
        ...data,
        classTeacher: data.classTeacher || null
      };
      if (sectionModal.editing) {
        await academicsService.updateSection(sectionModal.editing._id, payload);
        toast.success('Section updated successfully');
      } else {
        await academicsService.createSection(payload);
        toast.success('Section created successfully');
      }
      setSectionModal({ open: false, editing: null });
      fetchSections();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save section');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignTeacher = async () => {
    if (!assignTeacherModal.section) return;
    try {
      setActionLoading(true);
      await academicsService.assignClassTeacher(
        assignTeacherModal.section._id,
        assignTeacherModal.teacherId || null
      );
      toast.success('Class teacher updated successfully');
      setAssignTeacherModal({ open: false, section: null, teacherId: '' });
      fetchSections();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign class teacher');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleSectionStatus = async (sec) => {
    const nextStatus = sec.status === 'active' ? 'inactive' : 'active';
    try {
      await academicsService.updateSectionStatus(sec._id, nextStatus);
      toast.success(`Section '${sec.name}' marked as ${nextStatus}`);
      fetchSections();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update section status');
    }
  };

  const handleDeleteSection = async () => {
    if (!deleteSectionModal.section) return;
    try {
      setActionLoading(true);
      await academicsService.deleteSection(deleteSectionModal.section._id);
      toast.success('Section deleted successfully');
      setDeleteSectionModal({ open: false, section: null });
      fetchSections();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete section');
    } finally {
      setActionLoading(false);
    }
  };

  const classColumns = [
    {
      header: 'Level',
      accessor: 'level',
      render: (row) => (
        <span className="font-mono text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg">
          {row.level}
        </span>
      )
    },
    {
      header: 'Class Name',
      accessor: 'name',
      render: (row) => <span className="font-semibold text-slate-900">{row.name}</span>
    },
    {
      header: 'Description',
      accessor: 'description',
      render: (row) => (
        <span className="text-xs text-slate-500">{row.description || '-'}</span>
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
            title="View Sections for this Class"
            onClick={() => {
              setSectionClassFilter(row._id);
              setActiveTab('sections');
            }}
            className="px-2 py-1 text-xs font-semibold text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
          >
            Sections →
          </button>
          <button
            type="button"
            title="Edit Class"
            onClick={() => openEditClassModal(row)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={row.status === 'active' ? 'Deactivate' : 'Activate'}
            onClick={() => handleToggleClassStatus(row)}
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
          >
            <Power className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete Class"
            onClick={() => setDeleteClassModal({ open: true, cls: row })}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  const sectionColumns = [
    {
      header: 'Section',
      accessor: 'name',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand-100 text-brand-700 font-bold text-xs flex items-center justify-center">
            {row.name}
          </div>
          <div>
            <span className="font-semibold text-slate-900 block">
              {row.class?.name || '-'} – {row.name}
            </span>
            {row.roomNumber && (
              <span className="text-[11px] text-slate-400">Room {row.roomNumber}</span>
            )}
          </div>
        </div>
      )
    },
    {
      header: 'Academic Year',
      accessor: 'academicYear',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">
          {row.academicYear?.name || '-'}
          {row.academicYear?.isCurrent && (
            <Badge variant="success" size="sm" className="ml-1.5">
              Current
            </Badge>
          )}
        </span>
      )
    },
    {
      header: 'Class Teacher',
      accessor: 'classTeacher',
      render: (row) =>
        row.classTeacher ? (
          <div className="text-xs">
            <span className="font-semibold text-slate-800 block">
              {row.classTeacher.firstName} {row.classTeacher.lastName}
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              {row.classTeacher.teacherId}
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              setAssignTeacherModal({ open: true, section: row, teacherId: '' })
            }
            className="text-xs font-semibold text-brand-600 hover:underline"
          >
            + Assign Teacher
          </button>
        )
    },
    {
      header: 'Students / Capacity',
      accessor: 'capacity',
      render: (row) => {
        const enrolled = row.enrolledStudents ?? 0;
        const cap = row.capacity || 40;
        const pct = Math.min(Math.round((enrolled / cap) * 100), 100);
        return (
          <div className="w-32 space-y-1">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-800">{enrolled}</span>
              <span className="text-slate-400">/ {cap}</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  pct >= 90 ? 'bg-rose-500' : 'bg-brand-600'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      }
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
            title="Assign Class Teacher"
            onClick={() =>
              setAssignTeacherModal({
                open: true,
                section: row,
                teacherId: row.classTeacher?._id || ''
              })
            }
            className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
          >
            <UserCheck className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Edit Section"
            onClick={() => openEditSectionModal(row)}
            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            title={row.status === 'active' ? 'Deactivate' : 'Activate'}
            onClick={() => handleToggleSectionStatus(row)}
            className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
          >
            <Power className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Delete Section"
            onClick={() => setDeleteSectionModal({ open: true, section: row })}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  const teacherOptions = teachers.map((t) => ({
    value: t._id,
    label: `${t.firstName} ${t.lastName} (${t.teacherId} • ${t.department})`
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Classes & Sections
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Define grade levels, manage sections per academic year, assign class teachers, and monitor capacity
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="md" icon={PlusCircle} onClick={openCreateClassModal}>
            Add Class
          </Button>
          <Button variant="primary" size="md" icon={PlusCircle} onClick={openCreateSectionModal}>
            Add Section
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/80 pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('classes')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'classes'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Classes ({classPagination.total})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sections')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'sections'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Sections ({sectionPagination.total})</span>
        </button>
      </div>

      {/* CLASSES TAB */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <Input
              placeholder="Search classes (e.g. Grade 10)..."
              icon={Search}
              value={classSearch}
              onChange={(e) => setClassSearch(e.target.value)}
            />
            <Select
              placeholder="All Statuses"
              value={classStatus}
              onChange={(e) => setClassStatus(e.target.value)}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'Inactive' }
              ]}
            />
            <div className="flex justify-end">
              <Button
                variant="ghost"
                size="sm"
                icon={RotateCcw}
                onClick={() => {
                  setClassSearch('');
                  setClassStatus('');
                  setClassPage(1);
                }}
              >
                Reset Filters
              </Button>
            </div>
          </div>

          {classesError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
              <span>{classesError}</span>
              <Button variant="outline" size="sm" onClick={fetchClasses}>
                Retry
              </Button>
            </div>
          )}

          <Table
            columns={classColumns}
            data={classes}
            isLoading={classesLoading}
            emptyMessage="No classes found. Click 'Add Class' to create grade levels."
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Rows per page:</span>
              <select
                value={classLimit}
                onChange={(e) => {
                  setClassLimit(Number(e.target.value));
                  setClassPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <span className="ml-2">
                Total: <strong className="text-slate-700">{classPagination.total}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setClassPage((p) => Math.max(p - 1, 1))}
                disabled={classPage <= 1 || classesLoading}
                icon={ChevronLeft}
              >
                Previous
              </Button>
              <span className="text-xs font-semibold px-3 py-1 bg-white border border-slate-200 rounded-lg">
                {classPage} / {classPagination.totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setClassPage((p) => Math.min(p + 1, classPagination.totalPages))}
                disabled={classPage >= classPagination.totalPages || classesLoading}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* SECTIONS TAB */}
      {activeTab === 'sections' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Input
                placeholder="Search section name (e.g. A)..."
                icon={Search}
                value={sectionSearch}
                onChange={(e) => setSectionSearch(e.target.value)}
              />
              <Select
                placeholder="All Academic Years"
                value={sectionYearFilter}
                onChange={(e) => setSectionYearFilter(e.target.value)}
                options={academicYears.map((y) => ({
                  value: y._id,
                  label: y.isCurrent ? `${y.name} (Current)` : y.name
                }))}
              />
              <Select
                placeholder="All Classes"
                value={sectionClassFilter}
                onChange={(e) => setSectionClassFilter(e.target.value)}
                options={allClasses.map((c) => ({ value: c._id, label: c.name }))}
              />
              <Select
                placeholder="All Statuses"
                value={sectionStatusFilter}
                onChange={(e) => setSectionStatusFilter(e.target.value)}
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
                  setSectionSearch('');
                  setSectionYearFilter('');
                  setSectionClassFilter('');
                  setSectionStatusFilter('');
                  setSectionPage(1);
                }}
              >
                Reset Filters
              </Button>
            </div>
          </div>

          {sectionsError && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
              <span>{sectionsError}</span>
              <Button variant="outline" size="sm" onClick={fetchSections}>
                Retry
              </Button>
            </div>
          )}

          <Table
            columns={sectionColumns}
            data={sections}
            isLoading={sectionsLoading}
            emptyMessage="No sections found matching your filters. Click 'Add Section' to create one."
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Rows per page:</span>
              <select
                value={sectionLimit}
                onChange={(e) => {
                  setSectionLimit(Number(e.target.value));
                  setSectionPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
              <span className="ml-2">
                Total: <strong className="text-slate-700">{sectionPagination.total}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSectionPage((p) => Math.max(p - 1, 1))}
                disabled={sectionPage <= 1 || sectionsLoading}
                icon={ChevronLeft}
              >
                Previous
              </Button>
              <span className="text-xs font-semibold px-3 py-1 bg-white border border-slate-200 rounded-lg">
                {sectionPage} / {sectionPagination.totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSectionPage((p) => Math.min(p + 1, sectionPagination.totalPages))}
                disabled={sectionPage >= sectionPagination.totalPages || sectionsLoading}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create / Edit Class */}
      <Modal
        isOpen={classModal.open}
        onClose={() => setClassModal({ open: false, editing: null })}
        title={classModal.editing ? 'Edit Class' : 'Add New Class'}
      >
        <form onSubmit={classForm.handleSubmit(onClassSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Class Name"
              placeholder="e.g. Grade 10"
              required
              error={classForm.formState.errors.name?.message}
              {...classForm.register('name')}
            />
            <Input
              label="Level / Order"
              type="number"
              min="0"
              required
              error={classForm.formState.errors.level?.message}
              {...classForm.register('level')}
            />
          </div>

          <Input
            label="Description (Optional)"
            placeholder="e.g. High School Grade 10"
            {...classForm.register('description')}
          />

          <Select
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' }
            ]}
            {...classForm.register('status')}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setClassModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={actionLoading}>
              {classModal.editing ? 'Save Class' : 'Create Class'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Delete Class Confirmation */}
      <Modal
        isOpen={deleteClassModal.open}
        onClose={() => setDeleteClassModal({ open: false, cls: null })}
        title="Delete Class"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteClassModal({ open: false, cls: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteClass} isLoading={actionLoading}>
              Delete Class
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          <p>
            Deleting <strong>{deleteClassModal.cls?.name}</strong> is blocked if any sections, students, allocations, or timetable entries reference it. Deactivate it instead if already in use.
          </p>
        </div>
      </Modal>

      {/* Modal: Create / Edit Section */}
      <Modal
        isOpen={sectionModal.open}
        onClose={() => setSectionModal({ open: false, editing: null })}
        title={sectionModal.editing ? 'Edit Section' : 'Add New Section'}
      >
        <form onSubmit={sectionForm.handleSubmit(onSectionSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Academic Year"
              required
              placeholder="Select Academic Year"
              options={academicYears.map((y) => ({
                value: y._id,
                label: y.isCurrent ? `${y.name} (Current)` : y.name
              }))}
              error={sectionForm.formState.errors.academicYear?.message}
              {...sectionForm.register('academicYear')}
            />
            <Select
              label="Class"
              required
              placeholder="Select Class"
              options={allClasses.map((c) => ({ value: c._id, label: c.name }))}
              error={sectionForm.formState.errors.class?.message}
              {...sectionForm.register('class')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Section Name"
              placeholder="e.g. A"
              required
              error={sectionForm.formState.errors.name?.message}
              {...sectionForm.register('name')}
            />
            <Input
              label="Capacity"
              type="number"
              min="1"
              required
              error={sectionForm.formState.errors.capacity?.message}
              {...sectionForm.register('capacity')}
            />
            <Input
              label="Room No."
              placeholder="e.g. 204"
              {...sectionForm.register('roomNumber')}
            />
          </div>

          <Select
            label="Class Teacher (Optional)"
            placeholder="Unassigned"
            options={[{ value: '', label: 'Unassigned' }, ...teacherOptions]}
            {...sectionForm.register('classTeacher')}
          />

          <Select
            label="Status"
            options={[
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' }
            ]}
            {...sectionForm.register('status')}
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button
              variant="outline"
              onClick={() => setSectionModal({ open: false, editing: null })}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={actionLoading}>
              {sectionModal.editing ? 'Save Section' : 'Create Section'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign Class Teacher */}
      <Modal
        isOpen={assignTeacherModal.open}
        onClose={() => setAssignTeacherModal({ open: false, section: null, teacherId: '' })}
        title="Assign Class Teacher"
        description={`Select homeroom / class teacher for ${assignTeacherModal.section?.class?.name || ''} - ${assignTeacherModal.section?.name || ''}`}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() =>
                setAssignTeacherModal({ open: false, section: null, teacherId: '' })
              }
            >
              Cancel
            </Button>
            <Button variant="primary" onClick={handleAssignTeacher} isLoading={actionLoading}>
              Save Assignment
            </Button>
          </>
        }
      >
        <Select
          label="Class Teacher"
          value={assignTeacherModal.teacherId}
          onChange={(e) =>
            setAssignTeacherModal((prev) => ({ ...prev, teacherId: e.target.value }))
          }
          placeholder="Select Teacher"
          options={[{ value: '', label: 'Unassigned' }, ...teacherOptions]}
        />
      </Modal>

      {/* Modal: Delete Section Confirmation */}
      <Modal
        isOpen={deleteSectionModal.open}
        onClose={() => setDeleteSectionModal({ open: false, section: null })}
        title="Delete Section"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setDeleteSectionModal({ open: false, section: null })}
            >
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteSection} isLoading={actionLoading}>
              Delete Section
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          <p>
            Deleting section <strong>{deleteSectionModal.section?.class?.name} – {deleteSectionModal.section?.name}</strong> is blocked if any students, teachers, allocations, or timetable slots reference it.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default ClassesSectionsPage;
