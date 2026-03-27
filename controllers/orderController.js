/**
 * Order Controller
 * Handles order operations
 * @module controllers/orderController
 */

const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const { Order, Cart, Product } = require('../models');
const logger = require('../utils/logger');

/**
 * @desc    Create new order
 * @route   POST /api/v1/orders
 * @access  Private
 */
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, billingAddress, paymentMethod, notes } = req.body;

  // Get user's cart
  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart || cart.items.length === 0) {
    throw new ErrorResponse('Your cart is empty', 400);
  }

  // Validate stock availability
  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    if (!product || !product.isActive) {
      throw new ErrorResponse(`Product "${item.name}" is no longer available`, 400);
    }

    const variant = product.variants.find(v => v.sku === item.variant.sku);
    if (!variant || variant.quantity < item.quantity) {
      throw new ErrorResponse(
        `Insufficient stock for "${item.name}" (${item.variant.size}, ${item.variant.color})`,
        400
      );
    }
  }

  // Create order items
  const orderItems = cart.items.map(item => ({
    product: item.product,
    name: item.name,
    variant: item.variant,
    quantity: item.quantity,
    price: item.price,
    image: item.image
  }));

  // Create order
  const order = await Order.create({
    user: req.user.id,
    items: orderItems,
    shippingAddress,
    billingAddress: billingAddress || shippingAddress,
    paymentInfo: {
      method: paymentMethod,
      amount: cart.total,
      status: paymentMethod === 'cod' ? 'pending' : 'pending'
    },
    prices: {
      subtotal: cart.subtotal,
      tax: cart.tax,
      shipping: cart.shipping,
      discount: cart.discount,
      total: cart.total
    },
    coupon: cart.coupon.code ? {
      code: cart.coupon.code,
      discountType: cart.coupon.discountType,
      discountValue: cart.coupon.discountValue
    } : undefined,
    notes: { customer: notes },
    ipAddress: req.ip,
    userAgent: req.headers['user-agent']
  });

  // Update product stock
  for (const item of cart.items) {
    const product = await Product.findById(item.product);
    const variant = product.variants.find(v => v.sku === item.variant.sku);
    variant.quantity -= item.quantity;
    await product.save();
  }

  // Clear cart
  await cart.clear();

  logger.info(`Order created: ${order.orderNumber} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: { order }
  });
});

/**
 * @desc    Get user's orders
 * @route   GET /api/v1/orders
 * @access  Private
 */
const getOrders = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;

  const orders = await Order.getUserOrders(req.user.id, {
    page,
    limit,
    status: req.query.status
  });

  const total = await Order.countDocuments({ 
    user: req.user.id,
    ...(req.query.status && { status: req.query.status })
  });

  res.status(200).json({
    success: true,
    data: {
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

/**
 * @desc    Get single order
 * @route   GET /api/v1/orders/:id
 * @access  Private
 */
const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('items.product', 'name images slug')
    .populate('user', 'name email');

  if (!order) {
    throw new ErrorResponse('Order not found', 404);
  }

  // Check if user owns the order or is admin
  if (order.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
    throw new ErrorResponse('Not authorized to view this order', 403);
  }

  res.status(200).json({
    success: true,
    data: { order }
  });
});

/**
 * @desc    Cancel order
 * @route   PUT /api/v1/orders/:id/cancel
 * @access  Private
 */
const cancelOrder = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ErrorResponse('Order not found', 404);
  }

  // Check ownership
  if (order.user.toString() !== req.user.id && req.user.role !== 'admin') {
    throw new ErrorResponse('Not authorized to cancel this order', 403);
  }

  // Check if order can be cancelled
  if (!['pending', 'processing'].includes(order.status)) {
    throw new ErrorResponse(
      `Cannot cancel order with status: ${order.status}`,
      400
    );
  }

  // Restore stock
  for (const item of order.items) {
    const product = await Product.findById(item.product);
    if (product) {
      const variant = product.variants.find(v => v.sku === item.variant.sku);
      if (variant) {
        variant.quantity += item.quantity;
        await product.save();
      }
    }
  }

  await order.cancel(reason || 'Cancelled by user', req.user.id);

  logger.info(`Order cancelled: ${order.orderNumber} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Order cancelled successfully',
    data: { order }
  });
});

