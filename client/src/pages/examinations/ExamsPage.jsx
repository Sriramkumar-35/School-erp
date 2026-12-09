import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  PlusCircle,
  Search,
  RotateCcw,
  CalendarDays,
  FileSpreadsheet,
  Lock,
  Unlock,
  Send,
  Edit,
  Archive,
  Trash2,
  EyeOff
} from 'lucide-react';
import examinationService from '../../services/examinationService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import {
  ExamLockModal,
  ExamPublishPreviewModal,
  ExamUnpublishModal
} from '../../components/examinations/ExamLifecycleModals';
import { formatExamDateDisplay, toISTDateInput } from '../../utils/examinationHelpers';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const ExamsPage = () => {
  const toast = useToast();

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [filterYear, setFilterYear] = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);

  // Reference lists
  const [academicYears, setAcademicYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [examTypes, setExamTypes] = useState([]);
  const [gradingScales, setGradingScales] = useState([]);

  // Data
  const [exams, setExams] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Create / Edit Form Modal
  const [formModal, setFormModal] = useState({ open: false, editing: null });
  const [formData, setFormData] = useState({
    name: '',
    examType: '',
    academicYear: '',
    class: '',
    gradingScale: '',
    startDate: '',
    endDate: '',
    status: 'scheduled',
    description: ''
  });
  const [saving, setSaving] = useState(false);

  // Lifecycle & Delete Modals
  const [lockModal, setLockModal] = useState({ open: false, exam: null });
  const [publishModal, setPublishModal] = useState({ open: false, exam: null });
  const [unpublishModal, setUnpublishModal] = useState({ open: false, exam: null });
  const [archiveModal, setArchiveModal] = useState({ open: false, exam: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, exam: null });
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      academicsService.getAcademicYears({ limit: 100 }),
      academicsService.getClasses({ limit: 100, status: 'active' }),
      examinationService.getExamTypes({ limit: 100, status: 'active' }),
      examinationService.getGradingScales({ limit: 100, status: 'active' })
    ])
      .then(([yrRes, clsRes, etRes, gsRes]) => {
        setAcademicYears(yrRes.data.academicYears || []);
        setClasses(clsRes.data.classes || []);
        setExamTypes(etRes.data.examTypes || []);
        setGradingScales(gsRes.data.gradingScales || []);
      })
      .catch(() => {});
  }, []);

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { page, limit: 12, sortBy: 'startDate', sortOrder: 'desc' };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterYear) params.academicYear = filterYear;
      if (filterClass) params.class = filterClass;
      if (filterStatus) params.status = filterStatus;

      const res = await examinationService.getExams(params);
      setExams(res.data.exams || []);
      setPagination(res.data.pagination || { total: 0, totalPages: 1 });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load examinations';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filterYear, filterClass, filterStatus, toast]);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setFilterYear('');
    setFilterClass('');
    setFilterStatus('');
    setPage(1);
  };

  const openCreateModal = () => {
    const currentYear = academicYears.find((y) => y.isCurrent) || academicYears[0];
    const defaultScale = gradingScales.find((s) => s.isDefault) || gradingScales[0];
    setFormData({
      name: '',
      examType: examTypes[0]?._id || '',
      academicYear: currentYear?._id || '',
      class: classes[0]?._id || '',
      gradingScale: defaultScale?._id || '',
      startDate: '',
      endDate: '',
      status: 'scheduled',
      description: ''
    });
    setFormModal({ open: true, editing: null });
  };

  const openEditModal = (exam) => {
    setFormData({
      name: exam.name || '',
      examType: exam.examType?._id || exam.examType || '',
      academicYear: exam.academicYear?._id || exam.academicYear || '',
      class: exam.class?._id || exam.class || '',
      gradingScale: exam.gradingScale?._id || exam.gradingScale || '',
      startDate: toISTDateInput(exam.startDate),
      endDate: toISTDateInput(exam.endDate),
      status: exam.status === 'published' || exam.status === 'archived' ? 'completed' : exam.status,
      description: exam.description || ''
    });
    setFormModal({ open: true, editing: exam });
  };

  const handleSaveExam = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.examType || !formData.academicYear || !formData.class) {
      toast.error('Please fill in all required exam fields.');
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      toast.error('Start date and end date are required.');
      return;
    }
    if (formData.endDate < formData.startDate) {
      toast.error('End date must be on or after start date.');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      examType: formData.examType,
      academicYear: formData.academicYear,
      class: formData.class,
      ...(formData.gradingScale ? { gradingScale: formData.gradingScale } : {}),
      startDate: formData.startDate,
      endDate: formData.endDate,
      status: formData.status,
      description: formData.description.trim()
    };

    try {
      setSaving(true);
      if (formModal.editing) {
        await examinationService.updateExam(formModal.editing._id, payload);
        toast.success('Exam updated successfully');
      } else {
        await examinationService.createExam(payload);
        toast.success('Exam created successfully');
      }
      setFormModal({ open: false, editing: null });
      fetchExams();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save exam');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveModal.exam) return;
    try {
      setActionLoading(true);
      await examinationService.archiveExam(archiveModal.exam._id, { reason: 'Archived via UI' });
      toast.success(`Archived '${archiveModal.exam.name}'`);
      setArchiveModal({ open: false, exam: null });
      fetchExams();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to archive exam');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.exam) return;
    try {
      setActionLoading(true);
      await examinationService.deleteExam(deleteModal.exam._id);
      toast.success('Exam deleted permanently');
      setDeleteModal({ open: false, exam: null });
      fetchExams();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete exam with subjects or marks');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Examinations</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create exams, manage schedules, lock marks, and preview & publish results
          </p>
        </div>
        <Button variant="primary" size="sm" icon={PlusCircle} onClick={openCreateModal}>
          Create Exam
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <Input
              label="Search Exams"
              placeholder="Search exam name..."
              icon={Search}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="lg:col-span-3">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Academic Year</label>
            <select
              value={filterYear}
              onChange={(e) => {
                setFilterYear(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Academic Years</option>
              {academicYears.map((y) => (
                <option key={y._id} value={y._id}>
                  {y.name} {y.isCurrent ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Class</label>
            <select
              value={filterClass}
              onChange={(e) => {
                setFilterClass(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Status</label>
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Active Exams</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="lg:col-span-1 flex justify-end">
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleResetFilters}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchExams}>
            Retry
          </Button>
        </div>
      )}

      {/* Exam Cards List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : exams.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No examinations match your filters</p>
            <p className="mt-1">Create an exam to set up its subject timetable and marks entry.</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {exams.map((exam) => (
            <Card key={exam._id}>
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{exam.name}</h3>
                    <Badge variant={exam.status} size="sm" dot>
                      {exam.status}
                    </Badge>
                    {exam.isMarksLocked && (
                      <Badge variant="warning" size="sm">
                        <Lock className="w-3 h-3" /> Marks Locked
                      </Badge>
                    )}
                    {exam.examType?.name && (
                      <Badge variant="default" size="sm">
                        {exam.examType.name}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      Class: <strong className="text-slate-800">{exam.class?.name || '-'}</strong>
                    </span>
                    <span>
                      Year:{' '}
                      <strong className="text-slate-800">{exam.academicYear?.name || '-'}</strong>
                    </span>
                    <span>
                      Dates:{' '}
                      <strong className="text-slate-800">
                        {formatExamDateDisplay(exam.startDate)} – {formatExamDateDisplay(exam.endDate)}
                      </strong>
                    </span>
                    <span>
                      Scale:{' '}
                      <strong className="text-slate-800">{exam.gradingScale?.name || '-'}</strong>
                    </span>
                    <span>
                      Scheduled Subjects:{' '}
                      <strong className="text-brand-700">{exam.subjectCount || 0}</strong>
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link to={`/examinations/exams/${exam._id}/schedule`}>
                    <Button variant="outline" size="sm" icon={CalendarDays}>
                      Schedule
                    </Button>
                  </Link>
                  <Link to={`/examinations/marks?examId=${exam._id}`}>
                    <Button variant="outline" size="sm" icon={FileSpreadsheet}>
                      Enter Marks
                    </Button>
                  </Link>

                  {!exam.published && exam.status !== 'archived' && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={exam.isMarksLocked ? Unlock : Lock}
                      onClick={() => setLockModal({ open: true, exam })}
                    >
                      {exam.isMarksLocked ? 'Unlock' : 'Lock Marks'}
                    </Button>
                  )}

                  {!exam.published && exam.status !== 'archived' && (
                    <Button
                      variant="primary"
                      size="sm"
                      icon={Send}
                      onClick={() => setPublishModal({ open: true, exam })}
                    >
                      Preview & Publish
                    </Button>
                  )}

                  {exam.published && (
                    <Link to={`/examinations/results?examId=${exam._id}`}>
                      <Button variant="primary" size="sm">
                        View Results
                      </Button>
                    </Link>
                  )}

                  {exam.published && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={EyeOff}
                      onClick={() => setUnpublishModal({ open: true, exam })}
                    >
                      Unpublish
                    </Button>
                  )}

                  {!exam.published && exam.status !== 'archived' && (
                    <Button variant="ghost" size="sm" icon={Edit} onClick={() => openEditModal(exam)}>
                      Edit
                    </Button>
                  )}

                  {!exam.published && exam.status !== 'archived' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Archive}
                      onClick={() => setArchiveModal({ open: true, exam })}
                    >
                      Archive
                    </Button>
                  )}

                  {!exam.published && !exam.isMarksLocked && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Trash2}
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => setDeleteModal({ open: true, exam })}
                    >
                      Delete
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-slate-600 pt-2">
              <span>
                Page {page} of {pagination.totalPages} ({pagination.total} exams)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Exam Modal */}
      <Modal
        isOpen={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        maxWidth="max-w-2xl"
        title={formModal.editing ? 'Edit Exam' : 'Create Exam'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setFormModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveExam} isLoading={saving}>
              {formModal.editing ? 'Save Changes' : 'Create Exam'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveExam} className="space-y-4">
          <Input
            label="Exam Name"
            required
            placeholder="e.g. Half-Yearly Examination 2026-27"
            value={formData.name}
            onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Exam Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.examType}
                onChange={(e) => setFormData((p) => ({ ...p, examType: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select exam type</option>
                {examTypes.map((et) => (
                  <option key={et._id} value={et._id}>
                    {et.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Grading Scale
              </label>
              <select
                value={formData.gradingScale}
                onChange={(e) => setFormData((p) => ({ ...p, gradingScale: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Use Default Scale</option>
                {gradingScales.map((gs) => (
                  <option key={gs._id} value={gs._id}>
                    {gs.name} {gs.isDefault ? '(Default)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Academic Year <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.academicYear}
                onChange={(e) => setFormData((p) => ({ ...p, academicYear: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select academic year</option>
                {academicYears.map((y) => (
                  <option key={y._id} value={y._id}>
                    {y.name} {y.isCurrent ? '(Current)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">
                Class <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.class}
                onChange={(e) => setFormData((p) => ({ ...p, class: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Start Date"
              type="date"
              required
              value={formData.startDate}
              onChange={(e) => setFormData((p) => ({ ...p, startDate: e.target.value }))}
            />
            <Input
              label="End Date"
              type="date"
              required
              min={formData.startDate || undefined}
              value={formData.endDate}
              onChange={(e) => setFormData((p) => ({ ...p, endDate: e.target.value }))}
            />
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1.5">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData((p) => ({ ...p, status: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          <Input
            label="Description"
            placeholder="Optional instructions or notes"
            value={formData.description}
            onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
          />
        </form>
      </Modal>

      {/* Lifecycle Modals */}
      <ExamLockModal
        isOpen={lockModal.open}
        onClose={() => setLockModal({ open: false, exam: null })}
        exam={lockModal.exam}
        onSuccess={fetchExams}
      />
      <ExamPublishPreviewModal
        isOpen={publishModal.open}
        onClose={() => setPublishModal({ open: false, exam: null })}
        exam={publishModal.exam}
        onPublished={fetchExams}
      />
      <ExamUnpublishModal
        isOpen={unpublishModal.open}
        onClose={() => setUnpublishModal({ open: false, exam: null })}
        exam={unpublishModal.exam}
        onUnpublished={fetchExams}
      />

      {/* Archive & Delete Modals */}
      <Modal
        isOpen={archiveModal.open}
        onClose={() => setArchiveModal({ open: false, exam: null })}
        title="Archive Examination"
        description={archiveModal.exam?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setArchiveModal({ open: false, exam: null })}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleArchive} isLoading={actionLoading}>
              Confirm Archive
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Archiving hides this exam from active lists while preserving all marks and schedules.
        </p>
      </Modal>

      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, exam: null })}
        title="Delete Examination"
        description={deleteModal.exam?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteModal({ open: false, exam: null })}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} isLoading={actionLoading}>
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Exams with scheduled subjects, marks, or results cannot be deleted and must be archived
          instead.
        </p>
      </Modal>
    </div>
  );
};

export default ExamsPage;
