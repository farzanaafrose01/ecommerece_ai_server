/**
 * User Routes
 * Defines routes for user management
 * @module routes/userRoutes
 */

const express = require('express');
const router = express.Router();

const {
  getUsers,
  getUser,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  updateUser,
  deleteUser,
  getUserStats
} = require('../controllers/userController');

const { protect, authorize } = require('../middleware/auth');
const { userValidators, paginationValidator } = require('../middleware/validator');

// All routes require authentication
router.use(protect);

/**
 * @route   GET /api/v1/users/profile
 * @desc    Get current user profile (alias for /auth/me)
 * @access  Private
 */
router.get('/profile', (req, res) => {
  res.json({
    success: true,
    data: { user: req.user.getPublicProfile() }
  });
});

/**
 * @route   PUT /api/v1/users/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', userValidators.updateProfile, updateProfile);

/**
 * @route   POST /api/v1/users/addresses
 * @desc    Add address
 * @access  Private
 */
router.post('/addresses', userValidators.addAddress, addAddress);

/**
 * @route   PUT /api/v1/users/addresses/:addressId
 * @desc    Update address
 * @access  Private
 */
router.put('/addresses/:addressId', userValidators.updateAddress, updateAddress);

/**
 * @route   DELETE /api/v1/users/addresses/:addressId
 * @desc    Delete address
 * @access  Private
 */
router.delete('/addresses/:addressId', deleteAddress);

// Admin only routes

/**
 * @route   GET /api/v1/users
 * @desc    Get all users
 * @access  Private/Admin
 */
router.get('/', authorize('admin'), paginationValidator, getUsers);

/**
 * @route   GET /api/v1/users/stats
 * @desc    Get user statistics
 * @access  Private/Admin
 */
router.get('/stats', authorize('admin'), getUserStats);

/**
 * @route   GET /api/v1/users/:id
 * @desc    Get single user
 * @access  Private/Admin
 */
router.get('/:id', authorize('admin'), getUser);

/**
 * @route   PUT /api/v1/users/:id
 * @desc    Update user
 * @access  Private/Admin
 */
router.put('/:id', authorize('admin'), updateUser);

/**
 * @route   DELETE /api/v1/users/:id
 * @desc    Delete user
 * @access  Private/Admin
 */
router.delete('/:id', authorize('admin'), deleteUser);

module.exports = router;
