import ApiError from '../utils/apiError.js';

export const errorHandler = (err, req, res, next) => {
  let error = err;

  // If error is not an instance of ApiError, convert standard/library errors
  if (!(error instanceof ApiError)) {
    // Mongoose bad ObjectId (CastError)
    if (err.name === 'CastError') {
      const message = `Invalid resource identifier: ${err.value}`;
      error = new ApiError(400, message);
    }
    // Mongoose duplicate key error (code 11000)
    else if (err.code === 11000) {
      const field = Object.keys(err.keyValue || {})[0] || 'field';
      const message = `Duplicate value for ${field}: '${err.keyValue ? err.keyValue[field] : ''}'. Must be unique.`;
      error = new ApiError(409, message);
    }
    // Mongoose ValidationError
    else if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message
      }));
      error = new ApiError(400, 'Database validation error', errors);
    }
    // JWT errors
    else if (err.name === 'JsonWebTokenError') {
      error = new ApiError(401, 'Invalid authentication token');
    } else if (err.name === 'TokenExpiredError') {
      error = new ApiError(401, 'Authentication token has expired');
    }
    // Multer file upload errors
    else if (err.name === 'MulterError') {
      if (err.code === 'LIMIT_FILE_SIZE') {
        error = new ApiError(400, 'File size exceeds the allowed limit (5MB)');
      } else {
        error = new ApiError(400, `File upload error: ${err.message}`);
      }
    }
    // Generic fallback
    else {
      const statusCode = err.statusCode || 500;
      const message = err.message || 'Internal Server Error';
      error = new ApiError(statusCode, message, [], err.stack);
    }
  }

  const response = {
    success: false,
    message: error.message,
    ...(error.errors && error.errors.length > 0 ? { errors: error.errors } : {}),
    ...(process.env.NODE_ENV === 'development' ? { stack: error.stack } : {})
  };

  return res.status(error.statusCode || 500).json(response);
};

export default errorHandler;
