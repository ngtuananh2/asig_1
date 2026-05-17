const { z } = require('zod');

const objectIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

const authRegisterSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const authLoginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
});

const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required'),
  description: z.string().optional().default(''),
});

const categoryUpdateSchema = categorySchema.partial();

const categoryParamsSchema = z.object({
  id: objectIdSchema,
});

const productSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  description: z.string().min(10, 'Description is required'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  stock: z.coerce.number().int().nonnegative('Stock cannot be negative').default(0),
  category: objectIdSchema,
  images: z.array(z.string().url('Image must be a valid URL')).default([]),
});

const productUpdateSchema = productSchema.partial();

const productParamsSchema = z.object({
  id: objectIdSchema,
});

const productFilterSchema = z.object({
  category: z.string().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

const cartAddSchema = z.object({
  productId: objectIdSchema,
  quantity: z.coerce.number().int().positive('Quantity must be greater than 0'),
});

const cartUpdateSchema = z.object({
  productId: objectIdSchema,
  quantity: z.coerce.number().int().nonnegative('Quantity cannot be negative'),
});

const cartRemoveSchema = z.object({
  productId: objectIdSchema,
});

const orderCreateSchema = z.object({
  shippingAddress: z
    .object({
      address: z.string().min(1).default(''),
      city: z.string().min(1).default(''),
      postalCode: z.string().min(1).default(''),
      country: z.string().min(1).default(''),
    })
    .optional(),
  paymentMethod: z.string().min(1).default('cash_on_delivery').optional(),
});

const orderParamsSchema = z.object({
  id: objectIdSchema,
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'processing', 'shipped', 'delivered']),
});

const reviewCreateSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional().default(''),
});

const reviewParamsSchema = z.object({
  productId: objectIdSchema,
});

const reviewQuerySchema = z.object({
  productId: objectIdSchema,
});

module.exports = {
  objectIdSchema,
  authRegisterSchema,
  authLoginSchema,
  updateProfileSchema,
  categorySchema,
  categoryUpdateSchema,
  categoryParamsSchema,
  productSchema,
  productUpdateSchema,
  productParamsSchema,
  productFilterSchema,
  cartAddSchema,
  cartUpdateSchema,
  cartRemoveSchema,
  orderCreateSchema,
  orderParamsSchema,
  orderStatusSchema,
  reviewCreateSchema,
  reviewParamsSchema,
  reviewQuerySchema,
};
