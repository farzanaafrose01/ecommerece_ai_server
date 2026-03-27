/**
 * Cart Controller
 * Handles shopping cart operations
 * @module controllers/cartController
 */

const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const { Cart, Product } = require('../models');
const logger = require('../utils/logger');

/**
 * @desc    Get user's cart
 * @route   GET /api/v1/cart
 * @access  Private
 */
const getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id })
    .populate('items.product', 'name images slug isActive');

  if (!cart) {
    // Return empty cart if none exists
    return res.status(200).json({
      success: true,
      data: {
        cart: {
          items: [],
          subtotal: 0,
          tax: 0,
          shipping: 0,
          discount: 0,
          total: 0,
          itemCount: 0
        }
      }
    });
  }

  res.status(200).json({
    success: true,
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

/**
 * @desc    Add item to cart
 * @route   POST /api/v1/cart/items
 * @access  Private
 */
const addItem = asyncHandler(async (req, res) => {
  const { productId, variant, quantity } = req.body;

  // Validate product exists
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new ErrorResponse('Product not found', 404);
  }

  // Validate variant exists
  const productVariant = product.variants.find(v => v.sku === variant.sku);
  if (!productVariant) {
    throw new ErrorResponse('Product variant not found', 404);
  }

  // Check stock
  if (productVariant.quantity < quantity) {
    throw new ErrorResponse(
      `Only ${productVariant.quantity} items available in stock`,
      400
    );
  }

  // Find or create cart
  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    cart = new Cart({ user: req.user.id, items: [] });
  }

  // Check if item already exists in cart
  const existingItemIndex = cart.items.findIndex(
    item => item.product.toString() === productId && item.variant.sku === variant.sku
  );

  if (existingItemIndex > -1) {
    // Update quantity
    const newQuantity = cart.items[existingItemIndex].quantity + quantity;
    if (newQuantity > 99) {
      throw new ErrorResponse('Maximum quantity limit reached (99)', 400);
    }
    if (newQuantity > productVariant.quantity) {
      throw new ErrorResponse('Not enough stock available', 400);
    }
    cart.items[existingItemIndex].quantity = newQuantity;
  } else {
    // Add new item
    cart.items.push({
      product: productId,
      variant: {
        sku: productVariant.sku,
        size: productVariant.size,
        color: productVariant.color,
        colorHex: productVariant.colorHex
      },
      quantity,
      price: productVariant.price || product.basePrice,
      name: product.name,
      image: product.images.find(img => img.isPrimary)?.url || product.images[0]?.url
    });
  }

  await cart.save();

  // Populate and return updated cart
  await cart.populate('items.product', 'name images slug isActive');

  res.status(200).json({
    success: true,
    message: 'Item added to cart',
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

/**
 * @desc    Update cart item quantity
 * @route   PUT /api/v1/cart/items/:itemId
 * @access  Private
 */
const updateItemQuantity = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const { itemId } = req.params;

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    throw new ErrorResponse('Cart not found', 404);
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new ErrorResponse('Item not found in cart', 404);
  }

  // Check stock if increasing quantity
  if (quantity > item.quantity) {
    const product = await Product.findById(item.product);
    const variant = product.variants.find(v => v.sku === item.variant.sku);
    if (variant && quantity > variant.quantity) {
      throw new ErrorResponse(
        `Only ${variant.quantity} items available in stock`,
        400
      );
    }
  }

  if (quantity <= 0) {
    // Remove item
    item.deleteOne();
  } else {
    item.quantity = quantity;
  }

  await cart.save();
  await cart.populate('items.product', 'name images slug isActive');

  res.status(200).json({
    success: true,
    message: quantity <= 0 ? 'Item removed from cart' : 'Quantity updated',
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

/**
 * @desc    Remove item from cart
 * @route   DELETE /api/v1/cart/items/:itemId
 * @access  Private
 */
const removeItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    throw new ErrorResponse('Cart not found', 404);
  }

  const item = cart.items.id(itemId);
  if (!item) {
    throw new ErrorResponse('Item not found in cart', 404);
  }

  item.deleteOne();
  await cart.save();
  await cart.populate('items.product', 'name images slug isActive');

  res.status(200).json({
    success: true,
    message: 'Item removed from cart',
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

/**
 * @desc    Clear cart
 * @route   DELETE /api/v1/cart
 * @access  Private
 */
const clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  
  if (cart) {
    await cart.clear();
  }

  res.status(200).json({
    success: true,
    message: 'Cart cleared successfully',
    data: {
      cart: {
        items: [],
        subtotal: 0,
        tax: 0,
        shipping: 0,
        discount: 0,
        total: 0,
        itemCount: 0
      }
    }
  });
});

/**
 * @desc    Apply coupon
 * @route   POST /api/v1/cart/coupon
 * @access  Private
 */
const applyCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;

  const cart = await Cart.findOne({ user: req.user.id });
  if (!cart || cart.items.length === 0) {
    throw new ErrorResponse('Cart is empty', 400);
  }

  // TODO: Implement actual coupon validation logic
  // For now, using sample coupons
  const validCoupons = {
    'WELCOME10': { discountType: 'percentage', discountValue: 10 },
    'SAVE20': { discountType: 'percentage', discountValue: 20 },
    'FLAT50': { discountType: 'fixed', discountValue: 50 }
  };

  const coupon = validCoupons[code.toUpperCase()];
  if (!coupon) {
    throw new ErrorResponse('Invalid coupon code', 400);
  }

  // Check minimum order value
  if (cart.subtotal < 100 && coupon.discountType === 'fixed') {
    throw new ErrorResponse('Minimum order value of $100 required', 400);
  }

  await cart.applyCoupon({
    code: code.toUpperCase(),
    ...coupon
  });

  await cart.populate('items.product', 'name images slug isActive');

  res.status(200).json({
    success: true,
    message: 'Coupon applied successfully',
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

/**
 * @desc    Remove coupon
 * @route   DELETE /api/v1/cart/coupon
 * @access  Private
 */
const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ user: req.user.id });
  
  if (!cart) {
    throw new ErrorResponse('Cart not found', 404);
  }

  await cart.removeCoupon();
  await cart.populate('items.product', 'name images slug isActive');

  res.status(200).json({
    success: true,
    message: 'Coupon removed',
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

/**
 * @desc    Sync cart (for guest to logged-in user)
 * @route   POST /api/v1/cart/sync
 * @access  Private
 */
const syncCart = asyncHandler(async (req, res) => {
  const { items } = req.body;

  let cart = await Cart.findOne({ user: req.user.id });
  if (!cart) {
    cart = new Cart({ user: req.user.id, items: [] });
  }

  // Process each item from guest cart
  for (const guestItem of items) {
    const product = await Product.findById(guestItem.productId);
    if (!product || !product.isActive) continue;

    const variant = product.variants.find(v => v.sku === guestItem.variant.sku);
    if (!variant) continue;

    const existingItemIndex = cart.items.findIndex(
      item => item.product.toString() === guestItem.productId && 
              item.variant.sku === guestItem.variant.sku
    );

    const quantity = Math.min(guestItem.quantity, variant.quantity, 99);

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity = Math.min(
        cart.items[existingItemIndex].quantity + quantity,
        99
      );
    } else {
      cart.items.push({
        product: guestItem.productId,
        variant: {
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          colorHex: variant.colorHex
        },
        quantity,
        price: variant.price || product.basePrice,
        name: product.name,
        image: product.images.find(img => img.isPrimary)?.url || product.images[0]?.url
      });
    }
  }

  await cart.save();
  await cart.populate('items.product', 'name images slug isActive');

  res.status(200).json({
    success: true,
    message: 'Cart synced successfully',
    data: {
      cart: {
        ...cart.toObject(),
        itemCount: cart.getItemCount()
      }
    }
  });
});

module.exports = {
  getCart,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCart,
  applyCoupon,
  removeCoupon,
  syncCart
};
