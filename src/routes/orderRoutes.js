const express = require('express');
const {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { orderCreateSchema, orderParamsSchema, orderStatusSchema } = require('../utils/validators');

const router = express.Router();

/**
 * @swagger
 * /api/orders:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get orders for current user or all orders for admin
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of orders
 *   post:
 *     tags:
 *       - Orders
 *     summary: Create an order from cart
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *     responses:
 *       201:
 *         description: Order created successfully
 */
router.route('/').get(protect, getOrders).post(protect, validate(orderCreateSchema), createOrder);

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     tags:
 *       - Orders
 *     summary: Get order by id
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
 *         description: Order details
 */
router.get('/:id', protect, validate(orderParamsSchema, 'params'), getOrderById);

/**
 * @swagger
 * /api/orders/{id}/status:
 *   put:
 *     tags:
 *       - Orders
 *     summary: Update order status (admin only)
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
 *       200:
 *         description: Order status updated successfully
 */
router.put(
  '/:id/status',
  protect,
  adminOnly,
  validate(orderParamsSchema, 'params'),
  validate(orderStatusSchema),
  updateOrderStatus
);

module.exports = router;
