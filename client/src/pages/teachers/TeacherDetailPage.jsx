import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Trash2,
  Archive,
  CheckCircle,
  Upload,
  FileText,
  ExternalLink,
  User,
  Briefcase,
  BookOpen,
  MapPin,
  PhoneCall,
  AlertTriangle,
  Calendar
} from 'lucide-react';
import teacherService from '../../services/teacherService';
import academicsService from '../../services/academicsService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import AttendanceProfileTab from '../../components/attendance/AttendanceProfileTab';
import { useToast } from '../../hooks/useToast';

export const TeacherDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [teacher, setTeacher] = useState(null);
  const [allocations, setAllocations] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('personal');

  // Modals
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('active');
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteDocModal, setDeleteDocModal] = useState({ open: false, doc: null });
  const [actionLoading, setActionLoading] = useState(false);

  // Document Upload State
  const [uploadDocFile, setUploadDocFile] = useState(null);
  const [docInputKey, setDocInputKey] = useState(0);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const fetchTeacher = async () => {
    try {
      setLoading(true);
      const [res, allocRes, ttRes] = await Promise.all([
        teacherService.getTeacherById(id),
        academicsService.getAllocations({ teacher: id, limit: 100 }).catch(() => null),
        academicsService.getTimetable({ teacher: id }).catch(() => null)
      ]);
      setTeacher(res.data);
      setNewStatus(res.data.status);
      setAllocations(allocRes?.data?.allocations || []);
      setTimetableSlots(ttRes?.data?.entries || []);
    } catch (err) {
      toast.error('Failed to load teacher profile');
      navigate('/teachers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeacher();
  }, [id]);

  const handleUpdateStatus = async () => {
    try {
      setActionLoading(true);
      await teacherService.updateStatus(id, newStatus);
      toast.success(`Status changed to '${newStatus}'`);
      setStatusModalOpen(false);
      fetchTeacher();
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleArchive = async () => {
    try {
      setActionLoading(true);
      await teacherService.toggleArchive(id, !teacher.isArchived);
      toast.success(`Teacher record ${teacher.isArchived ? 'restored' : 'archived'}`);
      setArchiveModalOpen(false);
      fetchTeacher();
    } catch (err) {
      toast.error('Failed to update archive status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setActionLoading(true);
      await teacherService.deleteTeacher(id);
      toast.success('Teacher permanently deleted');
      navigate('/teachers');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete teacher');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocumentUpload = async (e) => {
    e.preventDefault();
    if (!uploadDocFile) {
      toast.error('Please select a file to upload');
      return;
    }

    try {
      setUploadingDoc(true);
      const formData = new FormData();
      formData.append('documents', uploadDocFile);

      await teacherService.uploadDocuments(id, formData);
      toast.success('Document uploaded successfully');
      setUploadDocFile(null);
      setDocInputKey((k) => k + 1);
      fetchTeacher();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload document');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async () => {
    if (!deleteDocModal.doc) return;
    try {
      setActionLoading(true);
      await teacherService.deleteDocument(id, deleteDocModal.doc._id);
      toast.success('Document removed successfully');
      setDeleteDocModal({ open: false, doc: null });
      fetchTeacher();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete document');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading teacher profile...</p>
      </div>
    );
  }

  if (!teacher) return null;

  const tabs = [
    { id: 'personal', label: 'Personal', icon: User },
    { id: 'professional', label: 'Professional', icon: Briefcase },
    { id: 'contact', label: 'Contact', icon: MapPin },
    { id: 'emergency', label: 'Emergency', icon: PhoneCall },
    { id: 'assignments', label: 'Assignments', icon: BookOpen },
    {
      id: 'documents',
      label: `Documents (${teacher.documents?.length || 0})`,
      icon: FileText
    },
    { id: 'attendance', label: 'Attendance', icon: Calendar }
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <Link
          to="/teachers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Teachers Directory</span>
        </Link>
      </div>

      {/* Hero Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-brand-50 border-2 border-brand-100 overflow-hidden shrink-0 flex items-center justify-center font-bold text-xl text-brand-600 shadow-sm">
            {teacher.avatar?.url ? (
              <img
                src={teacher.avatar.url}
                alt={teacher.fullName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              `${teacher.firstName?.[0] || ''}${teacher.lastName?.[0] || ''}`
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {teacher.firstName} {teacher.lastName}
              </h1>
              <Badge variant={teacher.status} dot size="sm">
                {teacher.status}
              </Badge>
              <Badge variant={teacher.employmentType} size="sm">
                {teacher.employmentType}
              </Badge>
              {teacher.isArchived && (
                <Badge variant="danger" size="sm">
                  Archived
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="font-mono font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
                {teacher.teacherId}
              </span>
              <span>
                Employee ID: <strong className="text-slate-700">{teacher.employeeId}</strong>
              </span>
              <span>
                {teacher.designation} • <strong className="text-slate-700">{teacher.department}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
          <Link to={`/teachers/${id}/edit`}>
            <Button variant="outline" size="sm" icon={Edit}>
              Edit Profile
            </Button>
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setStatusModalOpen(true)}
            icon={CheckCircle}
          >
            Change Status
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setArchiveModalOpen(true)}
            icon={Archive}
          >
            {teacher.isArchived ? 'Restore' : 'Archive'}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteModalOpen(true)}
            className="text-rose-600 hover:bg-rose-50"
            icon={Trash2}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200/80 pb-px">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-all ${
                isActive
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Personal */}
      {activeTab === 'personal' && (
        <Card title="Personal Information">
          <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">First Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.firstName}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Last Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.lastName}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Date of Birth</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.dateOfBirth ? new Date(teacher.dateOfBirth).toLocaleDateString() : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Gender</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.gender}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Blood Group</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.bloodGroup || 'Not recorded'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Portal Login Account</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.userId ? `Linked (${teacher.userId.email})` : 'Not linked yet (Phase 3+)'}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 2: Professional */}
      {activeTab === 'professional' && (
        <Card title="Professional Qualifications & Employment">
          <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">Designation</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.designation}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Department</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.department}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Qualification</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.qualification}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Specialization</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.specialization || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Experience</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.experienceYears ?? 0} years
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Joining Date</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.joiningDate ? new Date(teacher.joiningDate).toLocaleDateString() : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Employment Type</dt>
              <dd className="mt-1">
                <Badge variant={teacher.employmentType} size="sm">
                  {teacher.employmentType}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Status</dt>
              <dd className="mt-1">
                <Badge variant={teacher.status} dot size="sm">
                  {teacher.status}
                </Badge>
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 3: Subjects, Class Assignments & Timetable */}
      {activeTab === 'assignments' && (() => {
        const subjectList =
          teacher.subjectRefs?.length > 0
            ? teacher.subjectRefs.map((sub) =>
                typeof sub === 'object' ? `${sub.name}${sub.code ? ` (${sub.code})` : ''}` : sub
              )
            : teacher.subjects || [];

        const classTeacherDisplay =
          teacher.classTeacherSectionRef && typeof teacher.classTeacherSectionRef === 'object'
            ? `${teacher.classTeacherSectionRef.class?.name || ''} - Section ${
                teacher.classTeacherSectionRef.name || ''
              }${
                teacher.classTeacherSectionRef.academicYear?.name
                  ? ` (${teacher.classTeacherSectionRef.academicYear.name})`
                  : ''
              }`.replace(/^\s*-\s*/, '')
            : teacher.classTeacherOf;

        const assignedSectionList =
          teacher.assignedSectionRefs?.length > 0
            ? teacher.assignedSectionRefs.map((sec) =>
                typeof sec === 'object'
                  ? `${sec.class?.name || ''} ${sec.name || ''}`.trim()
                  : sec
              )
            : teacher.assignedClasses || [];

        const dayOrder = {
          Monday: 1,
          Tuesday: 2,
          Wednesday: 3,
          Thursday: 4,
          Friday: 5,
          Saturday: 6
        };
        const sortedSlots = [...timetableSlots].sort((a, b) => {
          const dayDiff = (dayOrder[a.day] || 99) - (dayOrder[b.day] || 99);
          return dayDiff !== 0 ? dayDiff : (a.periodNumber || 0) - (b.periodNumber || 0);
        });

        return (
          <div className="space-y-6">
            <Card
              title="Academic Profile & Qualifications"
              subtitle="Qualified subjects, homeroom responsibility, and assigned sections"
            >
              <div className="space-y-6 text-xs">
                <div>
                  <h4 className="text-slate-400 font-medium mb-2">Qualified Subjects</h4>
                  {subjectList.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {subjectList.map((sub, i) => (
                        <Badge key={i} variant="primary" size="md">
                          {sub}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">No subjects listed.</p>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-slate-400 font-medium mb-1">Class Teacher Of</h4>
                  <p className="text-sm font-semibold text-slate-800">
                    {classTeacherDisplay || 'Not assigned as a class teacher'}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-slate-400 font-medium mb-2">Assigned Classes & Sections</h4>
                  {assignedSectionList.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {assignedSectionList.map((cls, i) => (
                        <Badge key={i} variant="success" size="md">
                          {cls}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-500">No classes assigned yet.</p>
                  )}
                </div>
              </div>
            </Card>

            <Card
              title={`Subject Allocations (${allocations.length})`}
              subtitle="Official class, section, and subject teaching assignments"
              action={
                <Link to="/academics/allocations">
                  <Button variant="outline" size="sm" icon={ExternalLink}>
                    Manage Allocations
                  </Button>
                </Link>
              }
            >
              {allocations.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No subject allocations assigned to this teacher yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {allocations.map((alloc) => (
                    <div
                      key={alloc._id}
                      className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {alloc.subject?.name || 'Subject'}{' '}
                          {alloc.subject?.code && (
                            <span className="font-mono text-[11px] text-slate-500">
                              ({alloc.subject.code})
                            </span>
                          )}
                        </p>
                        <p className="text-slate-600 mt-0.5">
                          {alloc.class?.name || '-'} — Section {alloc.section?.name || '-'}
                        </p>
                        {alloc.academicYear?.name && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Session: {alloc.academicYear.name}
                          </p>
                        )}
                      </div>
                      <Badge variant="primary" size="sm">
                        {alloc.periodsPerWeek || 0} periods/wk
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title={`Weekly Timetable Slots (${sortedSlots.length})`}
              subtitle="Scheduled periods across sections"
              action={
                <Link to="/academics/timetable">
                  <Button variant="outline" size="sm" icon={ExternalLink}>
                    Open Timetable
                  </Button>
                </Link>
              }
            >
              {sortedSlots.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No timetable periods scheduled for this teacher yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 pr-4 font-semibold">Day</th>
                        <th className="py-2.5 pr-4 font-semibold">Period</th>
                        <th className="py-2.5 pr-4 font-semibold">Time</th>
                        <th className="py-2.5 pr-4 font-semibold">Class & Section</th>
                        <th className="py-2.5 pr-4 font-semibold">Subject</th>
                        <th className="py-2.5 font-semibold">Room</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedSlots.map((slot) => (
                        <tr key={slot._id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-4 font-semibold text-slate-800">{slot.day}</td>
                          <td className="py-2.5 pr-4">
                            <Badge variant="default" size="sm">
                              P{slot.periodNumber}
                            </Badge>
                          </td>
                          <td className="py-2.5 pr-4 text-slate-600 font-mono">
                            {slot.startTime} - {slot.endTime}
                          </td>
                          <td className="py-2.5 pr-4 text-slate-800 font-medium">
                            {slot.class?.name || '-'} {slot.section?.name || ''}
                          </td>
                          <td className="py-2.5 pr-4 text-brand-700 font-semibold">
                            {slot.subject?.name || '-'}
                          </td>
                          <td className="py-2.5 text-slate-500">{slot.room || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
        );
      })()}

      {/* Tab 4: Contact */}
      {activeTab === 'contact' && (
        <Card title="Contact & Address">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">Official Email</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{teacher.email}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Phone Number</dt>
              <dd className="text-sm font-semibold text-brand-600 mt-1">{teacher.phone}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-400 font-medium">Street Address</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.address?.street || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">City</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.address?.city || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">State / Province</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.address?.state || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Postal / Zip Code</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.address?.postalCode || '-'}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 5: Emergency */}
      {activeTab === 'emergency' && (
        <Card title="Emergency Contact">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">Contact Person</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.emergencyContact?.name || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Relationship</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {teacher.emergencyContact?.relation || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Emergency Phone</dt>
              <dd className="text-sm font-semibold text-rose-600 mt-1">
                {teacher.emergencyContact?.phone || '-'}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 6: Documents */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          <Card
            title="Upload Document"
            subtitle="Upload degree certificates, ID proofs, contracts, or resumes to Cloudinary"
          >
            <form onSubmit={handleDocumentUpload} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <input
                  key={docInputKey}
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.png"
                  onChange={(e) => setUploadDocFile(e.target.files[0])}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
                />

                <Button
                  type="submit"
                  size="md"
                  disabled={!uploadDocFile}
                  isLoading={uploadingDoc}
                  icon={Upload}
                  className="w-full sm:w-auto shrink-0"
                >
                  Upload File
                </Button>
              </div>
            </form>
          </Card>

          <Card title="Attached Documents" subtitle="All documents on file for this teacher">
            {teacher.documents?.length > 0 ? (
              <div className="divide-y divide-slate-100 -mx-6 -my-2">
                {teacher.documents.map((doc, idx) => (
                  <div
                    key={doc._id || idx}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-brand-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{doc.title}</p>
                        <p className="text-[11px] text-slate-400">
                          Type: {doc.type} • Uploaded{' '}
                          {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : 'Recently'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-brand-600 hover:bg-brand-50 transition-colors"
                      >
                        <span>View File</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        title="Delete Document"
                        onClick={() => setDeleteDocModal({ open: true, doc })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-400">
                No documents uploaded yet. Use the upload box above.
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 7: Attendance */}
      {activeTab === 'attendance' && (
        <AttendanceProfileTab entityType="teacher" entityId={id} />
      )}

      {/* Modal: Status Update */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Change Teacher Status"
        footer={
          <>
            <Button variant="outline" onClick={() => setStatusModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleUpdateStatus} isLoading={actionLoading}>
              Save Status
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {['active', 'on-leave', 'inactive', 'resigned'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setNewStatus(st)}
              className={`p-3 rounded-xl border text-center text-xs font-semibold capitalize transition-all ${
                newStatus === st
                  ? 'border-brand-600 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
              }`}
            >
              {st.replace('-', ' ')}
            </button>
          ))}
        </div>
      </Modal>

      {/* Modal: Archive */}
      <Modal
        isOpen={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
        title={teacher.isArchived ? 'Restore Teacher' : 'Archive Teacher'}
        footer={
          <>
            <Button variant="outline" onClick={() => setArchiveModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant={teacher.isArchived ? 'success' : 'danger'}
              onClick={handleToggleArchive}
              isLoading={actionLoading}
            >
              {teacher.isArchived ? 'Confirm Restore' : 'Confirm Archive'}
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          {teacher.isArchived
            ? 'Restoring will return this teacher to the active directory.'
            : 'Archiving hides the teacher from the active directory. Archived records can be permanently deleted or restored later.'}
        </p>
      </Modal>

      {/* Modal: Permanent Delete Guard */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Teacher Record"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            {teacher.isArchived ? (
              <Button variant="danger" onClick={handleDelete} isLoading={actionLoading}>
                Delete Permanently
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={async () => {
                  try {
                    setActionLoading(true);
                    await teacherService.toggleArchive(id, true);
                    toast.info('Teacher archived. You can now delete permanently.');
                    fetchTeacher();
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
        {teacher.isArchived ? (
          <div className="flex items-start gap-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
            <p>
              <strong>Caution:</strong> This permanently deletes all profile records and files for {teacher.fullName}. This action cannot be reversed.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold mb-1">Archive Safety Guard Active:</p>
              <p>
                Active teachers cannot be deleted directly. Click 'Archive First' before permanent removal.
              </p>
            </div>
          </div>
        )}
      </Modal>
      {/* Modal: Delete Document Confirmation */}
      <Modal
        isOpen={deleteDocModal.open}
        onClose={() => setDeleteDocModal({ open: false, doc: null })}
        title="Delete Document"
        description={`Remove "${deleteDocModal.doc?.title}" from ${teacher.fullName}'s profile?`}
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteDocModal({ open: false, doc: null })}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteDocument} isLoading={actionLoading}>
              Delete Document
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          This permanently deletes the document from the teacher record and Cloudinary storage.
        </p>
      </Modal>
    </div>
  );
};

export default TeacherDetailPage;
