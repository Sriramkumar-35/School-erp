import Student from '../models/Student.js';
import ApiError from '../../../utils/apiError.js';
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary
} from '../../../config/cloudinary.js';

export class StudentService {
  /**
   * Create a new student with optional avatar and documents upload
   */
  static async createStudent(data, files, createdByUserId) {
    const studentData = { ...data, createdBy: createdByUserId };

    // Handle avatar upload via Cloudinary
    if (files?.avatar && files.avatar[0]) {
      const avatarFile = files.avatar[0];
      try {
        const uploadRes = await uploadBufferToCloudinary(avatarFile.buffer, {
          folder: 'school-erp/students/avatars',
          public_id: `${data.admissionNumber || 'student'}_${Date.now()}`
        });
        studentData.avatar = {
          url: uploadRes.url,
          publicId: uploadRes.publicId
        };
      } catch (err) {
        console.error('Avatar upload failed, proceeding without photo:', err.message);
      }
    }

    // Handle initial document uploads
    if (files?.documents && files.documents.length > 0) {
      studentData.documents = [];
      for (const docFile of files.documents) {
        try {
          const uploadRes = await uploadBufferToCloudinary(docFile.buffer, {
            folder: 'school-erp/students/documents',
            resource_type: 'auto'
          });
          studentData.documents.push({
            type: docFile.mimetype.includes('pdf') ? 'PDF' : 'IMAGE',
            title: docFile.originalname,
            url: uploadRes.url,
            publicId: uploadRes.publicId
          });
        } catch (err) {
          console.error(`Document upload failed for ${docFile.originalname}:`, err.message);
        }
      }
    }

    const student = new Student(studentData);
    await student.save();
    return student;
  }

