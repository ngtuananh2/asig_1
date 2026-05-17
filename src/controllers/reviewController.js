const Product = require('../models/Product');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const recalculateProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId });
  const numReviews = reviews.length;
  const rating = numReviews
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / numReviews
    : 0;

  await Product.findByIdAndUpdate(productId, { rating, numReviews });
};

const createReview = asyncHandler(async (req, res, next) => {
  const { rating, comment } = req.body;
  const { id: productId } = req.params;

  const product = await Product.findById(productId);
  if (!product) {
    return next(new AppError('Product not found', 404));
  }

  const existingReview = await Review.findOne({ product: productId, user: req.user._id });

  if (existingReview) {
    existingReview.rating = rating;
    existingReview.comment = comment;
    await existingReview.save();

    await recalculateProductRating(productId);

    return res.status(200).json({
      status: 'success',
      message: 'Review updated successfully',
      data: { review: existingReview },
    });
  }

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    rating,
    comment,
  });

  await recalculateProductRating(productId);

  res.status(201).json({
    status: 'success',
    message: 'Review created successfully',
    data: { review },
  });
});

const getProductReviews = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError('Product not found', 404));
  }

  const reviews = await Review.find({ product: req.params.id })
    .populate('user', 'name email role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: reviews.length,
    data: { reviews },
  });
});

module.exports = {
  createReview,
  getProductReviews,
};
