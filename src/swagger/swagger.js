const swaggerJsdoc = require('swagger-jsdoc');
const swaggerOptions = require('../config/swagger');

const swaggerSpec = swaggerJsdoc(swaggerOptions);

module.exports = swaggerSpec;
