/**
 * Async Handler Utility
 * Eliminates need for try-catch blocks in async route handlers
 * @module utils/asyncHandler
 */

/**
 * Wraps async route handlers to catch errors and pass to error middleware
 * @function asyncHandler
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Express middleware function
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
