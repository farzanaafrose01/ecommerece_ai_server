/**
 * Order Routes
 * Defines routes for order management
 * @module routes/orderRoutes
 */

const express = require('express');
const router = express.Router();

const {
  createOrder,
  getOrders,
  getOrder,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  processRefund,
  getOrderStats
} = require('../controllers/orderController');

const { protect, authorize } = require('../middleware/auth');
const { orderValidators, paginationValidator } = require('../middleware/validator');

// All order routes require authentication
router.use(protect);

/**
 * @route   POST /api/v1/orders
 * @desc    Create new order
 * @access  Private
 */
router.post('/', orderValidators.create, createOrder);

/**
 * @route   GET /api/v1/orders
 * @desc    Get user's orders
 * @access  Private
 */
router.get('/', paginationValidator, getOrders);

/**
 * @route   GET /api/v1/orders/:id
 * @desc    Get single order
 * @access  Private
 */
router.get('/:id', orderValidators.getById, getOrder);

/**
 * @route   PUT /api/v1/orders/:id/cancel
 * @desc    Cancel order
 * @access  Private
 */
router.put('/:id/cancel', orderValidators.cancel, cancelOrder);

// Admin only routes

/**
 * @route   GET /api/v1/orders/admin/all
 * @desc    Get all orders (admin)
 * @access  Private/Admin
 */
router.get('/admin/all', authorize('admin'), paginationValidator, getAllOrders);

/**
 * @route   GET /api/v1/orders/admin/stats
 * @desc    Get order statistics
 * @access  Private/Admin
 */
router.get('/admin/stats', authorize('admin'), getOrderStats);

/**
 * @route   PUT /api/v1/orders/:id/status
 * @desc    Update order status
 * @access  Private/Admin
 */
router.put('/:id/status', authorize('admin'), orderValidators.updateStatus, updateOrderStatus);

/**
 * @route   POST /api/v1/orders/:id/refund
 * @desc    Process refund
 * @access  Private/Admin
 */
router.post('/:id/refund', authorize('admin'), processRefund);

module.exports = router;
