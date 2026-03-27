/**
 * Middleware Index
 * Central export for all middleware modules
 * @module middleware
 */

const auth = require('./auth');
const { errorHandler, notFound } = require('./errorHandler');
const validator = require('./validator');

module.exports = {
  ...auth,
  errorHandler,
  notFound,
  ...validator
};
