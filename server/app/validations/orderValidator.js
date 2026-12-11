const { body, validationResult } = require('express-validator');

const validateOrder = [
  body('cart').isArray({ min: 1 }).withMessage('Cart cannot be empty.').bail()
    .custom(items => items.every(item =>
      item && typeof item._id === 'string' && /^[a-f\d]{24}$/i.test(item._id) &&
      Number.isSafeInteger(item.quantity) && item.quantity > 0 &&
      (item.size === undefined || ['14', '15', '16', '17'].includes(item.size))
    )).withMessage('Every item needs a valid product, quantity, and size when selected.'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
    next();
  }
];

module.exports = { validateOrder };
