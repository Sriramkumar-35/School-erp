import Teacher from '../models/Teacher.js';
import ApiError from '../../../utils/apiError.js';
import { deleteFromCloudinary } from '../../../config/cloudinary.js';
import {
  uploadAvatarMedia,
  uploadDocumentsMedia,
  cleanupEntityMedia
} from '../../../utils/mediaHelper.js';
import {
  parsePaginationAndSort,
  buildPaginationMeta
} from '../../../utils/pagination.js';

export class TeacherService {
  /**
   * Create a new teacher with optional avatar and documents upload
   */
  static async createTeacher(data, files, createdByUserId) {
    // Explicit duplicate checks for clear error messages
    const normalizedEmpId = data.employeeId?.trim().toUpperCase();
    const normalizedEmail = data.email?.trim().toLowerCase();

    const existingDuplicate = await Teacher.findOne({
      $or: [
        ...(normalizedEmpId ? [{ employeeId: normalizedEmpId }] : []),
        ...(normalizedEmail ? [{ email: normalizedEmail }] : [])
      ]
    });

    if (existingDuplicate) {
      if (normalizedEmpId && existingDuplicate.employeeId === normalizedEmpId) {
        throw ApiError.conflict(`A teacher with employee ID '${normalizedEmpId}' already exists.`);
      }
      if (normalizedEmail && existingDuplicate.email === normalizedEmail) {
        throw ApiError.conflict(`A teacher with email '${normalizedEmail}' already exists.`);
      }
    }

    const teacherData = { ...data, createdBy: createdByUserId };

    if (files?.avatar && files.avatar[0]) {
      try {
        teacherData.avatar = await uploadAvatarMedia(files.avatar[0], {
          folder: 'school-erp/teachers/avatars',
          publicIdPrefix: data.employeeId || 'teacher',
          fallbackName: `${data.firstName || ''} ${data.lastName || ''}`.trim() || 'Teacher'
        });
      } catch (err) {
        console.error('Avatar upload failed, proceeding without photo:', err.message);
      }
    }

    if (files?.documents && files.documents.length > 0) {
      teacherData.documents = await uploadDocumentsMedia(files.documents, {
        folder: 'school-erp/teachers/documents',
        fallbackName: 'TeacherDoc'
      });
    }

    const teacher = new Teacher(teacherData);
    await teacher.save();
    return teacher;
  }

  /**
   * List teachers with search, filtering, sorting, and pagination
   */
  static async getTeachers(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query);

    const filter = {};

    if (query.isArchived !== undefined) {
      filter.isArchived = query.isArchived === 'true' || query.isArchived === true;
    } else {
      filter.isArchived = false;
    }

    if (query.department) {
      filter.department = { $regex: new RegExp(`^${query.department}$`, 'i') };
    }

    if (query.designation) {
      filter.designation = { $regex: new RegExp(query.designation, 'i') };
    }

    if (query.employmentType) {
      filter.employmentType = query.employmentType;
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.subject) {
      filter.subjects = { $regex: new RegExp(query.subject, 'i') };
    }

