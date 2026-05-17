const express = require('express');
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} = require('../controllers/cartController');
const { protect } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { cartAddSchema, cartUpdateSchema, cartRemoveSchema } = require('../utils/validators');

const router = express.Router();

/**
 * @swagger
 * /api/cart:
 *   get:
 *     tags:
 *       - Cart
 *     summary: Get current user's cart
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current cart
 */
router.get('/', protect, getCart);

/**
 * @swagger
 * /api/cart/add:
 *   post:
 *     tags:
 *       - Cart
 *     summary: Add a product to cart
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *     responses:
 *       200:
 *         description: Product added to cart
 */
router.post('/add', protect, validate(cartAddSchema), addToCart);

/**
 * @swagger
 * /api/cart/update:
 *   put:
 *     tags:
 *       - Cart
 *     summary: Update a cart item quantity
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *     responses:
 *       200:
 *         description: Cart updated successfully
 */
router.put('/update', protect, validate(cartUpdateSchema), updateCartItem);

/**
 * @swagger
 * /api/cart/remove/{productId}:
 *   delete:
 *     tags:
 *       - Cart
 *     summary: Remove a product from cart
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Item removed from cart
 */
router.delete('/remove/:productId', protect, validate(cartRemoveSchema, 'params'), removeFromCart);

/**
 * @swagger
 * /api/cart/clear:
 *   delete:
 *     tags:
 *       - Cart
 *     summary: Clear current user's cart
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared successfully
 */
router.delete('/clear', protect, clearCart);

module.exports = router;
