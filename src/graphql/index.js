const express = require('express');
const { ApolloServer } = require('@apollo/server');
const { expressMiddleware } = require('@apollo/server/express4');
const { z } = require('zod');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Review = require('../models/Review');
const { verifyToken } = require('../config/jwt');
const { generateToken } = require('../utils/token');
const slugify = require('../utils/slugify');
const escapeRegex = require('../utils/escapeRegex');
const {
  authRegisterSchema,
  authLoginSchema,
  updateProfileSchema,
  categorySchema,
  categoryUpdateSchema,
  productSchema,
  productUpdateSchema,
  cartAddSchema,
  cartUpdateSchema,
  orderCreateSchema,
  orderStatusSchema,
  reviewCreateSchema,
} = require('../utils/validators');

const typeDefs = `
  type User {
    id: ID!
    name: String!
    email: String!
    role: String!
    createdAt: String
    updatedAt: String
  }

  type AuthPayload {
    user: User!
    token: String!
  }

  type Category {
    id: ID!
    name: String!
    slug: String!
    description: String
    createdAt: String
    updatedAt: String
  }

  type Product {
    id: ID!
    name: String!
    slug: String!
    description: String!
    price: Float!
    stock: Int!
    category: Category!
    images: [String!]!
    rating: Float
    numReviews: Int
    createdAt: String
    updatedAt: String
  }

  type CartItem {
    product: Product!
    quantity: Int!
  }

  type Cart {
    id: ID!
    user: User!
    items: [CartItem!]!
    createdAt: String
    updatedAt: String
  }

  type ShippingAddress {
    address: String
    city: String
    postalCode: String
    country: String
  }

  type OrderItem {
    product: Product!
    name: String!
    image: String
    price: Float!
    quantity: Int!
  }

  type Order {
    id: ID!
    user: User!
    orderItems: [OrderItem!]!
    shippingAddress: ShippingAddress
    paymentMethod: String
    itemsPrice: Float!
    taxPrice: Float!
    shippingPrice: Float!
    totalPrice: Float!
    status: String!
    createdAt: String
    updatedAt: String
  }

  type Review {
    id: ID!
    product: Product!
    user: User!
    rating: Int!
    comment: String
    createdAt: String
    updatedAt: String
  }

  input UpdateProfileInput {
    name: String
    email: String
    password: String
  }

  input CategoryInput {
    name: String!
    description: String
  }

  input CategoryUpdateInput {
    name: String
    description: String
  }

  input ProductInput {
    name: String!
    description: String!
    price: Float!
    stock: Int!
    category: ID!
    images: [String!]
  }

  input ProductUpdateInput {
    name: String
    description: String
    price: Float
    stock: Int
    category: ID
    images: [String!]
  }

  input ProductFilterInput {
    category: String
    minPrice: Float
    maxPrice: Float
    search: String
  }

  input OrderShippingAddressInput {
    address: String
    city: String
    postalCode: String
    country: String
  }

  input OrderInput {
    shippingAddress: OrderShippingAddressInput
    paymentMethod: String
  }

  enum OrderStatus {
    pending
    processing
    shipped
    delivered
  }

  type Query {
    me: User
    users: [User!]!
    categories: [Category!]!
    products(filter: ProductFilterInput, page: Int = 1, limit: Int = 10): [Product!]!
    product(id: ID!): Product
    cart: Cart
    orders: [Order!]!
    order(id: ID!): Order
    productReviews(productId: ID!): [Review!]!
  }

  type Mutation {
    register(name: String!, email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    updateProfile(input: UpdateProfileInput!): User!

    createCategory(input: CategoryInput!): Category!
    updateCategory(id: ID!, input: CategoryUpdateInput!): Category!
    deleteCategory(id: ID!): Boolean!

    createProduct(input: ProductInput!): Product!
    updateProduct(id: ID!, input: ProductUpdateInput!): Product!
    deleteProduct(id: ID!): Boolean!

    addToCart(productId: ID!, quantity: Int!): Cart!
    updateCartItem(productId: ID!, quantity: Int!): Cart!
    removeFromCart(productId: ID!): Cart!
    clearCart: Cart!

    createOrder(input: OrderInput): Order!
    updateOrderStatus(id: ID!, status: OrderStatus!): Order!

    createReview(productId: ID!, rating: Int!, comment: String): Review!
  }
`;

const toPlainUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const parseInput = (schema, value) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error(result.error.errors.map((item) => item.message).join(', '));
  }
  return result.data;
};

const requireAuth = (context) => {
  if (!context.user) {
    throw new Error('Not authorized');
  }
  return context.user;
};

const requireAdmin = (context) => {
  const user = requireAuth(context);
  if (user.role !== 'admin') {
    throw new Error('Admin access required');
  }
  return user;
};