    if (query.search && query.search.trim()) {
      const searchRegex = new RegExp(query.search.trim(), 'i');
      filter.$or = [
        { teacherId: searchRegex },
        { employeeId: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { phone: searchRegex },
        { department: searchRegex },
        { designation: searchRegex },
        { subjects: searchRegex }
      ];
    }

    const [teachers, total] = await Promise.all([
      Teacher.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email role')
        .populate('userId', 'name email role isActive'),
      Teacher.countDocuments(filter)
    ]);

    return {
      teachers,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  /**
   * Get single teacher by ID
   */
  static async getTeacherById(id) {
    const teacher = await Teacher.findById(id)
      .populate('createdBy', 'name email role')
      .populate('userId', 'name email role isActive');

    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }
    return teacher;
  }

  /**
   * Update teacher details with optional avatar replacement and document append
   */
  static async updateTeacher(id, data, files) {
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    // Explicit duplicate checks when updating employeeId or email
    const normalizedEmpId = data.employeeId?.trim().toUpperCase();
    const normalizedEmail = data.email?.trim().toLowerCase();
    if (normalizedEmpId || normalizedEmail) {
      const duplicate = await Teacher.findOne({
        _id: { $ne: id },
        $or: [
          ...(normalizedEmpId ? [{ employeeId: normalizedEmpId }] : []),
          ...(normalizedEmail ? [{ email: normalizedEmail }] : [])
        ]
      });
      if (duplicate) {
        if (normalizedEmpId && duplicate.employeeId === normalizedEmpId) {
          throw ApiError.conflict(`Another teacher with employee ID '${normalizedEmpId}' already exists.`);
        }
        if (normalizedEmail && duplicate.email === normalizedEmail) {
          throw ApiError.conflict(`Another teacher with email '${normalizedEmail}' already exists.`);
        }
      }
    }

    const updateData = { ...data };

    // Replace avatar if newly uploaded
    if (files?.avatar && files.avatar[0]) {
      try {
        const uploadedAvatar = await uploadAvatarMedia(files.avatar[0], {
          folder: 'school-erp/teachers/avatars',
          publicIdPrefix: teacher.employeeId,
          fallbackName: `${teacher.firstName} ${teacher.lastName}`
        });

        if (teacher.avatar?.publicId) {
          await deleteFromCloudinary(teacher.avatar.publicId);
        }

        teacher.avatar = uploadedAvatar;
      } catch (err) {
        console.error('Avatar update failed:', err.message);
      }
    }

    // Append new documents if uploaded
    if (files?.documents && files.documents.length > 0) {
      if (!Array.isArray(teacher.documents)) {
        teacher.documents = [];
      }
      const newDocs = await uploadDocumentsMedia(files.documents, {
        folder: 'school-erp/teachers/documents',
        fallbackName: 'TeacherDoc'
      });
      teacher.documents.push(...newDocs);
    }

    // Merge nested objects safely
    ['address', 'emergencyContact'].forEach((field) => {
      if (updateData[field] && typeof updateData[field] === 'object') {
        if (!teacher[field]) teacher[field] = {};
        for (const [key, value] of Object.entries(updateData[field])) {
          teacher[field][key] = value;
        }
        delete updateData[field];
      }
    });

    delete updateData.avatar;
    delete updateData.documents;

    Object.assign(teacher, updateData);
    await teacher.save();

    return teacher;
  }

  /**
   * Quick status update
   */
  static async updateStatus(id, status) {
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    teacher.status = status;
    await teacher.save();
    return teacher;
  }

  /**
   * Archive or restore a teacher
   */
  static async toggleArchive(id, explicitIsArchived) {
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    teacher.isArchived =
      explicitIsArchived !== undefined ? explicitIsArchived : !teacher.isArchived;

    await teacher.save();
    return teacher;
  }

  /**
   * Permanent deletion with archive safety guard
   */
  static async deleteTeacher(id) {
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    if (!teacher.isArchived) {
      throw ApiError.badRequest(
        'Cannot permanently delete an active teacher. Please archive the teacher first before deleting.'
      );
    }

    await cleanupEntityMedia(teacher);
    await Teacher.findByIdAndDelete(id);

    return {
      id,
      teacherId: teacher.teacherId,
      employeeId: teacher.employeeId,
      message: 'Teacher record permanently deleted successfully'
    };
  }

  /**
   * Upload or replace teacher profile photo via Cloudinary
   */
  static async uploadPhoto(id, avatarFile) {
    if (!avatarFile) {
      throw ApiError.badRequest('Photo file is required');
    }

    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    const uploadedAvatar = await uploadAvatarMedia(avatarFile, {
      folder: 'school-erp/teachers/avatars',
      publicIdPrefix: teacher.employeeId,
      fallbackName: `${teacher.firstName} ${teacher.lastName}`
    });

    if (teacher.avatar?.publicId) {
      await deleteFromCloudinary(teacher.avatar.publicId);
    }

    teacher.avatar = uploadedAvatar;
    await teacher.save();
    return teacher;
  }

  /**
   * Delete teacher profile photo from Cloudinary and clear field
   */
  static async deletePhoto(id) {
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    if (teacher.avatar?.publicId) {
      await deleteFromCloudinary(teacher.avatar.publicId);
    }

    teacher.avatar = { url: null, publicId: null };
    await teacher.save();
    return teacher;
  }

  /**
   * Upload one or more documents to a teacher profile via Cloudinary
   */
  static async uploadDocuments(id, documentFiles = []) {
    if (!documentFiles || documentFiles.length === 0) {
      throw ApiError.badRequest('At least one document file is required');
    }

    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    if (!Array.isArray(teacher.documents)) {
      teacher.documents = [];
    }

    const uploadedDocs = await uploadDocumentsMedia(documentFiles, {
      folder: 'school-erp/teachers/documents',
      fallbackName: 'TeacherDoc'
    });

    teacher.documents.push(...uploadedDocs);
    await teacher.save();
    return teacher;
  }

  /**
   * Delete a specific document from a teacher profile and Cloudinary
   */
  static async deleteDocument(id, docId) {
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      throw ApiError.notFound(`Teacher with ID ${id} not found`);
    }

    const doc = teacher.documents.id(docId);
    if (!doc) {
      throw ApiError.notFound(`Document with ID ${docId} not found`);
    }

    if (doc.publicId) {
      const resourceType = doc.type === 'IMAGE' ? 'image' : 'raw';
      await deleteFromCloudinary(doc.publicId, resourceType);
    }

    teacher.documents.pull(docId);
    await teacher.save();
    return teacher;
  }

