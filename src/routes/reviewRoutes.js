const express = require('express');
const { createReview, getProductReviews } = require('../controllers/reviewController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { reviewCreateSchema, reviewParamsSchema } = require('../utils/validators');

const router = express.Router({ mergeParams: true });

/**
 * @swagger
 * /api/products/{id}/reviews:
 *   get:
 *     tags:
 *       - Reviews
 *     summary: Get all reviews for a product
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of reviews
 *   post:
 *     tags:
 *       - Reviews
 *     summary: Create or update a review for a product
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *     responses:
 *       201:
 *         description: Review created successfully
 */
router.get('/', validate(reviewParamsSchema, 'params'), getProductReviews);
router.post(
  '/',
  protect,
  validate(reviewParamsSchema, 'params'),
  validate(reviewCreateSchema),
  createReview
);

module.exports = router;