const findCategoryByFilter = async (value) => {
  if (!value) {
    return null;
  }

  return Category.findOne({
    $or: [{ _id: value }, { slug: value }, { name: new RegExp(`^${escapeRegex(value)}$`, 'i') }],
  });
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
    cart = await Cart.findById(cart._id).populate('items.product');
  }
  return cart;
};

const recalculateProductRating = async (productId) => {
  const reviews = await Review.find({ product: productId });
  const numReviews = reviews.length;
  const rating = numReviews
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / numReviews
    : 0;
  await Product.findByIdAndUpdate(productId, { rating, numReviews });
};

const calculateTotals = (orderItems) => {
  const itemsPrice = orderItems.reduce((total, item) => total + item.price * item.quantity, 0);
  const taxPrice = Number((itemsPrice * 0.1).toFixed(2));
  const shippingPrice = 0;
  const totalPrice = Number((itemsPrice + taxPrice + shippingPrice).toFixed(2));

  return { itemsPrice, taxPrice, shippingPrice, totalPrice };
};

const resolvers = {
  Query: {
    me: async (_, __, context) => {
      const user = requireAuth(context);
      return toPlainUser(user);
    },
    users: async (_, __, context) => {
      requireAdmin(context);
      const users = await User.find().sort({ createdAt: -1 });
      return users.map(toPlainUser);
    },
    categories: async () => Category.find().sort({ createdAt: -1 }),
    products: async (_, { filter = {}, page = 1, limit = 10 }) => {
      const query = {};

      if (filter.search) {
        query.$or = [
          { name: new RegExp(escapeRegex(filter.search), 'i') },
          { description: new RegExp(escapeRegex(filter.search), 'i') },
        ];
      }

      if (filter.category) {
        const categoryDoc = await findCategoryByFilter(filter.category);
        if (categoryDoc) {
          query.category = categoryDoc._id;
        }
      }

      if (typeof filter.minPrice !== 'undefined' || typeof filter.maxPrice !== 'undefined') {
        query.price = {};
        if (typeof filter.minPrice !== 'undefined') {
          query.price.$gte = filter.minPrice;
        }
        if (typeof filter.maxPrice !== 'undefined') {
          query.price.$lte = filter.maxPrice;
        }
      }

      return Product.find(query)
        .populate('category')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);
    },
    product: async (_, { id }) => Product.findById(id).populate('category'),
    cart: async (_, __, context) => {
      const user = requireAuth(context);
      return getOrCreateCart(user._id);
    },
    orders: async (_, __, context) => {
      const user = requireAuth(context);
      const filter = user.role === 'admin' ? {} : { user: user._id };
      return Order.find(filter).sort({ createdAt: -1 }).populate(['orderItems.product', 'user']);
    },
    order: async (_, { id }, context) => {
      const user = requireAuth(context);
      const order = await Order.findById(id).populate(['orderItems.product', 'user']);
      if (!order) {
        throw new Error('Order not found');
      }
      if (user.role !== 'admin' && String(order.user._id) !== String(user._id)) {
        throw new Error('Not authorized to view this order');
      }
      return order;
    },
    productReviews: async (_, { productId }) => {
      const product = await Product.findById(productId);
      if (!product) {
        throw new Error('Product not found');
      }
      return Review.find({ product: productId })
        .sort({ createdAt: -1 })
        .populate('user', 'name email role');
    },
  },
  Mutation: {
    register: async (_, args) => {
      const input = parseInput(authRegisterSchema, args);
      const existingUser = await User.findOne({ email: input.email.toLowerCase() });
      if (existingUser) {
        throw new Error('Email already exists');
      }
      const user = await User.create({ ...input, email: input.email.toLowerCase() });
      return { user: toPlainUser(user), token: generateToken({ id: user._id, role: user.role }) };
    },
    login: async (_, args) => {
      const input = parseInput(authLoginSchema, args);
      const user = await User.findOne({ email: input.email.toLowerCase() }).select('+password');
      if (!user) {
        throw new Error('Invalid email or password');
      }
      const isMatch = await user.comparePassword(input.password);
      if (!isMatch) {
        throw new Error('Invalid email or password');
      }
      return { user: toPlainUser(user), token: generateToken({ id: user._id, role: user.role }) };
    },
    updateProfile: async (_, { input }, context) => {
      const user = requireAuth(context);
      const data = parseInput(updateProfileSchema, input);
      const dbUser = await User.findById(user._id).select('+password');
      if (!dbUser) {
        throw new Error('User not found');
      }
      if (typeof data.name !== 'undefined') {
        dbUser.name = data.name;
      }
      if (typeof data.email !== 'undefined') {
        const normalizedEmail = data.email.toLowerCase();
        const emailExists = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: dbUser._id },
        });
        if (emailExists) {
          throw new Error('Email already exists');
        }
        dbUser.email = normalizedEmail;
      }
      if (typeof data.password !== 'undefined') {
        dbUser.password = data.password;
      }
      await dbUser.save();
      return toPlainUser(dbUser);
    },
    createCategory: async (_, { input }, context) => {
      requireAdmin(context);
      const data = parseInput(categorySchema, input);
      const duplicate = await Category.findOne({ name: data.name });
      if (duplicate) {
        throw new Error('Category already exists');
      }
      return Category.create({
        name: data.name,
        description: data.description || '',
        slug: slugify(data.name),
      });
    },
    updateCategory: async (_, { id, input }, context) => {
      requireAdmin(context);
      parseInput(z.object({ id: z.string().regex(/^[0-9a-fA-F]{24}$/) }), { id });
      const data = parseInput(categoryUpdateSchema, input);
      const category = await Category.findById(id);
      if (!category) {
        throw new Error('Category not found');
      }
      if (typeof data.name !== 'undefined' && data.name !== category.name) {
        const duplicate = await Category.findOne({ name: data.name, _id: { $ne: category._id } });
        if (duplicate) {
          throw new Error('Category already exists');
        }
        category.name = data.name;
        category.slug = slugify(data.name);
      }
      if (typeof data.description !== 'undefined') {
        category.description = data.description;
      }
      await category.save();
      return category;
    },
    deleteCategory: async (_, { id }, context) => {
      requireAdmin(context);
      const category = await Category.findById(id);
      if (!category) {
        throw new Error('Category not found');
      }
      const linkedProducts = await Product.countDocuments({ category: category._id });
      if (linkedProducts > 0) {
        throw new Error('Cannot delete category with linked products');
      }
      await category.deleteOne();
      return true;
    },
    createProduct: async (_, { input }, context) => {
      requireAdmin(context);
      const data = parseInput(productSchema, input);
      const category = await Category.findById(data.category);
      if (!category) {
        throw new Error('Category not found');
      }
      const duplicate = await Product.findOne({ name: data.name });
      if (duplicate) {
        throw new Error('Product already exists');
      }
      return Product.create({
        name: data.name,
        slug: slugify(data.name),
        description: data.description,
        price: data.price,
        stock: data.stock,
        category: data.category,
        images: data.images || [],
      });
    },
    updateProduct: async (_, { id, input }, context) => {
      requireAdmin(context);
      const data = parseInput(productUpdateSchema, input);
      const product = await Product.findById(id);
      if (!product) {
        throw new Error('Product not found');
      }
      if (typeof data.name !== 'undefined' && data.name !== product.name) {
        const duplicate = await Product.findOne({ name: data.name, _id: { $ne: product._id } });
        if (duplicate) {
          throw new Error('Product already exists');
        }
        product.name = data.name;
        product.slug = slugify(data.name);
      }
      if (typeof data.description !== 'undefined') {
        product.description = data.description;
      }
      if (typeof data.price !== 'undefined') {
        product.price = data.price;
      }
      if (typeof data.stock !== 'undefined') {
        product.stock = data.stock;
      }
      if (typeof data.category !== 'undefined') {
        const category = await Category.findById(data.category);
        if (!category) {
          throw new Error('Category not found');
        }
        product.category = data.category;
      }
      if (typeof data.images !== 'undefined') {
        product.images = data.images;
      }
      await product.save();
      return product.populate('category');
    },
    deleteProduct: async (_, { id }, context) => {
      requireAdmin(context);
      const product = await Product.findById(id);
      if (!product) {
        throw new Error('Product not found');
      }
      await Promise.all([Review.deleteMany({ product: product._id }), product.deleteOne()]);
      return true;
    },
    addToCart: async (_, { productId, quantity }, context) => {
      const user = requireAuth(context);
      const product = await Product.findById(productId);
      if (!product) {
        throw new Error('Product not found');
      }
      if (product.stock < quantity) {
        throw new Error('Insufficient stock');
      }
      const cart = await getOrCreateCart(user._id);
      const existingItem = cart.items.find((item) => String(item.product) === String(productId));
      if (existingItem) {
        const nextQuantity = existingItem.quantity + quantity;
        if (product.stock < nextQuantity) {
          throw new Error('Insufficient stock');
        }
        existingItem.quantity = nextQuantity;
      } else {
        cart.items.push({ product: productId, quantity });
      }
      await cart.save();
      return Cart.findById(cart._id).populate('items.product');
    },
    updateCartItem: async (_, { productId, quantity }, context) => {
      const user = requireAuth(context);
      const cart = await getOrCreateCart(user._id);
      const item = cart.items.find((entry) => String(entry.product) === String(productId));
      if (!item) {
        throw new Error('Cart item not found');
      }
      if (quantity === 0) {
        cart.items = cart.items.filter((entry) => String(entry.product) !== String(productId));
      } else {
        const product = await Product.findById(productId);
        if (!product) {
          throw new Error('Product not found');
        }
        if (product.stock < quantity) {
          throw new Error('Insufficient stock');
        }
        item.quantity = quantity;
      }
      await cart.save();
      return Cart.findById(cart._id).populate('items.product');
    },
    removeFromCart: async (_, { productId }, context) => {
      const user = requireAuth(context);
      const cart = await getOrCreateCart(user._id);
      cart.items = cart.items.filter((item) => String(item.product) !== String(productId));
      await cart.save();
      return Cart.findById(cart._id).populate('items.product');
    },
    clearCart: async (_, __, context) => {
      const user = requireAuth(context);
      const cart = await getOrCreateCart(user._id);
      cart.items = [];
      await cart.save();
      return Cart.findById(cart._id).populate('items.product');
    },
    createOrder: async (_, { input = {} }, context) => {
      const user = requireAuth(context);
      const cart = await Cart.findOne({ user: user._id }).populate('items.product');
      if (!cart || cart.items.length === 0) {
        throw new Error('Cart is empty');
      }
      const orderItems = [];
      for (const item of cart.items) {
        const product = item.product;
        if (!product) {
          throw new Error('Product not found in cart');
        }
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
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
        user: user._id,
        orderItems,
        shippingAddress: input.shippingAddress || {},
        paymentMethod: input.paymentMethod || 'cash_on_delivery',
        ...totals,
      });
      cart.items = [];
      await cart.save();
      return Order.findById(order._id).populate(['orderItems.product', 'user']);
    },
    updateOrderStatus: async (_, { id, status }, context) => {
      requireAdmin(context);
      parseInput(orderStatusSchema, { status });
      const order = await Order.findById(id);
      if (!order) {
        throw new Error('Order not found');
      }
      order.status = status;
      await order.save();
      return Order.findById(order._id).populate(['orderItems.product', 'user']);
    },
    createReview: async (_, { productId, rating, comment = '' }, context) => {
      const user = requireAuth(context);
      parseInput(reviewCreateSchema, { rating, comment });
      const product = await Product.findById(productId);
      if (!product) {
        throw new Error('Product not found');
      }
      const existingReview = await Review.findOne({ product: productId, user: user._id });
      if (existingReview) {
        existingReview.rating = rating;
        existingReview.comment = comment;
        await existingReview.save();
        await recalculateProductRating(productId);
        return existingReview.populate(['user', 'product']);
      }
      const review = await Review.create({ product: productId, user: user._id, rating, comment });
      await recalculateProductRating(productId);
      return review.populate(['user', 'product']);
    },
  },
  User: {
    id: (parent) => parent.id || parent._id,
  },
  Category: {
    id: (parent) => parent.id || parent._id,
  },
  Product: {
    id: (parent) => parent.id || parent._id,
    category: async (parent) => {
      if (parent.category && parent.category.name) {
        return parent.category;
      }
      return Category.findById(parent.category);
    },
  },
  Cart: {
    id: (parent) => parent.id || parent._id,
    user: async (parent) => {
      if (parent.user && parent.user.name) {
        return parent.user;
      }
      return User.findById(parent.user);
    },
  },
  CartItem: {
    product: async (parent) => {
      if (parent.product && parent.product.name) {
        return parent.product;
      }
      return Product.findById(parent.product).populate('category');
    },
  },
  Order: {
    id: (parent) => parent.id || parent._id,
    user: async (parent) => {
      if (parent.user && parent.user.name) {
        return parent.user;
      }
      return User.findById(parent.user);
    },
  },
  OrderItem: {
    product: async (parent) => {
      if (parent.product && parent.product.name) {
        return parent.product;
      }
      return Product.findById(parent.product).populate('category');
    },
  },
  Review: {
    id: (parent) => parent.id || parent._id,
    product: async (parent) => {
      if (parent.product && parent.product.name) {
        return parent.product;
      }
      return Product.findById(parent.product).populate('category');
    },
    user: async (parent) => {
      if (parent.user && parent.user.name) {
        return parent.user;
      }
      return User.findById(parent.user);
    },
  },
};

const buildContext = async ({ req }) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { user: null };
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('-password');
    return { user };
  } catch (error) {
    return { user: null };
  }
};

const mountGraphQL = async (app) => {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
  });

  await server.start();

  app.use('/graphql', express.json(), expressMiddleware(server, { context: buildContext }));
};

module.exports = { mountGraphQL };
