const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Requires a valid JWT (from the httpOnly cookie or Authorization header),
 * attaches the authenticated user to req.user.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authenticated. Please log in.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session invalid or expired. Please log in again.' });
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    return res.status(401).json({ success: false, message: 'Account not found or deactivated.' });
  }

  // Invalidate tokens issued before a password change.
  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime()) {
    return res.status(401).json({ success: false, message: 'Password was changed. Please log in again.' });
  }

  req.user = user;
  next();
});

/**
 * Restricts a route to specific roles. Use after `protect`.
 * Example: router.delete('/:id', protect, restrictTo('admin'), ...)
 */
const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
  }
  next();
};

module.exports = { protect, restrictTo };
