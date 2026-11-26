// Application errors carry an HTTP status and a user-facing message.
// Services throw these; the central error handler turns them into JSON responses.

class AppError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.details = details;
  }
}

const badRequest = (message, details) => new AppError(400, message, details);
const unauthorized = (message = 'Please sign in.', details) => new AppError(401, message, details);
const forbidden = (message, details) => new AppError(403, message, details);
const notFound = (message, details) => new AppError(404, message, details);
const conflict = (message, details) => new AppError(409, message, details);
const gone = (message, details) => new AppError(410, message, details);
const tooManyRequests = (message, details) => new AppError(429, message, details);
const badGateway = (message, details) => new AppError(502, message, details);

module.exports = {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  gone,
  tooManyRequests,
  badGateway,
};
