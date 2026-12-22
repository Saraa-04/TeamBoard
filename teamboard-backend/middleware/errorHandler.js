const ApiError = require("../utils/ApiError");

const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// Central error handler: always JSON, never leaks internals for 5xx in production
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let status = err.status || err.statusCode || 500;
  let message = err.message || "Something went wrong";
  let errors = err.errors;

  if (err.name === "MulterError") {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size must not exceed 5 MB."
        : err.message;
  } else if (err.message && err.message.startsWith("Only JPG, PNG")) {
    status = 400;
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid ID format";
  } else if (err.name === "ValidationError" && err.errors && !(err instanceof ApiError)) {
    status = 400;
    message = "Validation failed";
    errors = Object.values(err.errors).map((e) => e.message);
  } else if (err.code === 11000) {
    status = 409;
    message = "A record with this value already exists";
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    status = 401;
    message = "Not authorized, token is invalid or expired";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON body";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body too large";
  } else if (err.message === "Not allowed by CORS") {
    status = 403;
  }

  if (status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
    if (process.env.NODE_ENV === "production") {
      message = "Internal server error";
      errors = undefined;
    }
  }

  const body = { message };
  if (errors && errors.length) body.errors = errors;
  res.status(status).json(body);
};

module.exports = { notFound, errorHandler };
