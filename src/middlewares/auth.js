const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../config/jwt');

const getTokenFromRequest = (req) => {
  const authHeader = req.headers.authorization || '';

  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }

  return authHeader.split(' ')[1];
};

const protect = asyncHandler(async (req, res, next) => {
  const token = getTokenFromRequest(req);

  if (!token) {
    return next(new AppError('Not authorized, token missing', 401));
  }

  const decoded = verifyToken(token);
  const user = await User.findById(decoded.id).select('-password');

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  req.user = user;
  return next();
});

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }

  return next();
};

module.exports = { protect, adminOnly };
