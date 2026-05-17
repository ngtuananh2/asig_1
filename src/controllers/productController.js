const Category = require('../models/Category');
const Product = require('../models/Product');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const slugify = require('../utils/slugify');

const getCategoryByFilter = async (value) => {
  if (!value) {
    return null;
  }

  return Category.findOne({
    $or: [
      { _id: value },
      { slug: value },
      { name: new RegExp(`^${escapeRegex(value)}$`, 'i') },
    ],
  });
};

const getProducts = asyncHandler(async (req, res, next) => {
  const { category, minPrice, maxPrice, search, page, limit } = req.query;
  const filter = {};

  if (search) {
    filter.$or = [
      { name: new RegExp(escapeRegex(search), 'i') },
      { description: new RegExp(escapeRegex(search), 'i') },
    ];
  }

  if (category) {
    const categoryDoc = await getCategoryByFilter(category);
    if (!categoryDoc) {
      return next(new AppError('Category not found', 404));
    }
    filter.category = categoryDoc._id;
  }

  if (typeof minPrice !== 'undefined' || typeof maxPrice !== 'undefined') {
    filter.price = {};
    if (typeof minPrice !== 'undefined') {
      filter.price.$gte = minPrice;
    }
    if (typeof maxPrice !== 'undefined') {
      filter.price.$lte = maxPrice;
    }
  }

  const numericPage = Number(page) || 1;
  const numericLimit = Number(limit) || 10;
  const skip = (numericPage - 1) * numericLimit;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(numericLimit),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    results: products.length,
    page: numericPage,
    pages: Math.ceil(total / numericLimit),
    total,
    data: { products },
  });
});

const getProductById = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id).populate('category');

  if (!product) {
    return next(new AppError('Product not found', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { product },
  });
});

const createProduct = asyncHandler(async (req, res, next) => {
  const { name, description, price, stock = 0, category, images = [] } = req.body;
  const categoryDoc = await Category.findById(category);

  if (!categoryDoc) {
    return next(new AppError('Category not found', 404));
  }

  const existing = await Product.findOne({ name });
  if (existing) {
    return next(new AppError('Product already exists', 400));
  }

  const product = await Product.create({
    name,
    slug: slugify(name),
    description,
    price,
    stock,
    category: categoryDoc._id,
    images,
  });

  res.status(201).json({
    status: 'success',
    message: 'Product created successfully',
    data: { product: await product.populate('category') },
  });
});

const updateProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new AppError('Product not found', 404));
  }

  const { name, description, price, stock, category, images } = req.body;

  if (name && name !== product.name) {
    const duplicate = await Product.findOne({ name, _id: { $ne: product._id } });
    if (duplicate) {
      return next(new AppError('Product already exists', 400));
    }
    product.name = name;
    product.slug = slugify(name);
  }

  if (typeof description !== 'undefined') {
    product.description = description;
  }

  if (typeof price !== 'undefined') {
    product.price = price;
  }

  if (typeof stock !== 'undefined') {
    product.stock = stock;
  }

  if (typeof category !== 'undefined') {
    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      return next(new AppError('Category not found', 404));
    }
    product.category = categoryDoc._id;
  }

  if (typeof images !== 'undefined') {
    product.images = images;
  }

  await product.save();

  res.status(200).json({
    status: 'success',
    message: 'Product updated successfully',
    data: { product: await product.populate('category') },
  });
});

const deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new AppError('Product not found', 404));
  }

  await Promise.all([
    Review.deleteMany({ product: product._id }),
    product.deleteOne(),
  ]);

  res.status(200).json({
    status: 'success',
    message: 'Product deleted successfully',
  });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
