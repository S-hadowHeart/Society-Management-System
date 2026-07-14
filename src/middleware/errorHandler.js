const multer = require('multer');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');

function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  // Multer errors (file too large, wrong field, etc.)
  if (err instanceof multer.MulterError) {
    error = ApiError.badRequest(err.message);
  }

  // Prisma known request errors (unique constraint, FK violation, not found)
  if (err.code === 'P2002') {
    error = ApiError.conflict(
      `Duplicate value for unique field: ${err.meta?.target?.join(', ') || 'unknown'}`
    );
  } else if (err.code === 'P2025') {
    error = ApiError.notFound('Requested record does not exist');
  } else if (err.code === 'P2003') {
    error = ApiError.badRequest('Invalid reference to a related record');
  }

  if (!(error instanceof ApiError)) {
    // eslint-disable-next-line no-console
    console.error(err);
    error = ApiError.internal(
      env.nodeEnv === 'production' ? 'Internal server error' : err.message
    );
  }

  const response = {
    success: false,
    statusCode: error.statusCode,
    message: error.message,
  };

  if (error.details) response.details = error.details;
  if (env.nodeEnv !== 'production' && error.stack) response.stack = error.stack;

  res.status(error.statusCode).json(response);
}

module.exports = { notFoundHandler, errorHandler };
