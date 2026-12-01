import {
  uploadBufferToCloudinary,
  deleteFromCloudinary
} from '../config/cloudinary.js';

/**
 * Uploads an avatar file buffer to Cloudinary (with graceful fallback).
 */
export const uploadAvatarMedia = async (avatarFile, { folder, publicIdPrefix, fallbackName = 'User' }) => {
  if (!avatarFile) return null;

  const uploadRes = await uploadBufferToCloudinary(avatarFile.buffer, {
    folder,
    public_id: `${publicIdPrefix}_${Date.now()}`,
    fallbackName
  });

  return {
    url: uploadRes.url,
    publicId: uploadRes.publicId
  };
};

/**
 * Uploads multiple document file buffers to Cloudinary and returns normalized document objects.
 */
export const uploadDocumentsMedia = async (documentFiles = [], { folder, fallbackName = 'Document' }) => {
  const uploaded = [];
  for (const docFile of documentFiles) {
    try {
      const uploadRes = await uploadBufferToCloudinary(docFile.buffer, {
        folder,
        resource_type: 'auto',
        fallbackName,
        isDocument: true
      });
      uploaded.push({
        type: docFile.mimetype.includes('pdf') ? 'PDF' : docFile.mimetype.startsWith('image/') ? 'IMAGE' : 'DOC',
        title: docFile.originalname,
        url: uploadRes.url,
        publicId: uploadRes.publicId
      });
    } catch (err) {
      console.error(`Document upload error for ${docFile.originalname}:`, err.message);
    }
  }
  return uploaded;
};

/**
 * Cleans up avatar and documents from Cloudinary upon permanent record deletion.
 */
export const cleanupEntityMedia = async (entity) => {
  if (!entity) return;

  if (entity.avatar?.publicId) {
    await deleteFromCloudinary(entity.avatar.publicId);
  }
  if (Array.isArray(entity.documents) && entity.documents.length > 0) {
    for (const doc of entity.documents) {
      if (doc.publicId) {
        await deleteFromCloudinary(doc.publicId, 'raw');
      }
    }
  }
};

export default {
  uploadAvatarMedia,
  uploadDocumentsMedia,
  cleanupEntityMedia
};
