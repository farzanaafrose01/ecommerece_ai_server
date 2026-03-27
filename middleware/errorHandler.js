/**
 * Error Handler Middleware
 * Centralized error handling for the application
 * @module middleware/errorHandler
 */

const ErrorResponse = require('../utils/errorResponse');
const logger = require('../utils/logger');

/**
 * Mongoose validation error handler
 * @param {Error} err - Mongoose error
 * @returns {ErrorResponse} Formatted error response
 */
const handleValidationError = (err) => {
  const messages = Object.values(err.errors).map(val => val.message);
  return new ErrorResponse(messages.join(', '), 400);
};

/**
 * Mongoose duplicate key error handler
 * @param {Error} err - Mongoose error
 * @returns {ErrorResponse} Formatted error response
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue)[0];
  const value = err.keyValue[field];
  return new ErrorResponse(
    `Duplicate field value entered: ${field} with value '${value}'. Please use another value.`,
    400
  );
};

/**
 * Mongoose cast error handler (invalid ObjectId)
 * @param {Error} err - Mongoose error
 * @returns {ErrorResponse} Formatted error response
 */
const handleCastError = (err) => {
  return new ErrorResponse(`Resource not found with id: ${err.value}`, 404);
};

/**
 * JWT error handler
 * @param {Error} err - JWT error
 * @returns {ErrorResponse} Formatted error response
 */
const handleJWTError = () => {
  return new ErrorResponse('Invalid token. Please log in again.', 401);
};

/**
 * JWT expiration error handler
 * @param {Error} err - JWT error
 * @returns {ErrorResponse} Formatted error response
 */
const handleJWTExpiredError = () => {
  return new ErrorResponse('Your token has expired. Please log in again.', 401);
};

/**
 * Main error handler middleware
 * @middleware errorHandler
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    user: req.user ? req.user._id : null
  });

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    error = handleDuplicateKeyError(err);
  }

  // Mongoose cast error (invalid ObjectId)
  if (err.name === 'CastError') {
    error = handleCastError(err);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  }

  if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  }

  // Default error response
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      details: err
    })
  });
};

/**
 * 404 Not Found handler
 * @middleware notFound
 */
const notFound = (req, res, next) => {
  const error = new ErrorResponse(`Not Found - ${req.originalUrl}`, 404);
  next(error);
};

module.exports = {
  errorHandler,
  notFound
};
