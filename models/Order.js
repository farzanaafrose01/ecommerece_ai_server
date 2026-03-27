/**
 * Order Model
 * Manages orders in the e-commerce system
 * @module models/Order
 */

const mongoose = require('mongoose');

const { Schema } = mongoose;

/**
 * Order item sub-schema
 */
const orderItemSchema = new Schema({
  product: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  variant: {
    sku: { type: String, required: true },
    size: { type: String, required: true },
    color: { type: String, required: true }
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  image: {
    type: String
  }
}, { _id: true });

/**
 * Shipping address sub-schema
 */
const shippingAddressSchema = new Schema({
  name: { type: String, required: true },
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  zipCode: { type: String, required: true },
  country: { type: String, required: true, default: 'USA' },
  phone: { type: String }
}, { _id: false });

/**
 * Payment info sub-schema
 */
const paymentInfoSchema = new Schema({
  method: {
    type: String,
    enum: ['credit_card', 'debit_card', 'paypal', 'stripe', 'cod'],
    required: true
  },
  transactionId: { type: String },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'refunded', 'cancelled'],
    default: 'pending'
  },
  paidAt: { type: Date },
  amount: { type: Number, required: true }
}, { _id: false });

/**
 * Order schema definition
 */
const orderSchema = new Schema({
  orderNumber: {
    type: String,
    unique: true,
    index: true
  },
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  items: [orderItemSchema],
  shippingAddress: {
    type: shippingAddressSchema,
    required: true
  },
  billingAddress: {
    type: shippingAddressSchema
  },
  paymentInfo: {
    type: paymentInfoSchema,
    required: true
  },
  prices: {
    subtotal: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0 },
    shipping: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 }
  },
  coupon: {
    code: { type: String },
    discountType: { type: String, enum: ['percentage', 'fixed'] },
    discountValue: { type: Number }
  },
  status: {
    type: String,
    enum: [
      'pending',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
      'refunded',
      'returned'
    ],
    default: 'pending',
    index: true
  },
  fulfillmentStatus: {
    type: String,
    enum: ['unfulfilled', 'partial', 'fulfilled'],
    default: 'unfulfilled'
  },
  shipping: {
    carrier: { type: String },
    trackingNumber: { type: String },
    trackingUrl: { type: String },
    estimatedDelivery: { type: Date },
    shippedAt: { type: Date },
    deliveredAt: { type: Date },
    cost: { type: Number, default: 0 }
  },
  notes: {
    customer: { type: String, maxlength: 500 },
    internal: { type: String, maxlength: 1000, select: false }
  },
  timeline: [{
    status: { type: String, required: true },
    description: { type: String },
    timestamp: { type: Date, default: Date.now },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User' }
  }],
  isPaid: {
    type: Boolean,
    default: false
  },
  paidAt: {
    type: Date
  },
  isDelivered: {
    type: Boolean,
    default: false
  },
  deliveredAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  cancellationReason: {
    type: String,
    maxlength: 500
  },
  refundedAt: {
    type: Date
  },
  refundAmount: {
    type: Number,
    default: 0
  },
  ipAddress: {
    type: String,
    select: false
  },
  userAgent: {
    type: String,
    select: false
  }
}, {
  timestamps: true
});

// Indexes for common queries
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 'text' });
orderSchema.index({ createdAt: -1 });

/**
 * Pre-save middleware to generate order number
 */
orderSchema.pre('save', async function(next) {
  if (!this.orderNumber) {
    this.orderNumber = await generateOrderNumber();
  }

  // Set billing address to shipping address if not provided
  if (!this.billingAddress) {
    this.billingAddress = this.shippingAddress;
  }

  // Add timeline entry for status changes
  if (this.isModified('status')) {
    this.timeline.push({
      status: this.status,
      description: `Order status updated to ${this.status}`,
      timestamp: new Date()
    });
  }

  next();
});

/**
 * Generate unique order number
 * Format: NOIR-YYYYMMDD-XXXXX
 */
async function generateOrderNumber() {
  const date = new Date();
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `NOIR-${dateStr}-`;
  
  // Get count of orders for today
  const count = await mongoose.model('Order').countDocuments({
    createdAt: {
      $gte: new Date(date.setHours(0, 0, 0, 0)),
      $lt: new Date(date.setHours(23, 59, 59, 999))
    }
  });
  
  const sequence = (count + 1).toString().padStart(5, '0');
  return `${prefix}${sequence}`;
}

/**
 * Mark order as paid
 */
orderSchema.methods.markAsPaid = async function(transactionId) {
  this.isPaid = true;
  this.paidAt = new Date();
  this.paymentInfo.status = 'completed';
  this.paymentInfo.transactionId = transactionId;
  this.paymentInfo.paidAt = new Date();
  
  this.timeline.push({
    status: 'payment_received',
    description: 'Payment received successfully',
    timestamp: new Date()
  });
  
  await this.save();
  return this;
};

/**
 * Mark order as shipped
 */
orderSchema.methods.markAsShipped = async function(trackingInfo) {
  this.status = 'shipped';
  this.fulfillmentStatus = 'fulfilled';
  this.shipping = {
    ...this.shipping,
    ...trackingInfo,
    shippedAt: new Date()
  };
  
  this.timeline.push({
    status: 'shipped',
    description: `Order shipped via ${trackingInfo.carrier}`,
    timestamp: new Date()
  });
  
  await this.save();
  return this;
};

/**
 * Mark order as delivered
 */
orderSchema.methods.markAsDelivered = async function() {
  this.status = 'delivered';
  this.isDelivered = true;
  this.deliveredAt = new Date();
  this.shipping.deliveredAt = new Date();
  
  this.timeline.push({
    status: 'delivered',
    description: 'Order delivered successfully',
    timestamp: new Date()
  });
  
  await this.save();
  return this;
};

/**
 * Cancel order
 */
orderSchema.methods.cancel = async function(reason, updatedBy) {
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.cancellationReason = reason;
  
  this.timeline.push({
    status: 'cancelled',
    description: `Order cancelled: ${reason}`,
    timestamp: new Date(),
    updatedBy
  });
  
  await this.save();
  return this;
};

/**
 * Process refund
 */
orderSchema.methods.processRefund = async function(amount, reason) {
  this.status = 'refunded';
  this.refundedAt = new Date();
  this.refundAmount = amount;
  this.paymentInfo.status = 'refunded';
  
  this.timeline.push({
    status: 'refunded',
    description: `Refund processed: $${amount} - ${reason}`,
    timestamp: new Date()
  });
  
  await this.save();
  return this;
};

/**
 * Get order summary
 */
orderSchema.methods.getSummary = function() {
  return {
    orderNumber: this.orderNumber,
    status: this.status,
    isPaid: this.isPaid,
    isDelivered: this.isDelivered,
    itemCount: this.items.reduce((sum, item) => sum + item.quantity, 0),
    total: this.prices.total,
    createdAt: this.createdAt
  };
};

/**
 * Static method to get user's order history
 */
orderSchema.statics.getUserOrders = function(userId, options = {}) {
  const { page = 1, limit = 10, status } = options;
  
  const query = { user: userId };
  if (status) query.status = status;
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .populate('items.product', 'name images slug');
};

/**
 * Static method to get sales statistics
 */
orderSchema.statics.getSalesStats = async function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        status: { $nin: ['cancelled', 'refunded'] }
      }
    },
    {
      $group: {
        _id: null,
        totalSales: { $sum: '$prices.total' },
        orderCount: { $sum: 1 },
        averageOrderValue: { $avg: '$prices.total' }
      }
    }
  ]);
};

module.exports = mongoose.model('Order', orderSchema);
