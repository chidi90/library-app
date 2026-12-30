const { body } = require('express-validator');
const { LOAN_STATUSES } = require('../config/constants');

// Validation rules check the input BEFORE it reaches the controller.
// Think of it as the front-desk librarian checking the borrowing slip:
// "Is the book ID written down? Is it a real database ID?
//  Is the status one of the words we use?"
// If a line looks wrong, the request is stopped with a clean 400 error.
// The shared "validate" helper lives in authValidators.js and is reused
// in loanRoutes.js after these rules.

// Rules for POST /api/loans (a member asks to borrow a book)
// The body must have a resourceId, and it must be a valid MongoDB ID.
// isMongoId checks the 24-character hex ID shape that MongoDB uses.
const requestLoanValidator = [
  body('resourceId')
    .notEmpty()
    .withMessage('Resource ID is required')
    .isMongoId()
    .withMessage('Resource ID is not a valid ID'),
];

// Rules for PATCH /api/loans/:id/status (an admin changes the loan status)
// The body must have a status, and it must be one of the words in
// LOAN_STATUSES from constants.js: Pending, Approved, Borrowed, Returned,
// Rejected, or Cancelled. Any other word is refused with a clear message.
const updateLoanStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isString()
    .withMessage('Status must be text')
    .isIn(LOAN_STATUSES)
    .withMessage(`Status must be one of: ${LOAN_STATUSES.join(', ')}`),
];

module.exports = { requestLoanValidator, updateLoanStatusValidator };
