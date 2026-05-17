require('dotenv').config();

const connectDB = require('./src/config/db');
const User = require('./src/models/User');
const Category = require('./src/models/Category');
const Product = require('./src/models/Product');
const slugify = require('./src/utils/slugify');

const seed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
  ]);

  const admin = await User.create({
    name: process.env.ADMIN_NAME || 'ShopOnline Admin',
    email: process.env.ADMIN_EMAIL || 'admin@shoponline.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    role: 'admin',
  });

  const categories = await Category.insertMany([
    { name: 'Electronics', slug: slugify('Electronics'), description: 'Devices and gadgets' },
    { name: 'Fashion', slug: slugify('Fashion'), description: 'Clothing and accessories' },
    { name: 'Home & Kitchen', slug: slugify('Home & Kitchen'), description: 'Home essentials' },
  ]);

  const products = [
    {
      name: 'Wireless Headphones',
      slug: slugify('Wireless Headphones'),
      description: 'Noise-cancelling wireless headphones with long battery life.',
      price: 79.99,
      stock: 50,
      category: categories[0]._id,
      images: ['https://picsum.photos/seed/headphones/800/600'],
    },
    {
      name: 'Running Shoes',
      slug: slugify('Running Shoes'),
      description: 'Lightweight running shoes designed for daily training.',
      price: 59.99,
      stock: 80,
      category: categories[1]._id,
      images: ['https://picsum.photos/seed/shoes/800/600'],
    },
    {
      name: 'Coffee Maker',
      slug: slugify('Coffee Maker'),
      description: 'Automatic coffee maker for fresh coffee at home.',
      price: 89.99,
      stock: 35,
      category: categories[2]._id,
      images: ['https://picsum.photos/seed/coffee/800/600'],
    },
  ];

  await Product.insertMany(products);

  console.log('Seed completed successfully');
  console.log(`Admin account: ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@123456'}`);
  process.exit(0);
};

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
