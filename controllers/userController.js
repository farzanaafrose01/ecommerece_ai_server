/**
 * User Controller
 * Handles user profile and management operations
 * @module controllers/userController
 */

const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const { User } = require('../models');
const logger = require('../utils/logger');

/**
 * @desc    Get all users
 * @route   GET /api/v1/users
 * @access  Private/Admin
 */
const getUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  // Build filter
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } }
    ];
  }

  const users = await User.find(filter)
    .select('-password -passwordResetToken -passwordResetExpire -emailVerificationToken')
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      users: users.map(user => user.getPublicProfile()),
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
 * @desc    Get single user
 * @route   GET /api/v1/users/:id
 * @access  Private/Admin
 */
const getUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('-password -passwordResetToken -passwordResetExpire -emailVerificationToken');

  if (!user) {
    throw new ErrorResponse('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: { user: user.getPublicProfile() }
  });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/v1/users/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phoneNumber, avatar } = req.body;

  const user = await User.findById(req.user.id);

  if (name) user.name = name;
  if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
  if (avatar) user.avatar = avatar;

  await user.save();

  logger.info(`Profile updated for user: ${user.email}`);

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user: user.getPublicProfile() }
  });
});

/**
 * @desc    Add address
 * @route   POST /api/v1/users/addresses
 * @access  Private
 */
const addAddress = asyncHandler(async (req, res) => {
  const { street, city, state, zipCode, country, isDefault } = req.body;

  const user = await User.findById(req.user.id);

  // If setting as default, unset other defaults
  if (isDefault) {
    user.addresses.forEach(addr => (addr.isDefault = false));
  }

  user.addresses.push({
    street,
    city,
    state,
    zipCode,
    country: country || 'USA',
    isDefault: isDefault || user.addresses.length === 0
  });

  await user.save();

  res.status(201).json({
    success: true,
    message: 'Address added successfully',
    data: { addresses: user.addresses }
  });
});

/**
 * @desc    Update address
 * @route   PUT /api/v1/users/addresses/:addressId
 * @access  Private
 */
const updateAddress = asyncHandler(async (req, res) => {
  const { street, city, state, zipCode, country, isDefault } = req.body;

  const user = await User.findById(req.user.id);

  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new ErrorResponse('Address not found', 404);
  }

  // If setting as default, unset other defaults
  if (isDefault) {
    user.addresses.forEach(addr => (addr.isDefault = false));
  }

  if (street) address.street = street;
  if (city) address.city = city;
  if (state) address.state = state;
  if (zipCode) address.zipCode = zipCode;
  if (country) address.country = country;
  if (isDefault !== undefined) address.isDefault = isDefault;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Address updated successfully',
    data: { addresses: user.addresses }
  });
});

/**
 * @desc    Delete address
 * @route   DELETE /api/v1/users/addresses/:addressId
 * @access  Private
 */
const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);

  const address = user.addresses.id(req.params.addressId);
  if (!address) {
    throw new ErrorResponse('Address not found', 404);
  }

  address.deleteOne();
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Address deleted successfully',
    data: { addresses: user.addresses }
  });
});

/**
 * @desc    Update user (admin)
 * @route   PUT /api/v1/users/:id
 * @access  Private/Admin
 */
const updateUser = asyncHandler(async (req, res) => {
  const { name, email, role, isActive } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ErrorResponse('User not found', 404);
  }

  // Prevent changing own role or active status
  if (user._id.toString() === req.user.id && (role || isActive !== undefined)) {
    throw new ErrorResponse('Cannot modify your own role or status', 400);
  }

  if (name) user.name = name;
  if (email) user.email = email.toLowerCase();
  if (role) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();

  logger.info(`User ${user.email} updated by admin: ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user: user.getPublicProfile() }
  });
});

/**
 * @desc    Delete user (admin)
 * @route   DELETE /api/v1/users/:id
 * @access  Private/Admin
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new ErrorResponse('User not found', 404);
  }

  // Prevent deleting own account
  if (user._id.toString() === req.user.id) {
    throw new ErrorResponse('Cannot delete your own account', 400);
  }

  // Soft delete - deactivate instead of remove
  user.isActive = false;
  await user.save();

  logger.info(`User ${user.email} deactivated by admin: ${req.user.email}`);

  res.status(200).json({
    success: true,
    message: 'User deactivated successfully'
  });
});

/**
 * @desc    Get user stats (admin)
 * @route   GET /api/v1/users/stats
 * @access  Private/Admin
 */
const getUserStats = asyncHandler(async (req, res) => {
  const stats = await User.aggregate([
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        activeUsers: {
          $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
        },
        verifiedUsers: {
          $sum: { $cond: [{ $eq: ['$isEmailVerified', true] }, 1, 0] }
        }
      }
    }
  ]);

  const roleStats = await User.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 }
      }
    }
  ]);

  // Users by month
  const usersByMonth = await User.aggregate([
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' }
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': -1, '_id.month': -1 } },
    { $limit: 12 }
  ]);

  res.status(200).json({
    success: true,
    data: {
      overview: stats[0] || { totalUsers: 0, activeUsers: 0, verifiedUsers: 0 },
      byRole: roleStats,
      byMonth: usersByMonth
    }
  });
});

module.exports = {
  getUsers,
  getUser,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  updateUser,
  deleteUser,
  getUserStats
};
