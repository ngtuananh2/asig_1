const Cart = require('../models/Cart');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const populateCart = (query) => query.populate('items.product');

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  return cart;
};

const getCart = asyncHandler(async (req, res) => {
  const cart = await populateCart(await getOrCreateCart(req.user._id));

  res.status(200).json({
    status: 'success',
    data: { cart },
  });
});

const addToCart = asyncHandler(async (req, res, next) => {
  const { productId, quantity } = req.body;
  const product = await Product.findById(productId);

  if (!product) {
    return next(new AppError('Product not found', 404));
  }

  if (product.stock < quantity) {
    return next(new AppError('Insufficient stock', 400));
  }

  const cart = await getOrCreateCart(req.user._id);
  const existingItem = cart.items.find((item) => String(item.product) === String(productId));

  if (existingItem) {
    const nextQuantity = existingItem.quantity + quantity;
    if (product.stock < nextQuantity) {
      return next(new AppError('Insufficient stock', 400));
    }
    existingItem.quantity = nextQuantity;
  } else {
    cart.items.push({ product: productId, quantity });
  }

  await cart.save();

  res.status(200).json({
    status: 'success',
    message: 'Product added to cart',
    data: { cart: await populateCart(cart) },
  });
});

const updateCartItem = asyncHandler(async (req, res, next) => {
  const { productId, quantity } = req.body;
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.find((entry) => String(entry.product) === String(productId));

  if (!item) {
    return next(new AppError('Cart item not found', 404));
  }

  if (quantity === 0) {
    cart.items = cart.items.filter((entry) => String(entry.product) !== String(productId));
  } else {
    const product = await Product.findById(productId);
    if (!product) {
      return next(new AppError('Product not found', 404));
    }
    if (product.stock < quantity) {
      return next(new AppError('Insufficient stock', 400));
    }
    item.quantity = quantity;
  }

  await cart.save();

  res.status(200).json({
    status: 'success',
    message: 'Cart updated successfully',
    data: { cart: await populateCart(cart) },
  });
});

const removeFromCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((item) => String(item.product) !== String(req.params.productId));
  await cart.save();

  res.status(200).json({
    status: 'success',
    message: 'Item removed from cart',
    data: { cart: await populateCart(cart) },
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();

  res.status(200).json({
    status: 'success',
    message: 'Cart cleared successfully',
    data: { cart: await populateCart(cart) },
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};
