const express = require('express');
const { getUsers } = require('../controllers/userController');
const { protect, adminOnly } = require('../middlewares/auth');

const router = express.Router();

/**
 * @swagger
 * /api/users:
 *   get:
 *     tags:
 *       - Users
 *     summary: Get all users (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of users
 */
router.get('/', protect, adminOnly, getUsers);

module.exports = router;
