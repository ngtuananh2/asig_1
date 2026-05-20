const express = require('express');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, adminOnly } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const {
  categorySchema,
  categoryUpdateSchema,
  categoryParamsSchema,
} = require('../utils/validators');

const router = express.Router();

/**
 * @swagger
 * /api/categories:
 *   get:
 *     tags:
 *       - Categories
 *     summary: Get all categories
 *     responses:
 *       200:
 *         description: List of categories
 *   post:
 *     tags:
 *       - Categories
 *     summary: Create a category (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *     responses:
 *       201:
 *         description: Category created successfully
 */
router
  .route('/')
  .get(getCategories)
  .post(protect, adminOnly, validate(categorySchema), createCategory);

/**
 * @swagger
 * /api/categories/{id}:
 *   put:
 *     tags:
 *       - Categories
 *     summary: Update a category (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Category updated successfully
 *   delete:
 *     tags:
 *       - Categories
 *     summary: Delete a category (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Category deleted successfully
 */
router
  .route('/:id')
  .put(
    protect,
    adminOnly,
    validate(categoryParamsSchema, 'params'),
    validate(categoryUpdateSchema),
    updateCategory
  )
  .delete(protect, adminOnly, validate(categoryParamsSchema, 'params'), deleteCategory);

module.exports = router;
