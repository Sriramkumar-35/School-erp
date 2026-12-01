import ApiError from '../utils/apiError.js';

/**
 * Validates request data against a Zod schema.
 * @param {import('zod').ZodSchema} schema
 * @param {'body' | 'query' | 'params'} source
 */
export const validate = (schema, source = 'body') => {
  return async (req, res, next) => {
    try {
      let data = req[source];

      // Handle multipart/form-data or stringified nested objects/arrays
      if (source === 'body' && data && typeof data === 'object') {
        data = { ...data };
        Object.keys(data).forEach((key) => {
          const val = data[key];
          if (typeof val === 'string') {
            const trimmed = val.trim();
            if (
              (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
              (trimmed.startsWith('[') && trimmed.endsWith(']'))
            ) {
              try {
                data[key] = JSON.parse(trimmed);
              } catch (e) {
                // Leave as string if not valid JSON
              }
            }
          }
        });
      }

      const parsed = await schema.parseAsync(data);
      req[source] = parsed;
      next();
    } catch (error) {
      if (error.errors) {
        const formattedErrors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message
        }));
        return next(new ApiError(400, 'Validation failed', formattedErrors));
      }
      next(error);
    }
  };
};

export default validate;
