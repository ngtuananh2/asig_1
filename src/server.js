require('dotenv').config();

const createApp = require('./app');
const connectDB = require('./config/db');

const startServer = async () => {
  await connectDB();
  const app = await createApp();
  const port = process.env.PORT || 5000;

  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
};

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
