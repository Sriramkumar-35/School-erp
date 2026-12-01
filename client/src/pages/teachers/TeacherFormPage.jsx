import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  FileText,
  User,
  Briefcase,
  BookOpen,
  MapPin,
  PhoneCall,
  X,
  Plus
} from 'lucide-react';
import teacherService from '../../services/teacherService';
import teacherFormSchema from '../../schemas/teacherSchema';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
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

export const TeacherFormPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [documentFiles, setDocumentFiles] = useState([]);

  // Tag inputs state
  const [subjectInput, setSubjectInput] = useState('');
  const [classInput, setClassInput] = useState('');

  const [activeTab, setActiveTab] = useState('personal');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(teacherFormSchema),
    defaultValues: {
      employeeId: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: 'Male',
      bloodGroup: '',
      designation: '',
      department: 'Mathematics',
      qualification: '',
      specialization: '',
      experienceYears: 0,
      joiningDate: new Date().toISOString().split('T')[0],
      employmentType: 'full-time',
      subjects: [],
      classTeacherOf: '',
      assignedClasses: [],
      email: '',
      phone: '',
      address: {
        street: '',
        city: '',
        state: '',
        postalCode: ''
      },
      emergencyContact: {
        name: '',
        relation: '',
        phone: ''
      },
      status: 'active'
    }
  });

  const subjects = watch('subjects') || [];
  const assignedClasses = watch('assignedClasses') || [];

  useEffect(() => {
    if (isEditMode) {
      const fetchTeacher = async () => {
        try {
          setLoading(true);
          const res = await teacherService.getTeacherById(id);
          const teacher = res.data;

          if (teacher.avatar?.url) {
            setAvatarPreview(teacher.avatar.url);
          }

          reset({
            employeeId: teacher.employeeId || '',
            firstName: teacher.firstName || '',
            lastName: teacher.lastName || '',
            dateOfBirth: teacher.dateOfBirth
              ? new Date(teacher.dateOfBirth).toISOString().split('T')[0]
              : '',
            gender: teacher.gender || 'Male',
            bloodGroup: teacher.bloodGroup || '',
            designation: teacher.designation || '',
            department: teacher.department || 'Mathematics',
            qualification: teacher.qualification || '',
            specialization: teacher.specialization || '',
            experienceYears: teacher.experienceYears ?? 0,
            joiningDate: teacher.joiningDate
              ? new Date(teacher.joiningDate).toISOString().split('T')[0]
              : '',
            employmentType: teacher.employmentType || 'full-time',
            subjects: teacher.subjects || [],
            classTeacherOf: teacher.classTeacherOf || '',
            assignedClasses: teacher.assignedClasses || [],
            email: teacher.email || '',
            phone: teacher.phone || '',
            address: {
              street: teacher.address?.street || '',
              city: teacher.address?.city || '',
              state: teacher.address?.state || '',
              postalCode: teacher.address?.postalCode || ''
            },
            emergencyContact: {
              name: teacher.emergencyContact?.name || '',
              relation: teacher.emergencyContact?.relation || '',
              phone: teacher.emergencyContact?.phone || ''
            },
            status: teacher.status || 'active'
          });
        } catch (err) {
          toast.error('Failed to load teacher details for editing');
          navigate('/teachers');
        } finally {
          setLoading(false);
        }
      };

      fetchTeacher();
    }
  }, [id, isEditMode, reset, navigate, toast]);

  const handleAddTag = (fieldName, value, setter) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const current = fieldName === 'subjects' ? subjects : assignedClasses;
    if (!current.includes(trimmed)) {
      setValue(fieldName, [...current, trimmed], { shouldDirty: true });
    }
    setter('');
  };

  const handleRemoveTag = (fieldName, itemToRemove) => {
    const current = fieldName === 'subjects' ? subjects : assignedClasses;
    setValue(
      fieldName,
      current.filter((item) => item !== itemToRemove),
      { shouldDirty: true }
    );
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB');
        return;
      }
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleDocChange = (e) => {
    const files = Array.from(e.target.files);
    setDocumentFiles((prev) => [...prev, ...files]);
  };

  const removeDoc = (idx) => {
    setDocumentFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const onInvalid = (formErrors) => {
    toast.error('Please fix the validation errors highlighted in the form.');
    if (formErrors.employeeId || formErrors.firstName || formErrors.lastName || formErrors.dateOfBirth || formErrors.gender) {
      setActiveTab('personal');
    } else if (formErrors.designation || formErrors.department || formErrors.qualification || formErrors.experienceYears) {
      setActiveTab('professional');
    } else if (formErrors.email || formErrors.phone) {
      setActiveTab('contact');
    }
  };

  const onSubmit = async (formData) => {
    try {
      setSubmitting(true);
      const data = new FormData();

      Object.keys(formData).forEach((key) => {
        if (['address', 'emergencyContact', 'subjects', 'assignedClasses'].includes(key)) {
          data.append(key, JSON.stringify(formData[key]));
        } else if (formData[key] !== undefined && formData[key] !== null) {
          data.append(key, formData[key]);
        }
      });

      if (avatarFile) {
        data.append('avatar', avatarFile);
      }

      documentFiles.forEach((file) => {
        data.append('documents', file);
      });

      if (isEditMode) {
        await teacherService.updateTeacher(id, data);
        toast.success('Teacher profile updated successfully');
        navigate(`/teachers/${id}`);
      } else {
        const res = await teacherService.createTeacher(data);
        toast.success(`Teacher onboarded successfully with ID: ${res.data.teacherId}`);
        navigate('/teachers');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Error saving teacher record';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading teacher form...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'personal', label: '1. Personal Info', icon: User },
    { id: 'professional', label: '2. Professional & Subjects', icon: Briefcase },
    { id: 'assignments', label: '3. Class Assignments', icon: BookOpen },
    { id: 'contact', label: '4. Contact & Address', icon: MapPin },
    { id: 'emergency', label: '5. Emergency Contact', icon: PhoneCall },
    { id: 'documents', label: '6. Photo & Documents', icon: FileText }
  ];

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to={isEditMode ? `/teachers/${id}` : '/teachers'}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isEditMode ? 'Edit Teacher Profile' : 'Add New Teacher'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditMode
                ? 'Update faculty credentials, subjects, or contact details'
                : 'Onboard a teacher with automatic Teacher ID (TCH-YYYY-XXXX) generation'}
            </p>
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        {/* 1. Personal Info */}
        {activeTab === 'personal' && (
          <Card title="Personal Information" subtitle="Identity and biographical details">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Input
                label="Employee ID"
                placeholder="e.g. EMP-2026-001"
                required
                error={errors.employeeId?.message}
                {...register('employeeId')}
              />

              <Input
                label="First Name"
                placeholder="Evelyn"
                required
                error={errors.firstName?.message}
                {...register('firstName')}
              />

              <Input
                label="Last Name"
                placeholder="Reed"
                required
                error={errors.lastName?.message}
                {...register('lastName')}
              />

              <Input
                label="Date of Birth"
                type="date"
                required
                error={errors.dateOfBirth?.message}
                {...register('dateOfBirth')}
              />

              <Select
                label="Gender"
                required
                error={errors.gender?.message}
                options={['Male', 'Female', 'Other']}
                {...register('gender')}
              />

              <Select
                label="Blood Group"
                placeholder="Select Blood Group"
                options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']}
                {...register('bloodGroup')}
              />
            </div>

            <div className="flex justify-end mt-6 pt-4 border-t border-slate-100">
              <Button type="button" onClick={() => setActiveTab('professional')}>
                Next: Professional & Subjects →
              </Button>
            </div>
          </Card>
        )}

        {/* 2. Professional & Subjects */}
        {activeTab === 'professional' && (
          <Card
            title="Professional Details & Subjects"
            subtitle="Qualifications, department, employment type, and subjects taught"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Input
                label="Designation"
                placeholder="e.g. Senior Lecturer, PGT, TGT"
                required
                error={errors.designation?.message}
                {...register('designation')}
              />

              <Select
                label="Department"
                required
                error={errors.department?.message}
                options={DEPARTMENT_OPTIONS}
                {...register('department')}
              />

              <Input
                label="Qualification"
                placeholder="e.g. M.Sc., B.Ed."
                required
                error={errors.qualification?.message}
                {...register('qualification')}
              />

              <Input
                label="Specialization"
                placeholder="e.g. Applied Mathematics"
                error={errors.specialization?.message}
                {...register('specialization')}
              />

              <Input
                label="Experience (Years)"
                type="number"
                min="0"
                error={errors.experienceYears?.message}
                {...register('experienceYears')}
              />

              <Input
                label="Joining Date"
                type="date"
                error={errors.joiningDate?.message}
                {...register('joiningDate')}
              />

              <Select
                label="Employment Type"
                options={[
                  { value: 'full-time', label: 'Full-Time' },
                  { value: 'part-time', label: 'Part-Time' },
                  { value: 'contract', label: 'Contract' }
                ]}
                {...register('employmentType')}
              />

              <Select
                label="Status"
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'on-leave', label: 'On Leave' },
                  { value: 'inactive', label: 'Inactive' },
                  { value: 'resigned', label: 'Resigned' }
                ]}
                {...register('status')}
              />
            </div>

            {/* Subjects Tag Input */}
            <div className="mt-6 pt-5 border-t border-slate-100 space-y-3">
              <label className="text-xs font-semibold text-slate-700 block">
                Subjects Taught
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="Type a subject (e.g. Physics) and click Add"
                  value={subjectInput}
                  onChange={(e) => setSubjectInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag('subjects', subjectInput, setSubjectInput);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  icon={Plus}
                  onClick={() => handleAddTag('subjects', subjectInput, setSubjectInput)}
                >
                  Add
                </Button>
              </div>
              {subjects.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {subjects.map((sub, idx) => (
                    <Badge key={idx} variant="primary" size="md" className="gap-1.5">
                      <span>{sub}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag('subjects', sub)}
                        className="hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('personal')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('assignments')}>
                Next: Class Assignments →
              </Button>
            </div>
          </Card>
        )}

        {/* 3. Class Assignments (Placeholder Prep for Phase 3) */}
        {activeTab === 'assignments' && (
          <Card
            title="Class Assignments (Preparation)"
            subtitle="Placeholder class-teacher and section assignments (linked to Class models in Phase 3)"
          >
            <div className="space-y-5">
              <Input
                label="Class Teacher Of (Optional)"
                placeholder="e.g. Grade 10 - A"
                helperText="Leave blank if not assigned as a primary homeroom / class teacher"
                {...register('classTeacherOf')}
              />

              <div className="space-y-3">
                <label className="text-xs font-semibold text-slate-700 block">
                  Assigned Classes & Sections
                </label>
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. Grade 9 - A, Grade 10 - B"
                    value={classInput}
                    onChange={(e) => setClassInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag('assignedClasses', classInput, setClassInput);
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    icon={Plus}
                    onClick={() => handleAddTag('assignedClasses', classInput, setClassInput)}
                  >
                    Add
                  </Button>
                </div>
                {assignedClasses.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {assignedClasses.map((cls, idx) => (
                      <Badge key={idx} variant="success" size="md" className="gap-1.5">
                        <span>{cls}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveTag('assignedClasses', cls)}
                          className="hover:text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('professional')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('contact')}>
                Next: Contact & Address →
              </Button>
            </div>
          </Card>
        )}

        {/* 4. Contact & Address */}
        {activeTab === 'contact' && (
          <Card title="Contact & Address" subtitle="Official communication channels and residential address">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input
                label="Email Address"
                type="email"
                placeholder="teacher@schoolerp.com"
                required
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Phone Number"
                placeholder="9876543210"
                required
                error={errors.phone?.message}
                {...register('phone')}
              />

              <div className="sm:col-span-2">
                <Input
                  label="Street Address"
                  placeholder="45 Oak Avenue"
                  {...register('address.street')}
                />
              </div>

              <Input label="City" placeholder="Metropolis" {...register('address.city')} />
              <Input label="State / Province" placeholder="State" {...register('address.state')} />
              <Input
                label="Postal / Zip Code"
                placeholder="10002"
                {...register('address.postalCode')}
              />
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('assignments')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('emergency')}>
                Next: Emergency Contact →
              </Button>
            </div>
          </Card>
        )}

        {/* 5. Emergency Contact */}
        {activeTab === 'emergency' && (
          <Card title="Emergency Contact" subtitle="Person to reach in case of urgent situations">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <Input
                label="Contact Name"
                placeholder="Emergency contact person"
                {...register('emergencyContact.name')}
              />

              <Input
                label="Relationship"
                placeholder="e.g. Spouse, Sibling"
                {...register('emergencyContact.relation')}
              />

              <Input
                label="Phone Number"
                placeholder="Emergency phone"
                {...register('emergencyContact.phone')}
              />
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('contact')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('documents')}>
                Next: Photo & Documents →
              </Button>
            </div>
          </Card>
        )}

        {/* 6. Photo & Documents */}
        {activeTab === 'documents' && (
          <Card title="Photo & Documents" subtitle="Upload profile photo and qualification documents">
            <div className="space-y-6">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Teacher Profile Photo
                </label>
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      id="teacher-avatar-upload"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="teacher-avatar-upload"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shadow-xs transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{avatarPreview ? 'Change Photo' : 'Select Photo'}</span>
                    </label>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      JPG, PNG or WEBP up to 5MB.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Attach Documents (Optional)
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:bg-slate-50 transition-colors">
                  <input
                    type="file"
                    id="teacher-doc-upload"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.png"
                    onChange={handleDocChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="teacher-doc-upload"
                    className="inline-flex flex-col items-center gap-2 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-brand-600 hover:text-brand-700">
                      Click to upload documents
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Degree certificates, teaching license, ID proof, resume (PDF or Images)
                    </span>
                  </label>
                </div>

                {documentFiles.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    {documentFiles.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-medium text-slate-700 truncate">{doc.name}</span>
                        <button
                          type="button"
                          onClick={() => removeDoc(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-between mt-8 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('emergency')}>
                ← Back
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={submitting}
                icon={CheckCircle2}
              >
                {isEditMode ? 'Save Teacher Changes' : 'Save & Onboard Teacher'}
              </Button>
            </div>
          </Card>
        )}
      </form>
    </div>
  );
};

export default TeacherFormPage;
