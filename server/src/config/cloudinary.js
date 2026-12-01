import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

const isCloudinaryConfigured = Boolean(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
  console.log('[Cloudinary] Configured successfully.');
} else {
  console.warn('[Cloudinary] Credentials missing in environment. File uploads will fallback gracefully to placeholder URLs.');
}

/**
 * Uploads a file buffer to Cloudinary using a stream.
 * Gracefully fallbacks if Cloudinary is not configured.
 */
export const uploadBufferToCloudinary = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured) {
      // Graceful fallback when Cloudinary is not configured
      const mockId = `mock_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      const fallbackLabel = options.fallbackName || options.public_id || 'User';
      const fallbackUrl = options.resource_type === 'raw' || options.isDocument
        ? `https://example.com/mock-doc-${mockId}.pdf`
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackLabel)}&background=0D8ABC&color=fff`;

      return resolve({
        url: fallbackUrl,
        publicId: mockId,
        isFallback: true
      });
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder || 'school-erp',
        resource_type: options.resource_type || 'auto',
        ...options
      },
      (error, result) => {
        if (error) {
          console.error('[Cloudinary] Upload error:', error);
          return reject(error);
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          bytes: result.bytes
        });
      }
    );

    const readable = new Readable();
    readable.push(buffer);
    readable.push(null);
    readable.pipe(uploadStream);
  });
};

/**
 * Deletes an asset from Cloudinary by its publicId.
 */
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  if (!isCloudinaryConfigured || !publicId || publicId.startsWith('mock_')) {
    return true;
  }
  try {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return result.result === 'ok';
  } catch (error) {
    console.error(`[Cloudinary] Failed to delete asset ${publicId}:`, error.message);
    return false;
  }
};

export { cloudinary, isCloudinaryConfigured };
export default cloudinary;
