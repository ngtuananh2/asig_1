const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ShopOnline Backend API',
      version: '1.0.0',
      description: 'REST API documentation for the ShopOnline e-commerce backend.',
    },
    servers: [
      {
        url: 'http://localhost:5000',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerOptions;
