export const sendSuccess = (res, data = null, message = 'OK', statusCode = 200, meta = undefined) => {
  const payload = { success: true, message, data };
  if (meta !== undefined) payload.meta = meta;
  return res.status(statusCode).json(payload);
};

export const sendCreated = (res, data = null, message = 'Created') =>
  sendSuccess(res, data, message, 201);
