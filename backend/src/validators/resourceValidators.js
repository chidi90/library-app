const { body } = require('express-validator');

// Validation rules check the input BEFORE it reaches the controller.
// Think of it as a librarian at the front desk who checks the donation form:
// "Is the title filled in? Is the number of copies a real whole number?"
// If a line looks wrong, the request is stopped with a clean 400 error.
// The shared "validate" helper lives in authValidators.js and is reused
// in resourceRoutes.js after these rules.

// Rules for POST /api/resources (create a resource, Admin only)
// These fields are required:
//   title, author, category, description, totalCopies
// These fields are optional:
//   isbn, coverImageUrl, isPublished
const createResourceRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required'),
  body('author')
    .trim()
    .notEmpty()
    .withMessage('Author is required'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Description is required'),

  // Optional text fields. optional({ values: 'falsy' }) means: if the field
  // is missing, null, or an empty string, skip the checks and move on.
  body('isbn')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('ISBN must be text')
    .trim(),
  body('coverImageUrl')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Cover image URL must be text')
    .trim(),

  // totalCopies must be a whole number of at least 1.
  // isInt checks the whole number. toInt converts text like "5" into the
  // number 5, so the controller receives a real number.
  body('totalCopies')
    .notEmpty()
    .withMessage('Total copies is required')
    .isInt({ min: 1 })
    .withMessage('Total copies must be a whole number of at least 1')
    .toInt(),

  // isPublished is optional. If sent, it must be true or false.
  // toBoolean converts text like "true"/"false" into real true/false values.
  body('isPublished')
    .optional()
    .isBoolean()
    .withMessage('isPublished must be true or false')
    .toBoolean(),
];

// Rules for PUT /api/resources/:id (update a resource, Admin only)
// Same fields as create, but ALL are optional: an admin may send only the
// field they want to change. If a field is sent, we still check its type
// and range, so bad input is still blocked with a clean 400 error.
const updateResourceRules = [
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty'),
  body('author')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Author cannot be empty'),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty'),
  body('description')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Description cannot be empty'),
  body('isbn')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('ISBN must be text')
    .trim(),
  body('coverImageUrl')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Cover image URL must be text')
    .trim(),
  body('totalCopies')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Total copies must be a whole number of at least 1')
    .toInt(),
  body('isPublished')
    .optional()
    .isBoolean()
    .withMessage('isPublished must be true or false')
    .toBoolean(),
];

module.exports = { createResourceRules, updateResourceRules };
