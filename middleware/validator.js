/**
 * Request Validator Middleware
 * Validates incoming request data using express-validator
 * @module middleware/validator
 */

const { body, param, query, validationResult } = require('express-validator');
const ErrorResponse = require('../utils/errorResponse');

/**
 * Process validation errors
 * @middleware handleValidationErrors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.path,
      message: err.msg
    }));
    
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      details: errorMessages
    });
  }
  
  next();
};

/**
 * Auth validators
 */
const authValidators = {
  register: [
    body('name')
      .trim()
      .notEmpty().withMessage('Name is required')
      .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    body('phoneNumber')
      .optional()
      .trim()
      .isMobilePhone().withMessage('Please provide a valid phone number'),
    handleValidationErrors
  ],
  
  login: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please provide a valid email')
      .normalizeEmail(),
    body('password')
      .notEmpty().withMessage('Password is required'),
    handleValidationErrors
  ],
  
  forgotPassword: [
    body('email')
      .trim()
      .notEmpty().withMessage('Email is required')
      .isEmail().withMessage('Please provide a valid email'),
    handleValidationErrors
  ],
  
  resetPassword: [
    body('password')
      .notEmpty().withMessage('Password is required')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
    body('confirmPassword')
      .notEmpty().withMessage('Please confirm your password')
      .custom((value, { req }) => {
        if (value !== req.body.password) {
          throw new Error('Passwords do not match');
        }
        return true;
      }),
    handleValidationErrors
  ],
  
  updatePassword: [
    body('currentPassword')
      .notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .notEmpty().withMessage('New password is required')
      .isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),
    handleValidationErrors
  ]
};

/**
 * User validators
 */
const userValidators = {
  updateProfile: [
    body('name')
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('phoneNumber')
      .optional()
      .trim()
      .isMobilePhone().withMessage('Please provide a valid phone number'),
    handleValidationErrors
  ],
  
  addAddress: [
    body('street')
      .trim()
      .notEmpty().withMessage('Street address is required'),
    body('city')
      .trim()
      .notEmpty().withMessage('City is required'),
    body('state')
      .trim()
      .notEmpty().withMessage('State is required'),
    body('zipCode')
      .trim()
      .notEmpty().withMessage('ZIP code is required'),
    body('country')
      .optional()
      .trim(),
    handleValidationErrors
  ],
  
  updateAddress: [
    param('addressId')
      .isMongoId().withMessage('Invalid address ID'),
    body('street')
      .optional()
      .trim(),
    body('city')
      .optional()
      .trim(),
    body('state')
      .optional()
      .trim(),
    body('zipCode')
      .optional()
      .trim(),
    handleValidationErrors
  ]
};

/**
 * Product validators
 */
const productValidators = {
  create: [
    body('name')
      .trim()
      .notEmpty().withMessage('Product name is required')
      .isLength({ max: 200 }).withMessage('Name cannot exceed 200 characters'),
    body('description')
      .trim()
      .notEmpty().withMessage('Description is required'),
    body('category')
      .trim()
      .notEmpty().withMessage('Category is required')
      .isIn(['men', 'women', 'accessories', 'footwear', 'bags', 'jewelry', 'sale'])
      .withMessage('Invalid category'),
    body('basePrice')
      .notEmpty().withMessage('Base price is required')
      .isFloat({ min: 0 }).withMessage('Price must be a positive number'),
    handleValidationErrors
  ],
  
  update: [
    param('id')
      .isMongoId().withMessage('Invalid product ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ max: 200 }),
    body('basePrice')
      .optional()
      .isFloat({ min: 0 }),
    handleValidationErrors
  ],
  
  getById: [
    param('id')
      .isMongoId().withMessage('Invalid product ID'),
    handleValidationErrors
  ],
  
  getBySlug: [
    param('slug')
      .trim()
      .notEmpty().withMessage('Slug is required'),
    handleValidationErrors
  ],
  
  addReview: [
    param('id')
      .isMongoId().withMessage('Invalid product ID'),
    body('rating')
      .notEmpty().withMessage('Rating is required')
      .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment')
      .trim()
      .notEmpty().withMessage('Comment is required')
      .isLength({ max: 1000 }).withMessage('Comment cannot exceed 1000 characters'),
    handleValidationErrors
  ],
  
  list: [
    query('page')
      .optional()
      .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('category')
      .optional()
      .isIn(['men', 'women', 'accessories', 'footwear', 'bags', 'jewelry', 'sale']),
    query('minPrice')
      .optional()
      .isFloat({ min: 0 }),
    query('maxPrice')
      .optional()
      .isFloat({ min: 0 }),
    handleValidationErrors
  ]
};

/**
 * Cart validators
 */
const cartValidators = {
  addItem: [
    body('productId')
      .notEmpty().withMessage('Product ID is required')
      .isMongoId().withMessage('Invalid product ID'),
    body('variant')
      .notEmpty().withMessage('Variant is required')
      .isObject().withMessage('Variant must be an object'),
    body('variant.sku')
      .notEmpty().withMessage('Variant SKU is required'),
    body('variant.size')
      .notEmpty().withMessage('Variant size is required'),
    body('variant.color')
      .notEmpty().withMessage('Variant color is required'),
    body('quantity')
      .notEmpty().withMessage('Quantity is required')
      .isInt({ min: 1, max: 99 }).withMessage('Quantity must be between 1 and 99'),
    handleValidationErrors
  ],
  
  updateItem: [
    param('itemId')
      .isMongoId().withMessage('Invalid item ID'),
    body('quantity')
      .notEmpty().withMessage('Quantity is required')
      .isInt({ min: 0, max: 99 }).withMessage('Quantity must be between 0 and 99'),
    handleValidationErrors
  ],
  
  removeItem: [
    param('itemId')
      .isMongoId().withMessage('Invalid item ID'),
    handleValidationErrors
  ],
  
  applyCoupon: [
    body('code')
      .trim()
      .notEmpty().withMessage('Coupon code is required'),
    handleValidationErrors
  ]
};

/**
 * Order validators
 */
const orderValidators = {
  create: [
    body('shippingAddress')
      .notEmpty().withMessage('Shipping address is required')
      .isObject().withMessage('Shipping address must be an object'),
    body('shippingAddress.name')
      .notEmpty().withMessage('Recipient name is required'),
    body('shippingAddress.street')
      .notEmpty().withMessage('Street address is required'),
    body('shippingAddress.city')
      .notEmpty().withMessage('City is required'),
    body('shippingAddress.state')
      .notEmpty().withMessage('State is required'),
    body('shippingAddress.zipCode')
      .notEmpty().withMessage('ZIP code is required'),
    body('paymentMethod')
      .notEmpty().withMessage('Payment method is required')
      .isIn(['credit_card', 'debit_card', 'paypal', 'stripe', 'cod'])
      .withMessage('Invalid payment method'),
    handleValidationErrors
  ],
  
  getById: [
    param('id')
      .isMongoId().withMessage('Invalid order ID'),
    handleValidationErrors
  ],
  
  updateStatus: [
    param('id')
      .isMongoId().withMessage('Invalid order ID'),
    body('status')
      .notEmpty().withMessage('Status is required')
      .isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
      .withMessage('Invalid status'),
    handleValidationErrors
  ],
  
  cancel: [
    param('id')
      .isMongoId().withMessage('Invalid order ID'),
    body('reason')
      .optional()
      .trim()
      .isLength({ max: 500 }),
    handleValidationErrors
  ]
};

/**
 * Pagination validator
 */
const paginationValidator = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  authValidators,
  userValidators,
  productValidators,
  cartValidators,
  orderValidators,
  paginationValidator
};
