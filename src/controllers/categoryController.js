const Category = require('../models/Category');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const slugify = require('../utils/slugify');

const getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: categories.length,
    data: { categories },
  });
});

const createCategory = asyncHandler(async (req, res, next) => {
  const { name, description = '' } = req.body;
  const existing = await Category.findOne({ name });

  if (existing) {
    return next(new AppError('Category already exists', 400));
  }

  const category = await Category.create({
    name,
    description,
    slug: slugify(name),
  });

  res.status(201).json({
    status: 'success',
    message: 'Category created successfully',
    data: { category },
  });
});

const updateCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return next(new AppError('Category not found', 404));
  }

  const { name, description } = req.body;

  if (name && name !== category.name) {
    const duplicate = await Category.findOne({ name, _id: { $ne: category._id } });
    if (duplicate) {
      return next(new AppError('Category already exists', 400));
    }
    category.name = name;
    category.slug = slugify(name);
  }

  if (typeof description !== 'undefined') {
    category.description = description;
  }

  await category.save();

  res.status(200).json({
    status: 'success',
    message: 'Category updated successfully',
    data: { category },
  });
});

const deleteCategory = asyncHandler(async (req, res, next) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return next(new AppError('Category not found', 404));
  }

  const linkedProducts = await Product.countDocuments({ category: category._id });
  if (linkedProducts > 0) {
    return next(new AppError('Cannot delete category with linked products', 400));
  }

  await category.deleteOne();

  res.status(200).json({
    status: 'success',
    message: 'Category deleted successfully',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
