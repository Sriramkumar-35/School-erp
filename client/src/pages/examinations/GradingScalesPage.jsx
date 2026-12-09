import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Award,
  PlusCircle,
  Search,
  Star,
  Edit,
  Archive,
  Trash2,
  Plus,
  X,
  AlertTriangle,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import examinationService from '../../services/examinationService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Modal from '../../components/common/Modal';
import {
  DEFAULT_GRADING_BAND_TEMPLATE,
  validateGradingBandsClient
} from '../../utils/examinationHelpers';
import { useDebounce } from '../../hooks/useDebounce';
import { useToast } from '../../hooks/useToast';

export const GradingScalesPage = () => {
  const toast = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);
  const [statusFilter, setStatusFilter] = useState('');

  const [scales, setScales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Form Modal
  const [formModal, setFormModal] = useState({ open: false, editing: null });
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [status, setStatus] = useState('active');
  const [bands, setBands] = useState(DEFAULT_GRADING_BAND_TEMPLATE);
  const [saving, setSaving] = useState(false);

  // Confirm Dialogs
  const [archiveModal, setArchiveModal] = useState({ open: false, scale: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, scale: null });
  const [actionLoading, setActionLoading] = useState(false);

  const fetchScales = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const params = { limit: 100 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      const res = await examinationService.getGradingScales(params);
      setScales(res.data.gradingScales || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load grading scales';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    fetchScales();
  }, [fetchScales]);

  const bandValidation = useMemo(() => validateGradingBandsClient(bands), [bands]);

  const openCreate = () => {
    setName('');
    setDescription('');
    setIsDefault(scales.length === 0);
    setStatus('active');
    setBands(DEFAULT_GRADING_BAND_TEMPLATE.map((b) => ({ ...b })));
    setFormModal({ open: true, editing: null });
  };

  const openEdit = (scale) => {
    setName(scale.name || '');
    setDescription(scale.description || '');
    setIsDefault(Boolean(scale.isDefault));
    setStatus(scale.status || 'active');
    setBands(
      (scale.bands || []).map((b) => ({
        minPercent: b.minPercent,
        maxPercent: b.maxPercent,
        grade: b.grade,
        gradePoint: b.gradePoint ?? 0,
        remark: b.remark || ''
      }))
    );
    setFormModal({ open: true, editing: scale });
  };

  const updateBandField = (idx, field, val) => {
    setBands((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  };

  const addBandRow = () => {
    setBands((prev) => [
      ...prev,
      { minPercent: 0, maxPercent: 0, grade: '', gradePoint: 0, remark: '' }
    ]);
  };

  const removeBandRow = (idx) => {
    setBands((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveScale = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Grading scale name is required.');
      return;
    }
    if (!bandValidation.isValid) {
      toast.error(bandValidation.errors[0]);
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      isDefault,
      status,
      bands: bands.map((b) => ({
        minPercent: Number(b.minPercent),
        maxPercent: Number(b.maxPercent),
        grade: String(b.grade).trim().toUpperCase(),
        gradePoint: Number(b.gradePoint || 0),
        remark: String(b.remark || '').trim()
      }))
    };

    try {
      setSaving(true);
      if (formModal.editing) {
        await examinationService.updateGradingScale(formModal.editing._id, payload);
        toast.success('Grading scale updated successfully');
      } else {
        await examinationService.createGradingScale(payload);
        toast.success('Grading scale created successfully');
      }
      setFormModal({ open: false, editing: null });
      fetchScales();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save grading scale');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (scale) => {
    try {
      setActionLoading(true);
      await examinationService.setDefaultGradingScale(scale._id);
      toast.success(`'${scale.name}' is now the default grading scale`);
      fetchScales();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set default scale');
    } finally {
      setActionLoading(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveModal.scale) return;
    try {
      setActionLoading(true);
      await examinationService.archiveGradingScale(archiveModal.scale._id);
      toast.success(`Archived '${archiveModal.scale.name}'`);
      setArchiveModal({ open: false, scale: null });
      fetchScales();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to archive grading scale');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.scale) return;
    try {
      setActionLoading(true);
      await examinationService.deleteGradingScale(deleteModal.scale._id);
      toast.success('Grading scale deleted permanently');
      setDeleteModal({ open: false, scale: null });
      fetchScales();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete referenced grading scale');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Grading Scales</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure percentage-to-grade bands with live overlap and coverage gap checks
          </p>
        </div>
        <Button variant="primary" size="sm" icon={PlusCircle} onClick={openCreate}>
          New Grading Scale
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-6">
            <Input
              label="Search Scale"
              placeholder="Search by grading scale name..."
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
          <Button variant="outline" size="sm" onClick={fetchScales}>
            Retry
          </Button>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : scales.length === 0 ? (
        <Card>
          <div className="py-12 text-center text-xs text-slate-500">
            <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700">No grading scales found</p>
            <p className="mt-1">Create your first grading scale to assign bands to exams.</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {scales.map((scale) => (
            <Card key={scale._id}>
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{scale.name}</h3>
                    {scale.isDefault && (
                      <Badge variant="primary" size="sm">
                        <Star className="w-3 h-3 fill-current" /> Default
                      </Badge>
                    )}
                    <Badge variant={scale.status} size="sm" dot>
                      {scale.status}
                    </Badge>
                  </div>
                  {scale.description && (
                    <p className="text-xs text-slate-500">{scale.description}</p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    {[...(scale.bands || [])]
                      .sort((a, b) => b.minPercent - a.minPercent)
                      .map((b, i) => (
                        <div
                          key={i}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex items-center gap-1.5"
                        >
                          <span className="font-bold text-brand-700">{b.grade}</span>
                          <span className="text-slate-600">
                            {b.minPercent}–{b.maxPercent}%
                          </span>
                          <span className="text-[11px] text-slate-400">({b.gradePoint} gp)</span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!scale.isDefault && scale.status === 'active' && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Star}
                      onClick={() => handleSetDefault(scale)}
                      disabled={actionLoading}
                    >
                      Set Default
                    </Button>
                  )}
                  <Button variant="outline" size="sm" icon={Edit} onClick={() => openEdit(scale)}>
                    Edit
                  </Button>
                  {scale.status !== 'archived' && !scale.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={Archive}
                      onClick={() => setArchiveModal({ open: true, scale })}
                    >
                      Archive
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Trash2}
                    className="text-rose-600 hover:bg-rose-50"
                    onClick={() => setDeleteModal({ open: true, scale })}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={formModal.open}
        onClose={() => setFormModal({ open: false, editing: null })}
        maxWidth="max-w-4xl"
        title={formModal.editing ? 'Edit Grading Scale' : 'Create Grading Scale'}
        description="Define non-overlapping percentage ranges from 0% to 100%"
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFormModal({ open: false, editing: null })}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveScale}
              isLoading={saving}
              disabled={!bandValidation.isValid}
            >
              {formModal.editing ? 'Save Changes' : 'Create Scale'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveScale} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Scale Name"
              required
              placeholder="e.g. Standard Percentage Scale"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Description"
              placeholder="Optional description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                />
                Set as default grading scale
              </label>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={Sparkles}
                onClick={() => setBands(DEFAULT_GRADING_BAND_TEMPLATE.map((b) => ({ ...b })))}
              >
                Load Default Bands
              </Button>
              <Button type="button" variant="outline" size="sm" icon={Plus} onClick={addBandRow}>
                Add Band
              </Button>
            </div>
          </div>

          {/* Live Validation Feedback */}
          {bandValidation.errors.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Fix overlapping or invalid band ranges before saving:
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {bandValidation.errors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {bandValidation.errors.length === 0 && bandValidation.warnings.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Coverage Gap Notice:
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {bandValidation.warnings.map((warn, idx) => (
                  <li key={idx}>{warn}</li>
                ))}
              </ul>
            </div>
          )}

          {bandValidation.errors.length === 0 && bandValidation.warnings.length === 0 && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              All bands cleanly cover 0%–100% with no overlaps or gaps.
            </div>
          )}

          {/* Band Rows */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Grade</th>
                  <th className="py-2.5 px-3 font-semibold">Min %</th>
                  <th className="py-2.5 px-3 font-semibold">Max %</th>
                  <th className="py-2.5 px-3 font-semibold">Grade Point</th>
                  <th className="py-2.5 px-3 font-semibold">Remark</th>
                  <th className="py-2.5 px-2 font-semibold text-center">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bands.map((band, idx) => (
                  <tr key={idx}>
                    <td className="p-2">
                      <input
                        type="text"
                        value={band.grade}
                        onChange={(e) => updateBandField(idx, 'grade', e.target.value)}
                        placeholder="A+"
                        className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={band.minPercent}
                        onChange={(e) => updateBandField(idx, 'minPercent', e.target.value)}
                        className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={band.maxPercent}
                        onChange={(e) => updateBandField(idx, 'maxPercent', e.target.value)}
                        className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={band.gradePoint}
                        onChange={(e) => updateBandField(idx, 'gradePoint', e.target.value)}
                        className="w-20 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={band.remark}
                        onChange={(e) => updateBandField(idx, 'remark', e.target.value)}
                        placeholder="Excellent"
                        className="w-full min-w-[140px] rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        onClick={() => removeBandRow(idx)}
                        disabled={bands.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-40 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </form>
      </Modal>

      {/* Archive Modal */}
      <Modal
        isOpen={archiveModal.open}
        onClose={() => setArchiveModal({ open: false, scale: null })}
        title="Archive Grading Scale"
        description={archiveModal.scale?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setArchiveModal({ open: false, scale: null })}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleArchive} isLoading={actionLoading}>
              Confirm Archive
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Archived grading scales remain attached to historical exams and results without appearing
          for new exams.
        </p>
      </Modal>

      {/* Delete Modal */}
      <Modal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, scale: null })}
        title="Delete Grading Scale"
        description={deleteModal.scale?.name}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setDeleteModal({ open: false, scale: null })}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} isLoading={actionLoading}>
              Delete Permanently
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Are you sure you want to delete <strong>{deleteModal.scale?.name}</strong>? Scales used by
          any exam or result cannot be deleted and must be archived instead.
        </p>
      </Modal>
    </div>
  );
};

export default GradingScalesPage;
