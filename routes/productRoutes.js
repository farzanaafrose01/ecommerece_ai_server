/**
 * Product Routes
 * Defines routes for product management
 * @module routes/productRoutes
 */

const express = require('express');
const router = express.Router();

const {
  getProducts,
  getProduct,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  searchProducts,
  getFeaturedProducts,
  getNewArrivals,
  getProductsByCategory,
  addReview,
  getCategories
} = require('../controllers/productController');

const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { productValidators, paginationValidator } = require('../middleware/validator');

/**
 * @route   GET /api/v1/products
 * @desc    Get all products
 * @access  Public
 */
router.get('/', paginationValidator, getProducts);

/**
 * @route   GET /api/v1/products/search
 * @desc    Search products
 * @access  Public
 */
router.get('/search', searchProducts);

/**
 * @route   GET /api/v1/products/featured
 * @desc    Get featured products
 * @access  Public
 */
router.get('/featured', getFeaturedProducts);

/**
 * @route   GET /api/v1/products/new-arrivals
 * @desc    Get new arrivals
 * @access  Public
 */
router.get('/new-arrivals', getNewArrivals);

/**
 * @route   GET /api/v1/products/categories/list
 * @desc    Get all categories
 * @access  Public
 */
router.get('/categories/list', getCategories);

/**
 * @route   GET /api/v1/products/category/:category
 * @desc    Get products by category
 * @access  Public
 */
router.get('/category/:category', paginationValidator, getProductsByCategory);

/**
 * @route   GET /api/v1/products/slug/:slug
 * @desc    Get product by slug
 * @access  Public
 */
router.get('/slug/:slug', optionalAuth, getProductBySlug);

/**
 * @route   POST /api/v1/products/:id/reviews
 * @desc    Add product review
 * @access  Private
 */
router.post('/:id/reviews', protect, productValidators.addReview, addReview);

/**
 * @route   GET /api/v1/products/:id
 * @desc    Get single product by ID
 * @access  Public
 */
router.get('/:id', productValidators.getById, optionalAuth, getProduct);

// Admin only routes

/**
 * @route   POST /api/v1/products
 * @desc    Create product
 * @access  Private/Admin
 */
router.post('/', protect, authorize('admin'), productValidators.create, createProduct);

/**
 * @route   PUT /api/v1/products/:id
 * @desc    Update product
 * @access  Private/Admin
 */
router.put('/:id', protect, authorize('admin'), productValidators.update, updateProduct);

/**
 * @route   DELETE /api/v1/products/:id
 * @desc    Delete product
 * @access  Private/Admin
 */
router.delete('/:id', protect, authorize('admin'), productValidators.getById, deleteProduct);

module.exports = router;
