/**
 * Authentication Routes
 * Defines routes for user authentication
 * @module routes/authRoutes
 */

const express = require('express');
const router = express.Router();

const {
  register,
  login,
  getMe,
  logout,
  refreshAccessToken,
  updatePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification
} = require('../controllers/authController');

const { protect, refreshToken } = require('../middleware/auth');
const { authValidators } = require('../middleware/validator');

/**
 * @route   POST /api/v1/auth/register
 * @desc    Register new user
 * @access  Public
 */
router.post('/register', authValidators.register, register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', authValidators.login, login);

/**
 * @route   GET /api/v1/auth/me
 * @desc    Get current user
 * @access  Private
 */
router.get('/me', protect, getMe);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user
 * @access  Private
 */
router.post('/logout', protect, logout);

/**
 * @route   POST /api/v1/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', refreshToken, refreshAccessToken);

/**
 * @route   PUT /api/v1/auth/update-password
 * @desc    Update password
 * @access  Private
 */
router.put('/update-password', protect, authValidators.updatePassword, updatePassword);

/**
 * @route   POST /api/v1/auth/forgot-password
 * @desc    Forgot password
 * @access  Public
 */
router.post('/forgot-password', authValidators.forgotPassword, forgotPassword);

/**
 * @route   PUT /api/v1/auth/reset-password/:resetToken
 * @desc    Reset password
 * @access  Public
 */
router.put('/reset-password/:resetToken', authValidators.resetPassword, resetPassword);

/**
 * @route   GET /api/v1/auth/verify-email/:token
 * @desc    Verify email
 * @access  Public
 */
router.get('/verify-email/:token', verifyEmail);

/**
 * @route   POST /api/v1/auth/resend-verification
 * @desc    Resend verification email
 * @access  Private
 */
router.post('/resend-verification', protect, resendVerification);

module.exports = router;
