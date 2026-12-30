const express = require('express');
const {
  requestLoan,
  getMyLoans,
  cancelMyLoan,
  getAllLoans,
  getLoanById,
  updateLoanStatus,
} = require('../controllers/loanController');
const { protect, authorize } = require('../middleware/auth');
const {
  requestLoanValidator,
  updateLoanStatusValidator,
} = require('../validators/loanValidators');
const { validate } = require('../validators/authValidators');

// Router: the "traffic cop" for /api/loans.
// Each line says: when a request arrives with THIS method and THIS path,
// run these middlewares, then the controller.
const router = express.Router();

// --- Member routes (any logged-in user) ---

// POST /api/loans -> request a loan.
// protect checks the token. requestLoanValidator checks the body.
// validate returns 400 if a rule failed, and only then does requestLoan run.
router.post('/', protect, requestLoanValidator, validate, requestLoan);

// IMPORTANT: this route MUST come before '/:id' below.
// Express reads routes from top to bottom and stops at the first match.
// If '/:id' were first, a request to /api/loans/my-loans would match it,
// and Express would treat the word "my-loans" as the loan ID. Then it would
// fail with 404 "Loan not found" and never reach this route.
router.get('/my-loans', protect, getMyLoans);

// PATCH /api/loans/:id/cancel -> a member cancels their own Pending loan.
router.patch('/:id/cancel', protect, cancelMyLoan);

// --- Admin routes ---

// GET /api/loans -> all loans, with optional ?status=... filter.
router.get('/', protect, authorize('admin'), getAllLoans);

// --- Routes with an ID or a status change ---

// GET /api/loans/:id -> one loan (owner or admin).
router.get('/:id', protect, getLoanById);

// PATCH /api/loans/:id/status -> admin changes the loan status.
// The body is checked first, then updateLoanStatus checks the transitions table.
router.patch(
  '/:id/status',
  protect,
  authorize('admin'),
  updateLoanStatusValidator,
  validate,
  updateLoanStatus
);

module.exports = router;
