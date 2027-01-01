import { AppError } from '../utils/AppError.js';

export const validate = (schema, source = 'body') => (req, res, next) => {
  const parsed = schema.safeParse(req[source]);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return next(new AppError(details[0]?.message || 'Validation failed', 400, 'VALIDATION_ERROR', details));
  }
  req[source] = parsed.data;
  return next();
};
