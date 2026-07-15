const { body, param, query, validationResult } = require('express-validator');

// Runs after any validator chain; short-circuits with 400 on failure.
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/\d/)
    .withMessage('Password must contain at least one number')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter'),
  validate,
];

const loginRules = [
  body('email').trim().isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

const createItemRules = [
  body('name').trim().notEmpty().withMessage('Item name is required').isLength({ max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  body('quantity').isInt({ min: 0 }).withMessage('Quantity must be a non-negative whole number'),
  body('lowStockThreshold').optional().isInt({ min: 0 }),
  body('thumbnailUrl').optional().isURL().withMessage('Thumbnail must be a valid URL'),
  validate,
];

const updateItemRules = [
  param('id').isMongoId().withMessage('Invalid item id'),
  body('name').optional().trim().notEmpty().isLength({ max: 200 }),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('category').optional().trim().isLength({ max: 100 }),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  body('quantity').optional().isInt({ min: 0 }).withMessage('Quantity must be a non-negative whole number'),
  body('lowStockThreshold').optional().isInt({ min: 0 }),
  body('thumbnailUrl').optional().isURL().withMessage('Thumbnail must be a valid URL'),
  validate,
];

const mongoIdParamRules = [param('id').isMongoId().withMessage('Invalid id'), validate];

const reviewUserRules = [
  param('id').isMongoId().withMessage('Invalid user id'),
  body('action').isIn(['approve', 'reject']).withMessage("Action must be 'approve' or 'reject'"),
  body('role').optional().isIn(['admin', 'employee']).withMessage("Role must be 'admin' or 'employee'"),
  validate,
];

const scanTokenRules = [
  param('token').isHexadecimal().isLength({ min: 32, max: 32 }).withMessage('Invalid QR token'),
  validate,
];

const listItemsQueryRules = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().trim().isLength({ max: 200 }),
  query('lowStockOnly').optional().isBoolean(),
  validate,
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  createItemRules,
  updateItemRules,
  mongoIdParamRules,
  listItemsQueryRules,
  reviewUserRules,
  scanTokenRules,
};
