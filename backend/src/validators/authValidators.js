const { body, validationResult } = require('express-validator');

// Validation rules check the input BEFORE it reaches the controller.
// Think of it as a form checker: it reads the user's form and marks mistakes
// like "email looks wrong" or "password is too short".

// Rules for POST /api/auth/signup
const signupRules = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('phone')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Phone must be text')
    .trim(),
];

// Rules for POST /api/auth/login
const loginRules = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address'),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

// Rules for PUT /api/users/profile
// Both fields are optional. If the user sends them, we check they are clean text.
const profileRules = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ min: 7, max: 20 })
    .withMessage('Phone must be between 7 and 20 characters'),
];

// validate: a helper middleware placed AFTER the rules in the route.
// It collects all rule results. If any rule failed, it stops the request with
// a clean 400 error in our standard shape: { success: false, message: "..." }.
// If all rules passed, it calls next() so the controller can run.
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg, // First clear message for the user.
      errors: errors.array().map((item) => ({
        field: item.path,
        message: item.msg,
      })),
    });
  }

  next();
};

module.exports = { signupRules, loginRules, profileRules, validate };
