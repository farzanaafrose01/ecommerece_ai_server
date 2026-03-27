/**
 * Models Index
 * Central export for all Mongoose models
 * @module models
 */

const User = require('./User');
const Product = require('./Product');
const Cart = require('./Cart');
const Order = require('./Order');

module.exports = {
  User,
  Product,
  Cart,
  Order
};
