/**
 * Product Controller
 * Handles product CRUD and search operations
 * @module controllers/productController
 */

const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const { Product } = require('../models');
const logger = require('../utils/logger');

/**
 * @desc    Get all products
 * @route   GET /api/v1/products
 * @access  Public
 */
const getProducts = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const skip = (page - 1) * limit;

  // Build filter
  const filter = { isActive: true, visibility: 'visible' };

  if (req.query.category) filter.category = req.query.category;
  if (req.query.subcategory) filter.subcategory = req.query.subcategory;
  if (req.query.isFeatured === 'true') filter.isFeatured = true;
  if (req.query.isNewArrival === 'true') filter.isNewArrival = true;
  if (req.query.brand) filter.brand = { $regex: req.query.brand, $options: 'i' };
  
  // Price range filter
  if (req.query.minPrice || req.query.maxPrice) {
    filter.basePrice = {};
    if (req.query.minPrice) filter.basePrice.$gte = parseFloat(req.query.minPrice);
    if (req.query.maxPrice) filter.basePrice.$lte = parseFloat(req.query.maxPrice);
  }

  // Tags filter
  if (req.query.tags) {
    const tags = req.query.tags.split(',');
    filter.tags = { $in: tags };
  }

  // Build sort
  let sortBy = {};
  if (req.query.sort) {
    const sortFields = req.query.sort.split(',');
    sortFields.forEach(field => {
      if (field.startsWith('-')) {
        sortBy[field.substring(1)] = -1;
      } else {
        sortBy[field] = 1;
      }
    });
  } else {
    sortBy = { createdAt: -1 };
  }

  // Execute query
  const products = await Product.find(filter)
    .skip(skip)
    .limit(limit)
    .sort(sortBy)
    .select('-costPerItem');

  const total = await Product.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      products,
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
 * @desc    Get single product by ID
 * @route   GET /api/v1/products/:id
 * @access  Public
 */
const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate({
      path: 'reviews.user',
      select: 'name avatar'
    });

  if (!product || !product.isActive) {
    throw new ErrorResponse('Product not found', 404);
  }

  // Increment view count (don't await)
  product.incrementViews();

  res.status(200).json({
    success: true,
    data: { product }
  });
});

/**
 * @desc    Get single product by slug
 * @route   GET /api/v1/products/slug/:slug
 * @access  Public
 */
const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ 
    slug: req.params.slug,
    isActive: true 
  }).populate({
    path: 'reviews.user',
    select: 'name avatar'
  });

  if (!product) {
    throw new ErrorResponse('Product not found', 404);
  }

  // Increment view count
  product.incrementViews();

  res.status(200).json({
    success: true,
    data: { product }
  });
});

/**
 * @desc    Create new product
 * @route   POST /api/v1/products
 * @access  Private/Admin
 */
const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);

  logger.info(`Product created: ${product.name} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: { product }
  });
});

/**
 * @desc    Update product
 * @route   PUT /api/v1/products/:id
 * @access  Private/Admin
 */
const updateProduct = asyncHandler(async (req, res) => {
  let product = await Product.findById(req.params.id);

  if (!product) {
    throw new ErrorResponse('Product not found', 404);
  }

  product = await Product.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  logger.info(`Product updated: ${product.name} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: { product }
  });
});

/**
 * @desc    Delete product
 * @route   DELETE /api/v1/products/:id
 * @access  Private/Admin
 */
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ErrorResponse('Product not found', 404);
  }

  // Soft delete
  product.isActive = false;
  product.visibility = 'hidden';
  await product.save();

  logger.info(`Product deactivated: ${product.name} by ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'Product deactivated successfully'
  });
});

/**
 * @desc    Search products
 * @route   GET /api/v1/products/search
 * @access  Public
 */
const searchProducts = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q) {
    throw new ErrorResponse('Please provide a search query', 400);
  }

  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const skip = (page - 1) * limit;

  const products = await Product.search(q)
    .skip(skip)
    .limit(limit);

  const total = await Product.countDocuments({
    $text: { $search: q },
    isActive: true
  });

  res.status(200).json({
    success: true,
    data: {
      products,
      query: q,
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
 * @desc    Get featured products
 * @route   GET /api/v1/products/featured
 * @access  Public
 */
const getFeaturedProducts = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 8;

  const products = await Product.find({
    isFeatured: true,
    isActive: true,
    visibility: 'visible'
  })
    .limit(limit)
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { products }
  });
});

/**
 * @desc    Get new arrivals
 * @route   GET /api/v1/products/new-arrivals
 * @access  Public
 */
const getNewArrivals = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 8;

  const products = await Product.find({
    isNewArrival: true,
    isActive: true,
    visibility: 'visible'
  })
    .limit(limit)
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { products }
  });
});

/**
 * @desc    Get products by category
 * @route   GET /api/v1/products/category/:category
 * @access  Public
 */
const getProductsByCategory = asyncHandler(async (req, res) => {
  const { category } = req.params;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const skip = (page - 1) * limit;

  const validCategories = ['men', 'women', 'accessories', 'footwear', 'bags', 'jewelry', 'sale'];
  
  if (!validCategories.includes(category)) {
    throw new ErrorResponse('Invalid category', 400);
  }

  const filter = { category, isActive: true, visibility: 'visible' };
  
  if (req.query.subcategory) {
    filter.subcategory = req.query.subcategory;
  }

  const products = await Product.find(filter)
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await Product.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      products,
      category,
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
 * @desc    Add product review
 * @route   POST /api/v1/products/:id/reviews
 * @access  Private
 */
const addReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  const product = await Product.findById(req.params.id);

  if (!product) {
    throw new ErrorResponse('Product not found', 404);
  }

  // Check if user already reviewed
  const alreadyReviewed = product.reviews.find(
    review => review.user.toString() === req.user.id
  );

  if (alreadyReviewed) {
    throw new ErrorResponse('You have already reviewed this product', 400);
  }

  // Add review
  await product.addReview({
    user: req.user.id,
    name: req.user.name,
    rating: Number(rating),
    comment
  });

  logger.info(`Review added to product ${product.name} by ${req.user.email}`);

  res.status(201).json({
    success: true,
    message: 'Review added successfully',
    data: { product }
  });
});

/**
 * @desc    Get product categories
 * @route   GET /api/v1/products/categories/list
 * @access  Public
 */
const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.distinct('category', { isActive: true });
  
  // Get subcategories for each category
  const categoriesWithSubs = await Promise.all(
    categories.map(async (category) => {
      const subcategories = await Product.distinct('subcategory', {
        category,
        isActive: true,
        subcategory: { $ne: null, $ne: '' }
      });
      return { name: category, subcategories };
    })
  );

  res.status(200).json({
    success: true,
    data: { categories: categoriesWithSubs }
  });
});

module.exports = {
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
};