  /**
   * Dashboard statistics for teachers
   */
  static async getDashboardStats() {
    const [
      totalCount,
      activeCount,
      onLeaveCount,
      inactiveCount,
      resignedCount,
      archivedCount,
      genderStats,
      departmentStats,
      employmentTypeStats,
      recentJoinings
    ] = await Promise.all([
      Teacher.countDocuments({ isArchived: false }),
      Teacher.countDocuments({ isArchived: false, status: 'active' }),
      Teacher.countDocuments({ isArchived: false, status: 'on-leave' }),
      Teacher.countDocuments({ isArchived: false, status: 'inactive' }),
      Teacher.countDocuments({ isArchived: false, status: 'resigned' }),
      Teacher.countDocuments({ isArchived: true }),
      Teacher.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$gender', count: { $sum: 1 } } }
      ]),
      Teacher.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$department', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } }
      ]),
      Teacher.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$employmentType', count: { $sum: 1 } } }
      ]),
      Teacher.find({ isArchived: false })
        .sort({ joiningDate: -1, createdAt: -1 })
        .limit(5)
        .select('teacherId employeeId firstName lastName designation department employmentType joiningDate status')
    ]);

    const genderRatio = { Male: 0, Female: 0, Other: 0 };
    genderStats.forEach((g) => {
      if (g._id) genderRatio[g._id] = g.count;
    });

    const employmentTypeBreakdown = { 'full-time': 0, 'part-time': 0, contract: 0 };
    employmentTypeStats.forEach((e) => {
      if (e._id) employmentTypeBreakdown[e._id] = e.count;
    });

    const departmentDistribution = departmentStats.map((d) => ({
      department: d._id || 'Unassigned',
      count: d.count
    }));

    return {
      totals: {
        all: totalCount,
        active: activeCount,
        onLeave: onLeaveCount,
        inactive: inactiveCount,
        resigned: resignedCount,
        archived: archivedCount
      },
      genderRatio,
      employmentTypeBreakdown,
      departmentDistribution,
      recentlyJoined: recentJoinings
    };
  }
}

export default TeacherService;
