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
  GraduationCap,
  Users,
  MapPin,
  PhoneCall,
  Calendar,
  Award,
  AlertTriangle,
  Mail,
  Phone
} from 'lucide-react';
import studentService from '../../services/studentService';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import AttendanceProfileTab from '../../components/attendance/AttendanceProfileTab';
import StudentExamsTab from '../../components/examinations/StudentExamsTab';
import { useToast } from '../../hooks/useToast';

export const StudentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('personal');

  // Modals
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('active');
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Document Upload State
  const [uploadDocFile, setUploadDocFile] = useState(null);
  const [uploadDocTitle, setUploadDocTitle] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const fetchStudent = async () => {
    try {
      setLoading(true);
      const res = await studentService.getStudentById(id);
      setStudent(res.data);
      setNewStatus(res.data.status);
    } catch (err) {
      toast.error('Failed to load student profile');
      navigate('/students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudent();
  }, [id]);

  // Actions
  const handleUpdateStatus = async () => {
    try {
      setActionLoading(true);
      await studentService.updateStatus(id, newStatus);
      toast.success(`Status changed to '${newStatus}'`);
      setStatusModalOpen(false);
      fetchStudent();
    } catch (err) {
      toast.error('Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleArchive = async () => {
    try {
      setActionLoading(true);
      await studentService.toggleArchive(id, !student.isArchived);
      toast.success(`Student record ${student.isArchived ? 'restored' : 'archived'}`);
      setArchiveModalOpen(false);
      fetchStudent();
    } catch (err) {
      toast.error('Failed to update archive status');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setActionLoading(true);
      await studentService.deleteStudent(id);
      toast.success('Student permanently deleted');
      navigate('/students');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete student');
    } finally {
      setActionLoading(false);
    }
  };

  // Upload Additional Document UI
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

      await studentService.updateStudent(id, formData);
      toast.success('Document uploaded successfully');
      setUploadDocFile(null);
      setUploadDocTitle('');
      fetchStudent();
    } catch (err) {
      toast.error('Failed to upload document');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading student profile...</p>
      </div>
    );
  }

  if (!student) return null;

  // Calculate age
  const birthYear = student.dateOfBirth ? new Date(student.dateOfBirth).getFullYear() : null;
  const currentYear = new Date().getFullYear();
  const calculatedAge = birthYear ? `${currentYear - birthYear} years` : '-';

  const tabs = [
    { id: 'personal', label: 'Personal Information', icon: User },
    { id: 'academic', label: 'Academic Details', icon: GraduationCap },
    { id: 'guardian', label: 'Guardian & Parents', icon: Users },
    { id: 'contact', label: 'Contact & Address', icon: MapPin },
    { id: 'emergency', label: 'Emergency Contact', icon: PhoneCall },
    {
      id: 'documents',
      label: `Documents (${student.documents?.length || 0})`,
      icon: FileText
    },
    { id: 'attendance', label: 'Attendance', icon: Calendar },
    { id: 'exams', label: 'Exams', icon: Award }
  ];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Back button */}
      <div>
        <Link
          to="/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Students Directory</span>
        </Link>
      </div>

      {/* Profile Header Hero Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-brand-50 border-2 border-brand-100 overflow-hidden shrink-0 flex items-center justify-center font-bold text-xl text-brand-600 shadow-sm">
            {student.avatar?.url ? (
              <img
                src={student.avatar.url}
                alt={student.fullName}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              `${student.firstName?.[0] || ''}${student.lastName?.[0] || ''}`
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {student.firstName} {student.lastName}
              </h1>
              <Badge variant={student.status} dot size="sm">
                {student.status}
              </Badge>
              {student.isArchived && (
                <Badge variant="danger" size="sm">
                  Archived
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="font-mono font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
                {student.studentId}
              </span>
              <span>
                Admission No: <strong className="text-slate-700">{student.admissionNumber}</strong>
              </span>
              <span>
                Class:{' '}
                <strong className="text-slate-700">
                  {student.classRef?.name || '-'} - Sec {student.sectionRef?.name || '-'}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
          <Link to={`/students/${id}/edit`}>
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
            {student.isArchived ? 'Restore' : 'Archive'}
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

      {/* Tabs Navigation */}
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
              <dd className="text-sm font-semibold text-slate-800 mt-1">{student.firstName}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Last Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{student.lastName}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Date of Birth</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.dateOfBirth
                  ? new Date(student.dateOfBirth).toLocaleDateString()
                  : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Calculated Age</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{calculatedAge}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Gender</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">{student.gender}</dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Blood Group</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.bloodGroup || 'Not recorded'}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 2: Academic */}
      {activeTab === 'academic' && (
        <Card title="Academic Details">
          <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">Class / Grade</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.classRef?.name || student.grade}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Section</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.sectionRef?.name || student.section}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Roll Number</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.rollNumber || 'Not assigned'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Academic Year</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.academicYearRef?.name || student.academicYear}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Admission Date</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.admissionDate
                  ? new Date(student.admissionDate).toLocaleDateString()
                  : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Enrolment Status</dt>
              <dd className="mt-1">
                <Badge variant={student.status} dot size="sm">
                  {student.status}
                </Badge>
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 3: Guardian */}
      {activeTab === 'guardian' && (
        <Card title="Guardian & Parents Information">
          <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">Primary Guardian Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.guardian?.guardianName}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Relation to Student</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.guardian?.relation}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Guardian Phone</dt>
              <dd className="text-sm font-semibold text-brand-600 mt-1">
                {student.guardian?.phone}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Guardian Email</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.guardian?.email || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Guardian Occupation</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.guardian?.occupation || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Father's Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.guardian?.fatherName || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Mother's Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.guardian?.motherName || '-'}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 4: Contact */}
      {activeTab === 'contact' && (
        <Card title="Contact & Address">
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
            <div>
              <dt className="text-slate-400 font-medium">Student Email</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.email || 'No email provided'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Student Phone</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.phone || 'No phone provided'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-400 font-medium">Residential Street Address</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.address?.street || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">City</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.address?.city || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">State / Province</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.address?.state || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Postal / Zip Code</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.address?.postalCode || '-'}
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
              <dt className="text-slate-400 font-medium">Contact Person Name</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.emergencyContact?.name || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Relationship</dt>
              <dd className="text-sm font-semibold text-slate-800 mt-1">
                {student.emergencyContact?.relation || '-'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400 font-medium">Emergency Phone</dt>
              <dd className="text-sm font-semibold text-rose-600 mt-1">
                {student.emergencyContact?.phone || '-'}
              </dd>
            </div>
          </dl>
        </Card>
      )}

      {/* Tab 6: Documents & Upload UI */}
      {activeTab === 'documents' && (
        <div className="space-y-6">
          {/* Upload Document Box */}
          <Card
            title="Upload Document"
            subtitle="Upload birth certificates, transfer records, or medical files to Cloudinary"
          >
            <form onSubmit={handleDocumentUpload} className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <input
                  type="file"
                  id="doc-file-picker"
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

          {/* Uploaded Documents List */}
          <Card title="Attached Documents" subtitle="All documents on file for this student">
            {student.documents?.length > 0 ? (
              <div className="divide-y divide-slate-100 -mx-6 -my-2">
                {student.documents.map((doc, idx) => (
                  <div
                    key={doc._id || idx}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-brand-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {doc.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Type: {doc.type} • Uploaded{' '}
                          {doc.createdAt
                            ? new Date(doc.createdAt).toLocaleDateString()
                            : 'Recently'}
                        </p>
                      </div>
                    </div>

                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-brand-600 hover:bg-brand-50 transition-colors shrink-0"
                    >
                      <span>View File</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-400">
                No documents uploaded yet for this student. Use the upload box above.
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Tab 7: Attendance */}
      {activeTab === 'attendance' && (
        <AttendanceProfileTab entityType="student" entityId={id} />
      )}

      {/* Tab 8: Exams & Results */}
      {activeTab === 'exams' && <StudentExamsTab studentId={id} />}

      {/* Modal: Status Update */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Change Enrollment Status"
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
        <div className="grid grid-cols-3 gap-3">
          {['active', 'inactive', 'transferred'].map((st) => (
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
              {st}
            </button>
          ))}
        </div>
      </Modal>

      {/* Modal: Archive Confirmation */}
      <Modal
        isOpen={archiveModalOpen}
        onClose={() => setArchiveModalOpen(false)}
        title={student.isArchived ? 'Restore Student' : 'Archive Student'}
        footer={
          <>
            <Button variant="outline" onClick={() => setArchiveModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant={student.isArchived ? 'success' : 'danger'}
              onClick={handleToggleArchive}
              isLoading={actionLoading}
            >
              {student.isArchived ? 'Confirm Restore' : 'Confirm Archive'}
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          {student.isArchived
            ? 'Restoring will return this student to the active directory and update enrollment totals.'
            : 'Archiving hides the student from the regular list. Archived records can be permanently deleted or restored later.'}
        </p>
      </Modal>

      {/* Modal: Permanent Delete Guard */}
      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Student Record"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            {student.isArchived ? (
              <Button variant="danger" onClick={handleDelete} isLoading={actionLoading}>
                Delete Permanently
              </Button>
            ) : (
              <Button
                variant="warning"
                onClick={async () => {
                  try {
                    setActionLoading(true);
                    await studentService.toggleArchive(id, true);
                    toast.info('Student archived. You can now delete permanently.');
                    fetchStudent();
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
        {student.isArchived ? (
          <div className="flex items-start gap-3 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
            <p>
              <strong>Caution:</strong> This permanently deletes all profile records and files for {student.fullName}. This action cannot be reversed.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
            <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold mb-1">Archive Safety Guard Active:</p>
              <p>
                Active students cannot be deleted directly. Click 'Archive First' before permanent removal.
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentDetailPage;