  /**
   * List students with search, filtering, sorting, and pagination
   */
  static async getStudents(query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const filter = {};

    // Archive status filter
    if (query.isArchived !== undefined) {
      filter.isArchived = query.isArchived === 'true' || query.isArchived === true;
    } else {
      filter.isArchived = false; // default to non-archived
    }

    // Grade / Class filter
    if (query.grade) {
      filter.grade = { $regex: new RegExp(`^${query.grade}$`, 'i') };
    }

    // Section filter
    if (query.section) {
      filter.section = query.section.toUpperCase();
    }

    // Status filter (active, inactive, transferred)
    if (query.status) {
      filter.status = query.status;
    }

    // Search filter across studentId, admissionNumber, firstName, lastName
    if (query.search && query.search.trim()) {
      const term = query.search.trim();
      const searchRegex = new RegExp(term, 'i');
      filter.$or = [
        { studentId: searchRegex },
        { admissionNumber: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { rollNumber: searchRegex },
        { phone: searchRegex },
        { email: searchRegex }
      ];
    }

    // Sorting
    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };

    const [students, total] = await Promise.all([
      Student.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email role'),
      Student.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      students,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    };
  }

  /**
   * Get single student by ID
   */
  static async getStudentById(id) {
    const student = await Student.findById(id).populate('createdBy', 'name email role');
    if (!student) {
      throw ApiError.notFound(`Student with ID ${id} not found`);
    }
    return student;
  }

  /**
   * Update student details with optional avatar/documents update
   */
  static async updateStudent(id, data, files) {
    const student = await Student.findById(id);
    if (!student) {
      throw ApiError.notFound(`Student with ID ${id} not found`);
    }

    const updateData = { ...data };

    // If new avatar uploaded, replace existing
    if (files?.avatar && files.avatar[0]) {
      const avatarFile = files.avatar[0];
      try {
        const uploadRes = await uploadBufferToCloudinary(avatarFile.buffer, {
          folder: 'school-erp/students/avatars',
          public_id: `${student.admissionNumber}_${Date.now()}`
        });

        // Clean up previous avatar if existed
        if (student.avatar?.publicId) {
          await deleteFromCloudinary(student.avatar.publicId);
        }

        student.avatar = {
          url: uploadRes.url,
          publicId: uploadRes.publicId
        };
      } catch (err) {
        console.error('Avatar update failed:', err.message);
      }
    }

    // If new documents uploaded, append directly to student documents array
    if (files?.documents && files.documents.length > 0) {
      if (!Array.isArray(student.documents)) {
        student.documents = [];
      }
      for (const docFile of files.documents) {
        try {
          const uploadRes = await uploadBufferToCloudinary(docFile.buffer, {
            folder: 'school-erp/students/documents',
            resource_type: 'auto'
          });
          student.documents.push({
            type: docFile.mimetype.includes('pdf') ? 'PDF' : 'IMAGE',
            title: docFile.originalname,
            url: uploadRes.url,
            publicId: uploadRes.publicId
          });
        } catch (err) {
          console.error(`Document upload error for ${docFile.originalname}:`, err.message);
        }
      }
    }

    // Merge nested fields safely (address, guardian, emergencyContact)
    ['address', 'guardian', 'emergencyContact'].forEach((field) => {
      if (updateData[field] && typeof updateData[field] === 'object') {
        if (!student[field]) student[field] = {};
        for (const [key, value] of Object.entries(updateData[field])) {
          student[field][key] = value;
        }
        delete updateData[field];
      }
    });

    // Don't overwrite avatar or documents from updateData primitives
    delete updateData.avatar;
    delete updateData.documents;

    Object.assign(student, updateData);
    await student.save();

    return student;
  }

  /**
   * Quick status update
   */
  static async updateStatus(id, status) {
    const student = await Student.findById(id);
    if (!student) {
      throw ApiError.notFound(`Student with ID ${id} not found`);
    }

    student.status = status;
    await student.save();
    return student;
  }

  /**
   * Archive or Restore a student
   */
  static async toggleArchive(id, explicitIsArchived) {
    const student = await Student.findById(id);
    if (!student) {
      throw ApiError.notFound(`Student with ID ${id} not found`);
    }

    student.isArchived =
      explicitIsArchived !== undefined ? explicitIsArchived : !student.isArchived;

    await student.save();
    return student;
  }

  /**
   * Permanent deletion with Guard: ONLY if archived
   */
  static async deleteStudent(id) {
    const student = await Student.findById(id);
    if (!student) {
      throw ApiError.notFound(`Student with ID ${id} not found`);
    }

    // GUARD: Ensure student is archived before allowing permanent delete
    if (!student.isArchived) {
      throw ApiError.badRequest(
        'Cannot permanently delete an active student. Please archive the student first before deleting.'
      );
    }

    // Clean up Cloudinary assets
    if (student.avatar?.publicId) {
      await deleteFromCloudinary(student.avatar.publicId);
    }
    if (student.documents?.length > 0) {
      for (const doc of student.documents) {
        if (doc.publicId) {
          await deleteFromCloudinary(doc.publicId, 'raw');
        }
      }
    }

    await Student.findByIdAndDelete(id);

    return {
      id,
      studentId: student.studentId,
      admissionNumber: student.admissionNumber,
      message: 'Student record permanently deleted successfully'
    };
  }

  /**
   * Dashboard statistics: totals, active, inactive, transferred, recently admitted, grade/section distribution
   */
  static async getDashboardStats() {
    const [
      totalCount,
      activeCount,
      inactiveCount,
      transferredCount,
      archivedCount,
      genderStats,
      classDistribution,
      recentAdmissions
    ] = await Promise.all([
      // Total unarchived
      Student.countDocuments({ isArchived: false }),
      // Active
      Student.countDocuments({ isArchived: false, status: 'active' }),
      // Inactive
      Student.countDocuments({ isArchived: false, status: 'inactive' }),
      // Transferred
      Student.countDocuments({ isArchived: false, status: 'transferred' }),
      // Archived
      Student.countDocuments({ isArchived: true }),
      // Gender breakdown
      Student.aggregate([
        { $match: { isArchived: false } },
        { $group: { _id: '$gender', count: { $sum: 1 } } }
      ]),
      // Class and Section distribution
      Student.aggregate([
        { $match: { isArchived: false } },
        {
          $group: {
            _id: { grade: '$grade', section: '$section' },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.grade': 1, '_id.section': 1 } }
      ]),
      // Recently admitted (latest 5)
      Student.find({ isArchived: false })
        .sort({ admissionDate: -1, createdAt: -1 })
        .limit(5)
        .select('studentId admissionNumber firstName lastName grade section admissionDate status')
    ]);

    const genderMap = { Male: 0, Female: 0, Other: 0 };
    genderStats.forEach((g) => {
      if (g._id) genderMap[g._id] = g.count;
    });

    const formattedDistribution = classDistribution.map((item) => ({
      grade: item._id.grade,
      section: item._id.section,
      count: item.count
    }));

    return {
      totals: {
        all: totalCount,
        active: activeCount,
        inactive: inactiveCount,
        transferred: transferredCount,
        archived: archivedCount
      },
      genderRatio: genderMap,
      classSectionDistribution: formattedDistribution,
      recentlyAdmitted: recentAdmissions
    };
  }
}

export default StudentService;
