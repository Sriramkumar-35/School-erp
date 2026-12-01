import multer from 'multer';
import ApiError from '../utils/apiError.js';

// Memory storage keeps file buffer in RAM for direct streaming to Cloudinary
const storage = multer.memoryStorage();

const allowedMimeTypes = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const fileFilter = (req, file, cb) => {
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        `Invalid file format: ${file.mimetype}. Allowed formats: JPG, PNG, WEBP, PDF, DOC, DOCX`
      ),
      false
    );
  }
};

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB max per file
  },
  fileFilter
});

// Reusable upload middleware for profile avatar + optional documents
export const profileAndDocsUpload = upload.fields([
  { name: 'avatar', maxCount: 1 },
  { name: 'documents', maxCount: 5 }
]);

export const studentUpload = profileAndDocsUpload;
export const teacherUpload = profileAndDocsUpload;
export const avatarSingleUpload = upload.single('avatar');
export const documentsArrayUpload = upload.array('documents', 5);

export default upload;
