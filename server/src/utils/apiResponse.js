/**
 * Consistent success envelope:
 * { success: true, message, data, pagination? }
 */
export function sendSuccess(
  res,
  { statusCode = 200, message = 'Operation completed successfully', data = null, pagination } = {}
) {
  const body = { success: true, message, data };
  if (pagination) body.pagination = pagination;
  return res.status(statusCode).json(body);
}