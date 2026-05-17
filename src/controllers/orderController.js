const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const calculateTotals = (orderItems) => {
  const itemsPrice = orderItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const taxPrice = Number((itemsPrice * 0.1).toFixed(2));
  const shippingPrice = itemsPrice > 0 ? 0 : 0;
  const totalPrice = Number((itemsPrice + taxPrice + shippingPrice).toFixed(2));

  return { itemsPrice, taxPrice, shippingPrice, totalPrice };
};

const createOrder = asyncHandler(async (req, res, next) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

  if (!cart || cart.items.length === 0) {
    return next(new AppError('Cart is empty', 400));
  }

  const orderItems = [];

  for (const item of cart.items) {
    const product = item.product;

    if (!product) {
      return next(new AppError('Product not found in cart', 404));
    }

    if (product.stock < item.quantity) {
      return next(new AppError(`Insufficient stock for ${product.name}`, 400));
    }

    product.stock -= item.quantity;
    await product.save();

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images[0] || '',
      price: product.price,
      quantity: item.quantity,
    });
  }

  const totals = calculateTotals(orderItems);
  const order = await Order.create({
    user: req.user._id,
    orderItems,
    shippingAddress: req.body.shippingAddress || {},
    paymentMethod: req.body.paymentMethod || 'cash_on_delivery',
    ...totals,
  });

  cart.items = [];
  await cart.save();

  res.status(201).json({
    status: 'success',
    message: 'Order created successfully',
    data: {
      order: await order.populate(['orderItems.product', 'user']),
    },
  });
});

const getOrders = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
  const orders = await Order.find(filter)
    .populate(['orderItems.product', 'user'])
    .sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: orders.length,
    data: { orders },
  });
});

const getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate(['orderItems.product', 'user']);

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  if (req.user.role !== 'admin' && String(order.user._id) !== String(req.user._id)) {
    return next(new AppError('Not authorized to view this order', 403));
  }

  res.status(200).json({
    status: 'success',
    data: { order },
  });
});

const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  order.status = req.body.status;
  await order.save();

  res.status(200).json({
    status: 'success',
    message: 'Order status updated successfully',
    data: { order: await order.populate(['orderItems.product', 'user']) },
  });
});

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrderStatus,
};
