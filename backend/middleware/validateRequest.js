/**
 * Generic request body validator middleware factory.
 * Usage: validateRequest(['field1', 'field2'])
 * Returns a middleware that checks that all specified fields exist on req.body.
 */
const validateRequest = (requiredFields) => {
  return (req, res, next) => {
    const missing = requiredFields.filter(field => !req.body[field]);
    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }
    next();
  };
};

module.exports = validateRequest;
