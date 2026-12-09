import React, { useState, useEffect, useCallback } from 'react';
import {
  Tag,
  PlusCircle,
  Search,
  Edit,
  Archive,
  Trash2
} from 'lucide-react';
import examinationService from '../../services/examinationService';
import Card from '../../components/common/Card';
import Table from '../../components/common/Table';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const ExamTypesPage = () => {
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('');

  const [examTypes, setExamTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Modal
  const [formModal, setFormModal] = useState({ open: false, editing: null });
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [weightage, setWeightage] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [saving, setSaving] = useState(false);

  // Archive / Delete
  const [archiveModal, setArchiveModal] = useState({ open: false, examType: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, examType: null });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchExamTypes = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { limit: 100 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      const res = await examinationService.getExamTypes(params);
      setExamTypes(res.data.examTypes || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load exam types';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    fetchExamTypes();
  }, [fetchExamTypes]);

  const openCreate = () => {
    setName('');
    setCode('');
    setWeightage('');
    setDescription('');
    setStatus('active');
    setFormModal({ open: true, editing: null });
  };

  const openEdit = (item) => {
    setName(item.name || '');
    setCode(item.code || '');
    setWeightage(item.weightage ?? '');
    setDescription(item.description || '');
    setStatus(item.status || 'active');
    setFormModal({ open: true, editing: item });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Exam type name is required.');
      return;
    }

    const parsedWeight = weightage === '' || weightage === null ? null : Number(weightage);
    if (parsedWeight !== null && (Number.isNaN(parsedWeight) || parsedWeight < 0 || parsedWeight > 100)) {
      toast.error('Weightage must be between 0 and 100.');
      return;
    }

    const payload = {
      name: name.trim(),
      code: code.trim().toUpperCase(),
      weightage: parsedWeight,
      description: description.trim(),
      status
    };

    try {
      setSaving(true);
      if (formModal.editing) {
        await examinationService.updateExamType(formModal.editing._id, payload);
        toast.success('Exam type updated successfully');
      } else {
        await examinationService.createExamType(payload);
        toast.success('Exam type created successfully');
      }
      setFormModal({ open: false, editing: null });
      fetchExamTypes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save exam type');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveModal.examType) return;
    try {
      setActionLoading(true);
      await examinationService.archiveExamType(archiveModal.examType._id);
      toast.success(`Archived '${archiveModal.examType.name}'`);
      setArchiveModal({ open: false, examType: null });
      fetchExamTypes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to archive exam type');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.examType) return;
    try {
      setActionLoading(true);
      await examinationService.deleteExamType(deleteModal.examType._id);
      toast.success('Exam type deleted successfully');
      setDeleteModal({ open: false, examType: null });
      fetchExamTypes();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete referenced exam type');
    } finally {
      setActionLoading(false);
    }
  };

  const columns = [
    {
      header: 'Exam Type',
      key: 'name',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name}</p>
          {row.description && <p className="text-[11px] text-slate-500">{row.description}</p>}
        </div>
      )
    },
    {
      header: 'Code',
      key: 'code',
      render: (row) => (
        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
          {row.code || '-'}
        </span>
      )
    },
    {
      header: 'Weightage',
      key: 'weightage',
      render: (row) => (
        <span className="text-xs font-medium text-slate-700">
          {row.weightage !== null && row.weightage !== undefined ? `${row.weightage}%` : 'Optional'}
        </span>
      )
    },
    {
      header: 'Status',
      key: 'status',
      render: (row) => (
        <Badge variant={row.status} size="sm" dot>
          {row.status}
        </Badge>
      )
    },
    {
      header: 'Actions',
      key: 'actions',
      className: 'text-right',
      render: (row) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="outline" size="sm" icon={Edit} onClick={() => openEdit(row)}>
            Edit
          </Button>
          {row.status !== 'archived' && (
            <Button
              variant="ghost"
              size="sm"
              icon={Archive}
              onClick={() => setArchiveModal({ open: true, examType: row })}
            >
              Archive
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            className="text-rose-600 hover:bg-rose-50"
            onClick={() => setDeleteModal({ open: true, examType: row })}
          >
            Delete
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Exam Types</h1>
          <p className="text-xs text-slate-500 mt-1">
            Define assessment categories such as Unit Test, Half-Yearly, and Annual exams
          </p>
        </div>
        <Button variant="primary" size="sm" icon={PlusCircle} onClick={openCreate}>
          Add Exam Type
        </Button>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <Input
              label="Search Exam Types"
              placeholder="Search by name or code..."
              icon={Search}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="">Active & Inactive</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </Card>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{errorMsg}</span>
          <Button variant="outline" size="sm" onClick={fetchExamTypes}>
            Retry
          </Button>
        </div>
      )}

      <Card>
        <Table
          columns={columns}
          data={examTypes}
          isLoading={loading}
          emptyMessage="No exam types found."
          emptyIcon={Tag}
        />
      </Card>

      {/* Form Modal */}
      <Modal
        isOpen={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        title={formModal.editing ? 'Edit Exam Type' : 'Create Exam Type'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setFormModal({ open: false, editing: null })}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave} isLoading={saving}>
              {formModal.editing ? 'Save Changes' : 'Create Exam Type'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Exam Type Name"
            required
            placeholder="e.g. Half-Yearly"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Code (Optional)"
              placeholder="e.g. HY"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <Input
              label="Weightage % (Optional)"
              type="number"
              min="0"
              max="100"
              step="1"
              placeholder="e.g. 30"
              value={weightage}
              onChange={(e) => setWeightage(e.target.value)}
            />
          </div>
          <Input
            label="Description"
            placeholder="Optional notes"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Archive Confirm */}
      <Modal
        isOpen={archiveModal.open}
        onClose={() => setArchiveModal({ open: false, examType: null })}
        title="Archive Exam Type"
        description={archiveModal.examType?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setArchiveModal({ open: false, examType: null })}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleArchive} isLoading={actionLoading}>
              Confirm Archive
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Archiving hides this exam type from new exam creation while keeping existing exam records
          intact.
        </p>
      </Modal>

      {/* Delete Confirm */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, examType: null })}
        title="Delete Exam Type"
        description={deleteModal.examType?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteModal({ open: false, examType: null })}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} isLoading={actionLoading}>
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Exam types referenced by existing exams cannot be deleted and must be archived instead.
        </p>
      </Modal>
    </div>
  );
};

export default ExamTypesPage;
