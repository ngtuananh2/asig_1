const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { generateToken } = require('../utils/token');

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const register = asyncHandler(async (req, res, next) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return next(new AppError('Email already exists', 400));
  }

  const user = await User.create({ name, email: normalizedEmail, password });

  res.status(201).json({
    status: 'success',
    message: 'User registered successfully',
    data: {
      user: sanitizeUser(user),
      token: generateToken({ id: user._id, role: user.role }),
    },
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user) {
    return next(new AppError('Invalid email or password', 401));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new AppError('Invalid email or password', 401));
  }

  res.status(200).json({
    status: 'success',
    message: 'Login successful',
    data: {
      user: sanitizeUser(user),
      token: generateToken({ id: user._id, role: user.role }),
    },
  });
});

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      user: sanitizeUser(req.user),
    },
  });
});

const updateProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    return next(new AppError('User not found', 404));
  }

  const { name, email, password } = req.body;

  if (name) {
    user.name = name;
  }

  if (email) {
    const normalizedEmail = email.toLowerCase();
    const emailExists = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });

    if (emailExists) {
      return next(new AppError('Email already exists', 400));
    }

    user.email = normalizedEmail;
  }

  if (password) {
    user.password = password;
  }

  await user.save();

  res.status(200).json({
    status: 'success',
    message: 'Profile updated successfully',
    data: {
      user: sanitizeUser(user),
      token: generateToken({ id: user._id, role: user.role }),
    },
  });
});

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
};
