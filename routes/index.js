/**
 * Routes Index
 * Central export for all route modules
 * @module routes
 */

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const productRoutes = require('./productRoutes');
const cartRoutes = require('./cartRoutes');
const orderRoutes = require('./orderRoutes');

module.exports = {
  authRoutes,
  userRoutes,
  productRoutes,
  cartRoutes,
  orderRoutes
};