// ==================== ADMIN CONTROLLERS ====================

/**
 * @desc    Get all orders (admin)
 * @route   GET /api/v1/orders/admin/all
 * @access  Private/Admin
 */
const getAllOrders = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  // Build filter
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.paymentStatus) filter['paymentInfo.status'] = req.query.paymentStatus;
  if (req.query.startDate && req.query.endDate) {
    filter.createdAt = {
      $gte: new Date(req.query.startDate),
      $lte: new Date(req.query.endDate)
    };
  }

  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await Order.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
});

/**
 * @desc    Update order status (admin)
 * @route   PUT /api/v1/orders/:id/status
 * @access  Private/Admin
 */
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, trackingInfo } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ErrorResponse('Order not found', 404);
  }

  // Handle specific status transitions
  switch (status) {
    case 'shipped':
      if (!trackingInfo) {
        throw new ErrorResponse('Tracking information required for shipped status', 400);
      }
      await order.markAsShipped(trackingInfo);
      break;
    case 'delivered':
      await order.markAsDelivered();
      break;
    case 'cancelled':
      // Restore stock
      for (const item of order.items) {
        const product = await Product.findById(item.product);
        if (product) {
          const variant = product.variants.find(v => v.sku === item.variant.sku);
          if (variant) {
            variant.quantity += item.quantity;
            await product.save();
          }
        }
      }
      await order.cancel(req.body.reason || 'Cancelled by admin', req.user.id);
      break;
    default:
      order.status = status;
      order.timeline.push({
        status,
        description: `Order status updated to ${status}`,
        timestamp: new Date(),
        updatedBy: req.user.id
      });
      await order.save();
  }

  logger.info(`Order ${order.orderNumber} status updated to ${status} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Order status updated',
    data: { order }
  });
});

/**
 * @desc    Process refund (admin)
 * @route   POST /api/v1/orders/:id/refund
 * @access  Private/Admin
 */
const processRefund = asyncHandler(async (req, res) => {
  const { amount, reason } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ErrorResponse('Order not found', 404);
  }

  if (order.status === 'refunded') {
    throw new ErrorResponse('Order already refunded', 400);
  }

  const refundAmount = amount || order.prices.total;

  await order.processRefund(refundAmount, reason);

  logger.info(`Refund processed for order ${order.orderNumber} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Refund processed successfully',
    data: { order }
  });
});

/**
 * @desc    Get order statistics (admin)
 * @route   GET /api/v1/orders/admin/stats
 * @access  Private/Admin
 */
const getOrderStats = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;
  
  const dateFilter = {};
  if (startDate && endDate) {
    dateFilter.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate)
    };
  }

  // Overall stats
  const stats = await Order.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: {
          $sum: {
            $cond: [
              { $in: ['$status', ['delivered', 'shipped']] },
              '$prices.total',
              0
            ]
          }
        },
        averageOrderValue: { $avg: '$prices.total' },
        pendingOrders: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        },
        processingOrders: {
          $sum: { $cond: [{ $eq: ['$status', 'processing'] }, 1, 0] }
        },
        shippedOrders: {
          $sum: { $cond: [{ $eq: ['$status', 'shipped'] }, 1, 0] }
        },
        deliveredOrders: {
          $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] }
        },
        cancelledOrders: {
          $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
        }
      }
    }
  ]);

  // Daily stats for chart
  const dailyStats = await Order.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        orders: { $sum: 1 },
        revenue: {
          $sum: {
            $cond: [
              { $in: ['$status', ['delivered', 'shipped']] },
              '$prices.total',
              0
            ]
          }
        }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 } },
    { $limit: 30 }
  ]);

  // Payment method stats
  const paymentStats = await Order.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: '$paymentInfo.method',
        count: { $sum: 1 },
        total: { $sum: '$prices.total' }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      overview: stats[0] || {
        totalOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        pendingOrders: 0,
        processingOrders: 0,
        shippedOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0
      },
      daily: dailyStats,
      byPaymentMethod: paymentStats
    }
  });
});

module.exports = {
  createOrder,
  getOrders,
  getOrder,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  processRefund,
  getOrderStats
};
