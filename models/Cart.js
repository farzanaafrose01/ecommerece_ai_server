/**
 * Cart Model
 * Manages shopping cart for authenticated users
 * @module models/Cart
 */

const mongoose = require('mongoose');

const { Schema } = mongoose;

/**
 * Cart item sub-schema
 */
const cartItemSchema = new Schema({
  product: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  variant: {
    sku: { type: String, required: true },
    size: { type: String, required: true },
    color: { type: String, required: true },
    colorHex: { type: String }
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    max: [99, 'Quantity cannot exceed 99']
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  name: {
    type: String,
    required: true
  },
  image: {
    type: String,
    default: null
  }
}, { _id: true });

/**
 * Cart schema definition
 */
const cartSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true, // One cart per user
    index: true
  },
  items: [cartItemSchema],
  coupon: {
    code: { type: String, default: null },
    discountType: { type: String, enum: ['percentage', 'fixed'], default: null },
    discountValue: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 }
  },
  subtotal: {
    type: Number,
    default: 0,
    min: 0
  },
  tax: {
    type: Number,
    default: 0,
    min: 0
  },
  shipping: {
    type: Number,
    default: 0,
    min: 0
  },
  discount: {
    type: Number,
    default: 0,
    min: 0
  },
  total: {
    type: Number,
    default: 0,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  lastActivity: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  }
}, {
  timestamps: true
});

// Index for cart expiration cleanup
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

/**
 * Pre-save middleware to calculate totals
 */
cartSchema.pre('save', function(next) {
  this.calculateTotals();
  this.lastActivity = new Date();
  next();
});

/**
 * Calculate cart totals
 */
cartSchema.methods.calculateTotals = function() {
  // Calculate subtotal
  this.subtotal = this.items.reduce((sum, item) => {
    return sum + (item.price * item.quantity);
  }, 0);

  // Calculate discount
  if (this.coupon && this.coupon.code) {
    if (this.coupon.discountType === 'percentage') {
      this.discount = (this.subtotal * this.coupon.discountValue) / 100;
    } else {
      this.discount = this.coupon.discountValue;
    }
    // Ensure discount doesn't exceed subtotal
    this.discount = Math.min(this.discount, this.subtotal);
  } else {
    this.discount = 0;
  }

  // Calculate tax (example: 8%)
  const taxRate = 0.08;
  this.tax = (this.subtotal - this.discount) * taxRate;

  // Calculate shipping (free over $100)
  this.shipping = this.subtotal >= 100 ? 0 : 9.99;

  // Calculate total
  this.total = this.subtotal - this.discount + this.tax + this.shipping;

  // Round to 2 decimal places
  this.subtotal = Math.round(this.subtotal * 100) / 100;
  this.discount = Math.round(this.discount * 100) / 100;
  this.tax = Math.round(this.tax * 100) / 100;
  this.total = Math.round(this.total * 100) / 100;
};

/**
 * Add item to cart
 */
cartSchema.methods.addItem = async function(itemData) {
  const existingItemIndex = this.items.findIndex(item => 
    item.product.toString() === itemData.product.toString() &&
    item.variant.sku === itemData.variant.sku
  );

  if (existingItemIndex > -1) {
    // Update existing item quantity
    this.items[existingItemIndex].quantity += itemData.quantity;
    // Ensure max quantity
    this.items[existingItemIndex].quantity = Math.min(
      this.items[existingItemIndex].quantity,
      99
    );
  } else {
    // Add new item
    this.items.push(itemData);
  }

  await this.save();
  return this;
};

/**
 * Update item quantity
 */
cartSchema.methods.updateItemQuantity = async function(itemId, quantity) {
  const itemIndex = this.items.findIndex(item => item._id.toString() === itemId);

  if (itemIndex === -1) {
    throw new Error('Item not found in cart');
  }

  if (quantity <= 0) {
    // Remove item if quantity is 0 or negative
    this.items.splice(itemIndex, 1);
  } else {
    this.items[itemIndex].quantity = Math.min(quantity, 99);
  }

  await this.save();
  return this;
};

/**
 * Remove item from cart
 */
cartSchema.methods.removeItem = async function(itemId) {
  this.items = this.items.filter(item => item._id.toString() !== itemId);
  await this.save();
  return this;
};

/**
 * Clear cart
 */
cartSchema.methods.clear = async function() {
  this.items = [];
  this.coupon = { code: null, discountType: null, discountValue: 0, discountAmount: 0 };
  this.subtotal = 0;
  this.tax = 0;
  this.shipping = 0;
  this.discount = 0;
  this.total = 0;
  await this.save();
  return this;
};

/**
 * Apply coupon
 */
cartSchema.methods.applyCoupon = async function(couponData) {
  this.coupon = {
    code: couponData.code,
    discountType: couponData.discountType,
    discountValue: couponData.discountValue,
    discountAmount: 0
  };
  await this.save();
  return this;
};

/**
 * Remove coupon
 */
cartSchema.methods.removeCoupon = async function() {
  this.coupon = { code: null, discountType: null, discountValue: 0, discountAmount: 0 };
  await this.save();
  return this;
};

/**
 * Get item count
 */
cartSchema.methods.getItemCount = function() {
  return this.items.reduce((count, item) => count + item.quantity, 0);
};

/**
 * Static method to find or create cart
 */
cartSchema.statics.findOrCreate = async function(userId) {
  let cart = await this.findOne({ user: userId });
  
  if (!cart) {
    cart = await this.create({ user: userId });
  }
  
  return cart;
};

module.exports = mongoose.model('Cart', cartSchema);
