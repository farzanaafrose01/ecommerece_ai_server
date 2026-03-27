/**
 * Cart Routes
 * Defines routes for shopping cart operations
 * @module routes/cartRoutes
 */

const express = require('express');
const router = express.Router();

const {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
  applyCoupon,
  removeCoupon,
  syncCart
} = require('../controllers/cartController');

const { protect } = require('../middleware/auth');
const { cartValidators } = require('../middleware/validator');

// All cart routes require authentication
router.use(protect);

/**
 * @route   GET /api/v1/cart
 * @desc    Get user's cart
 * @access  Private
 */
router.get('/', getCart);

/**
 * @route   POST /api/v1/cart/items
 * @desc    Add item to cart
 * @access  Private
 */
router.post('/items', cartValidators.addItem, addItem);

/**
 * @route   PUT /api/v1/cart/items/:itemId
 * @desc    Update item quantity
 * @access  Private
 */
router.put('/items/:itemId', cartValidators.updateItem, updateItemQuantity);

/**
 * @route   DELETE /api/v1/cart/items/:itemId
 * @desc    Remove item from cart
 * @access  Private
 */
router.delete('/items/:itemId', cartValidators.removeItem, removeItem);

/**
 * @route   DELETE /api/v1/cart
 * @desc    Clear cart
 * @access  Private
 */
router.delete('/', clearCart);

/**
 * @route   POST /api/v1/cart/coupon
 * @desc    Apply coupon
 * @access  Private
 */
router.post('/coupon', cartValidators.applyCoupon, applyCoupon);

/**
 * @route   DELETE /api/v1/cart/coupon
 * @desc    Remove coupon
 * @access  Private
 */
router.delete('/coupon', removeCoupon);

/**
 * @route   POST /api/v1/cart/sync
 * @desc    Sync guest cart with user cart
 * @access  Private
 */
router.post('/sync', syncCart);

module.exports = router;
