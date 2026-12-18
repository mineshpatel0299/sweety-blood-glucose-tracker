export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    message: status >= 500 ? 'Something went wrong. Please try again.' : error.message,
    ...(error.fields && { errors: error.fields }),
  });
}
