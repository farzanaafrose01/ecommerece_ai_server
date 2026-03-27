/**
 * Authentication Middleware
 * Handles JWT verification and role-based access control
 * @module middleware/auth
 */

const jwt = require('jsonwebtoken');
const asyncHandler = require('../utils/asyncHandler');
const ErrorResponse = require('../utils/errorResponse');
const { User } = require('../models');

/**
 * Protect routes - Verify JWT token
 * @middleware protect
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Check for token in Authorization header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  // Check for token in cookies
  else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  // Make sure token exists
  if (!token) {
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    const user = await User.findById(decoded.id);

    if (!user) {
      return next(new ErrorResponse('User not found', 404));
    }

    // Check if user is active
    if (!user.isActive) {
      return next(new ErrorResponse('User account is deactivated', 401));
    }

    // Set user on request object
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new ErrorResponse('Invalid token', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new ErrorResponse('Token expired, please login again', 401));
    }
    return next(new ErrorResponse('Not authorized to access this route', 401));
  }
});

/**
 * Optional authentication - Verify token if present, but don't require it
 * @middleware optionalAuth
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user && user.isActive) {
        req.user = user;
      }
    } catch (error) {
      // Silently fail for optional auth
      req.user = null;
    }
  }

  next();
});

/**
 * Grant access to specific roles
 * @param {...string} roles - Allowed roles
 * @middleware authorize
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ErrorResponse('Not authorized to access this route', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ErrorResponse(
          `User role '${req.user.role}' is not authorized to access this route`,
          403
        )
      );
    }

    next();
  };
};

/**
 * Check if user owns resource or is admin
 * @middleware checkOwnership
 */
const checkOwnership = (paramName = 'userId') => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ErrorResponse('Not authorized', 401));
    }

    const resourceUserId = req.params[paramName] || req.body.userId;

    // Allow if admin or owner
    if (req.user.role === 'admin' || req.user._id.toString() === resourceUserId) {
      return next();
    }

    return next(new ErrorResponse('Not authorized to access this resource', 403));
  };
};

/**
 * Refresh token middleware
 * @middleware refreshToken
 */
const refreshToken = asyncHandler(async (req, res, next) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return next(new ErrorResponse('Refresh token required', 400));
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || !user.isActive) {
      return next(new ErrorResponse('Invalid refresh token', 401));
    }

    // Generate new tokens
    const newToken = user.generateToken();
    const newRefreshToken = user.generateRefreshToken();

    req.tokens = { token: newToken, refreshToken: newRefreshToken };
    req.user = user;
    next();
  } catch (error) {
    return next(new ErrorResponse('Invalid refresh token', 401));
  }
});

module.exports = {
  protect,
  optionalAuth,
  authorize,
  checkOwnership,
  refreshToken
};
