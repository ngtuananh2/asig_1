const AppError = require('../utils/AppError');

const validate =
  (schema, property = 'body') =>
  (req, res, next) => {
    const result = schema.safeParse(req[property]);

    if (!result.success) {
      const message = result.error.errors.map((item) => item.message).join(', ');
      return next(new AppError(message, 400));
    }

    req[property] = result.data;
    return next();
  };

module.exports = validate;
