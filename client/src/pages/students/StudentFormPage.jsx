import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  FileText,
  User,
  GraduationCap,
  Users,
  MapPin,
  PhoneCall,
  X
} from 'lucide-react';
import studentService from '../../services/studentService';
import academicsService from '../../services/academicsService';
import studentFormSchema from '../../schemas/studentSchema';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import { useToast } from '../../hooks/useToast';

export const StudentFormPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [documentFiles, setDocumentFiles] = useState([]);

  // Academic Lookups (Phase 3)
  const [academicYears, setAcademicYears] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [academicsLoaded, setAcademicsLoaded] = useState(false);

  // Active form section
  const [activeTab, setActiveTab] = useState('personal');

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(studentFormSchema),
    defaultValues: {
      admissionNumber: '',
      rollNumber: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      gender: 'Male',
      bloodGroup: '',
      academicYearRef: '',
      classRef: '',
      sectionRef: '',
      admissionDate: new Date().toISOString().split('T')[0],
      status: 'active',
      guardian: {
        guardianName: '',
        relation: 'Father',
        phone: '',
        email: '',
        occupation: '',
        fatherName: '',
        motherName: ''
      },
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
      }
    }
  });

  const watchedYearRef = watch('academicYearRef');
  const watchedClassRef = watch('classRef');

  // Load Academic Years, Classes, Sections for dynamic dropdowns
  useEffect(() => {
    const loadAcademics = async () => {
      try {
        const [yrRes, clsRes, secRes] = await Promise.all([
          academicsService.getAcademicYears({ limit: 100 }),
          academicsService.getClasses({ limit: 100, status: 'active' }),
          academicsService.getSections({ limit: 100, status: 'active' })
        ]);
        const yrs = yrRes.data.academicYears || [];
        const clss = clsRes.data.classes || [];
        const secs = secRes.data.sections || [];
        setAcademicYears(yrs);
        setClasses(clss);
        setSections(secs);

        if (!isEditMode) {
          const currentYr = yrs.find((y) => y.isCurrent) || yrs[0];
          if (currentYr) {
            setValue('academicYearRef', currentYr._id);
          }
        }
      } catch {
        toast.error('Failed to load academic options');
      } finally {
        setAcademicsLoaded(true);
      }
    };
    loadAcademics();
  }, [isEditMode, setValue, toast]);

  const filteredSections = useMemo(() => {
    return sections.filter((s) => {
      const matchYear =
        !watchedYearRef || String(s.academicYear?._id || s.academicYear) === watchedYearRef;
      const matchClass =
        !watchedClassRef || String(s.class?._id || s.class) === watchedClassRef;
      return matchYear && matchClass;
    });
  }, [sections, watchedYearRef, watchedClassRef]);

  // Fetch student in Edit mode
  useEffect(() => {
    if (isEditMode && academicsLoaded) {
      const fetchStudent = async () => {
        try {
          setLoading(true);
          const res = await studentService.getStudentById(id);
          const student = res.data;

          if (student.avatar?.url) {
            setAvatarPreview(student.avatar.url);
          }

          const matchedYearId = student.academicYearRef?._id || student.academicYearRef || '';
          const matchedClassId = student.classRef?._id || student.classRef || '';
          const matchedSectionId = student.sectionRef?._id || student.sectionRef || '';

          reset({
            admissionNumber: student.admissionNumber || '',
            rollNumber: student.rollNumber || '',
            firstName: student.firstName || '',
            lastName: student.lastName || '',
            dateOfBirth: student.dateOfBirth
              ? new Date(student.dateOfBirth).toISOString().split('T')[0]
              : '',
            gender: student.gender || 'Male',
            bloodGroup: student.bloodGroup || '',
            academicYearRef: matchedYearId,
            classRef: matchedClassId,
            sectionRef: matchedSectionId,
            admissionDate: student.admissionDate
              ? new Date(student.admissionDate).toISOString().split('T')[0]
              : '',
            status: student.status || 'active',
            guardian: {
              guardianName: student.guardian?.guardianName || '',
              relation: student.guardian?.relation || '',
              phone: student.guardian?.phone || '',
              email: student.guardian?.email || '',
              occupation: student.guardian?.occupation || '',
              fatherName: student.guardian?.fatherName || '',
              motherName: student.guardian?.motherName || ''
            },
            email: student.email || '',
            phone: student.phone || '',
            address: {
              street: student.address?.street || '',
              city: student.address?.city || '',
              state: student.address?.state || '',
              postalCode: student.address?.postalCode || ''
            },
            emergencyContact: {
              name: student.emergencyContact?.name || '',
              relation: student.emergencyContact?.relation || '',
              phone: student.emergencyContact?.phone || ''
            }
          });
        } catch (err) {
          toast.error('Failed to load student data for editing');
          navigate('/students');
        } finally {
          setLoading(false);
        }
      };

      fetchStudent();
    }
  }, [id, isEditMode, academicsLoaded, academicYears, classes, sections, reset, navigate, toast]);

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

  const onSubmit = async (formData) => {
    try {
      setSubmitting(true);
      const data = new FormData();

      // Append top-level primitive values
      Object.keys(formData).forEach((key) => {
        if (['guardian', 'address', 'emergencyContact'].includes(key)) {
          data.append(key, JSON.stringify(formData[key]));
        } else if (['academicYearRef', 'classRef', 'sectionRef'].includes(key)) {
          if (formData[key]) data.append(key, formData[key]);
        } else if (formData[key] !== undefined && formData[key] !== null) {
          data.append(key, formData[key]);
        }
      });

      // Append avatar if selected
      if (avatarFile) {
        data.append('avatar', avatarFile);
      }

      // Append documents
      documentFiles.forEach((file) => {
        data.append('documents', file);
      });

      if (isEditMode) {
        await studentService.updateStudent(id, data);
        toast.success('Student updated successfully');
        navigate(`/students/${id}`);
      } else {
        const res = await studentService.createStudent(data);
        toast.success(`Student admitted successfully with ID: ${res.data.studentId}`);
        navigate('/students');
      }
    } catch (err) {
      const firstFieldError = err.response?.data?.errors?.[0]?.message;
      const msg = firstFieldError || err.response?.data?.message || 'Error saving student record';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (formErrors) => {
    toast.error('Please fix the required fields highlighted in the form.');
    if (formErrors.admissionNumber || formErrors.firstName || formErrors.lastName || formErrors.dateOfBirth || formErrors.gender) {
      setActiveTab('personal');
    } else if (formErrors.classRef || formErrors.sectionRef || formErrors.academicYearRef) {
      setActiveTab('academic');
    } else if (formErrors.guardian) {
      setActiveTab('guardian');
    } else if (formErrors.email || formErrors.phone) {
      setActiveTab('contact');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-500 font-medium">Loading student form...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'personal', label: '1. Personal Info', icon: User },
    { id: 'academic', label: '2. Academic Info', icon: GraduationCap },
    { id: 'guardian', label: '3. Guardian Details', icon: Users },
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
            to={isEditMode ? `/students/${id}` : '/students'}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {isEditMode ? 'Edit Student Profile' : 'Enroll New Student'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {isEditMode
                ? 'Update academic, personal, or guardian records'
                : 'Fill out the multi-section admission form with automatic ID generation'}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Pills */}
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

      {/* Main Form */}
      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-6">
        {/* Section 1: Personal */}
        {activeTab === 'personal' && (
          <Card title="Personal Information" subtitle="Basic identity and biographical information">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Input
                label="Admission Number"
                placeholder="e.g. ADM-2026-001"
                required
                error={errors.admissionNumber?.message}
                {...register('admissionNumber')}
              />

              <Input
                label="Roll Number"
                placeholder="e.g. 101"
                error={errors.rollNumber?.message}
                {...register('rollNumber')}
              />

              <Input
                label="First Name"
                placeholder="John"
                required
                error={errors.firstName?.message}
                {...register('firstName')}
              />

              <Input
                label="Last Name"
                placeholder="Doe"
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
              <Button type="button" onClick={() => setActiveTab('academic')}>
                Next: Academic Info →
              </Button>
            </div>
          </Card>
        )}

        {/* Section 2: Academic */}
        {activeTab === 'academic' && (
          <Card title="Academic Details" subtitle="Academic year, class, section, and enrolment status">
            {academicsLoaded && (academicYears.length === 0 || classes.length === 0 || sections.length === 0) && (
              <div className="mb-5 p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  Configure at least one Academic Year, Class, and Section in the Academics module before admitting a student.
                </span>
                <Link to="/academics/classes" className="font-semibold underline hover:text-amber-900">
                  Go to Academics Setup →
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Select
                label="Academic Year"
                required
                placeholder="Select Academic Year"
                options={academicYears.map((y) => ({
                  value: y._id,
                  label: y.isCurrent ? `${y.name} (Current)` : y.name
                }))}
                error={errors.academicYearRef?.message}
                {...register('academicYearRef', {
                  onChange: () => {
                    setValue('sectionRef', '');
                  }
                })}
              />

              <Select
                label="Class / Grade"
                required
                placeholder="Select Class"
                options={classes.map((c) => ({ value: c._id, label: c.name }))}
                error={errors.classRef?.message}
                {...register('classRef', {
                  onChange: () => {
                    setValue('sectionRef', '');
                  }
                })}
              />

              <Select
                label="Section"
                required
                placeholder={
                  filteredSections.length > 0
                    ? 'Select Section'
                    : 'No sections configured for this class/year'
                }
                options={filteredSections.map((s) => ({
                  value: s._id,
                  label: `${s.name} (Cap: ${s.capacity})`
                }))}
                error={errors.sectionRef?.message}
                {...register('sectionRef')}
              />

              <Input
                label="Admission Date"
                type="date"
                error={errors.admissionDate?.message}
                {...register('admissionDate')}
              />

              <Select
                label="Enrolment Status"
                options={[
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                  { value: 'transferred', label: 'Transferred' }
                ]}
                {...register('status')}
              />
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('personal')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('guardian')}>
                Next: Guardian Details →
              </Button>
            </div>
          </Card>
        )}

        {/* Section 3: Guardian */}
        {activeTab === 'guardian' && (
          <Card title="Guardian Information" subtitle="Primary contact and parents details">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              <Input
                label="Guardian Full Name"
                placeholder="Robert Doe"
                required
                error={errors.guardian?.guardianName?.message}
                {...register('guardian.guardianName')}
              />

              <Select
                label="Relation to Student"
                required
                error={errors.guardian?.relation?.message}
                options={['Father', 'Mother', 'Guardian', 'Uncle', 'Aunt', 'Grandparent']}
                {...register('guardian.relation')}
              />

              <Input
                label="Guardian Phone"
                placeholder="9876543210"
                required
                error={errors.guardian?.phone?.message}
                {...register('guardian.phone')}
              />

              <Input
                label="Guardian Email"
                type="email"
                placeholder="guardian@example.com"
                error={errors.guardian?.email?.message}
                {...register('guardian.email')}
              />

              <Input
                label="Occupation"
                placeholder="Engineer, Business, Doctor"
                {...register('guardian.occupation')}
              />

              <Input
                label="Father's Name"
                placeholder="Father full name"
                {...register('guardian.fatherName')}
              />

              <Input
                label="Mother's Name"
                placeholder="Mother full name"
                {...register('guardian.motherName')}
              />
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('academic')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('contact')}>
                Next: Contact & Address →
              </Button>
            </div>
          </Card>
        )}

        {/* Section 4: Contact & Address */}
        {activeTab === 'contact' && (
          <Card title="Contact & Address" subtitle="Residential address and communication channels">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Input
                label="Student Email (optional)"
                type="email"
                placeholder="student@example.com"
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                label="Student Phone (optional)"
                placeholder="1234567890"
                error={errors.phone?.message}
                {...register('phone')}
              />

              <div className="sm:col-span-2">
                <Input
                  label="Street Address"
                  placeholder="123 Maple Street, Apt 4B"
                  {...register('address.street')}
                />
              </div>

              <Input label="City" placeholder="Metropolis" {...register('address.city')} />

              <Input label="State / Province" placeholder="State" {...register('address.state')} />

              <Input
                label="Postal / Zip Code"
                placeholder="10001"
                {...register('address.postalCode')}
              />
            </div>

            <div className="flex justify-between mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setActiveTab('guardian')}>
                ← Back
              </Button>
              <Button type="button" onClick={() => setActiveTab('emergency')}>
                Next: Emergency Contact →
              </Button>
            </div>
          </Card>
        )}

        {/* Section 5: Emergency */}
        {activeTab === 'emergency' && (
          <Card title="Emergency Contact" subtitle="Designated person to reach in case of emergencies">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <Input
                label="Contact Name"
                placeholder="Emergency contact person"
                {...register('emergencyContact.name')}
              />

              <Input
                label="Relationship"
                placeholder="e.g. Aunt, Neighbor, Family Doctor"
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

        {/* Section 6: Photo & Documents */}
        {activeTab === 'documents' && (
          <Card title="Photo & Documents" subtitle="Upload profile photo and admission documents">
            <div className="space-y-6">
              {/* Photo Upload */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Student Profile Photo
                </label>
                <div className="flex items-center gap-5">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <input
                      type="file"
                      id="avatar-upload"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      className="hidden"
                    />
                    <label
                      htmlFor="avatar-upload"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer shadow-xs transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{avatarPreview ? 'Change Photo' : 'Select Photo'}</span>
                    </label>
                    <p className="text-[11px] text-slate-400 mt-1.5">
                      JPG, PNG or WEBP up to 5MB. Hosted securely on Cloudinary.
                    </p>
                  </div>
                </div>
              </div>

              {/* Initial Documents Attachment */}
              <div className="pt-4 border-t border-slate-100">
                <label className="text-xs font-semibold text-slate-700 block mb-2">
                  Attach Documents (Optional)
                </label>
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:bg-slate-50 transition-colors">
                  <input
                    type="file"
                    id="doc-upload"
                    multiple
                    accept=".pdf,.doc,.docx,.jpg,.png"
                    onChange={handleDocChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="doc-upload"
                    className="inline-flex flex-col items-center gap-2 cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-semibold text-brand-600 hover:text-brand-700">
                      Click to upload documents
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Birth certificate, transfer certificate, medical records (PDF or Images)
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
                {isEditMode ? 'Save Student Changes' : 'Submit Enrollment'}
              </Button>
            </div>
          </Card>
        )}
      </form>
    </div>
  );
};

export default StudentFormPage;
