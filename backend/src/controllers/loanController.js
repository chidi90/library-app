const mongoose = require('mongoose');
const Loan = require('../models/Loan');
const Resource = require('../models/Resource');
const {
  MAX_ACTIVE_LOANS,
  LOAN_PERIOD_DAYS,
  LOAN_STATUSES,
} = require('../config/constants');

// Active loan statuses: these are the loans that still "hold" a place in the
// member's borrowing allowance and still count against the book.
// Returned, Rejected and Cancelled loans are finished, so they do not count.
// WHY a separate list: a member may borrow the same book again later, after
// the old loan is Returned. Only ACTIVE loans block a new request.
const ACTIVE_LOAN_STATUSES = ['Pending', 'Approved', 'Borrowed'];

// The allowed transitions table: "from this status, which next status is legal?"
// Think of it as the rules board behind the librarian's desk.
// Every status not listed as a KEY here (Returned, Rejected, Cancelled) is a
// final status: the borrowing slip is closed and cannot be reopened.
// Role notes:
//   - Pending -> Approved / Rejected : admin only
//   - Pending -> Cancelled           : member (own loan) or admin
//   - Approved -> Borrowed / Cancelled : admin only
//   - Borrowed -> Returned           : admin only
// In this file updateLoanStatus is an admin-only route. A member cancels a
// Pending loan through cancelMyLoan (PATCH /api/loans/:id/cancel).
const ALLOWED_TRANSITIONS = {
  Pending: ['Approved', 'Rejected', 'Cancelled'],
  Approved: ['Borrowed', 'Cancelled'],
  Borrowed: ['Returned'],
  Returned: [],
  Rejected: [],
  Cancelled: [],
};

// makeError: a small helper that builds an error with a status code.
// WHY: the central errorHandler reads error.statusCode. This saves us from
// creating the same Error object by hand in every check below.
const makeError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// requestLoan: a member asks to borrow one copy of a book.
// Route: POST /api/loans (protect)
// WHY: the member is not taking the book home yet. They are filling in a
// borrowing slip. The slip starts as "Pending" and waits for the librarian.
// Rule checks, in order:
//   1. The book must exist, be published, and have a copy on the shelf.
//   2. The member must have fewer than MAX_ACTIVE_LOANS (3) active loans.
//   3. The member must not already have an active loan for this same book.
// We do NOT decrease availableCopies here: no book leaves the shelf until
// an admin approves the loan.
const requestLoan = async (req, res, next) => {
  try {
    const { resourceId } = req.body;

    // Rule 1: find the book. It must exist, be published, and have copies.
    const resource = await Resource.findById(resourceId);

    if (!resource) {
      return next(makeError('Resource not found', 404));
    }

    if (!resource.isPublished) {
      return next(makeError('This resource is not published and cannot be requested', 400));
    }

    if (resource.availableCopies <= 0) {
      return next(makeError('No copies available for this resource', 400));
    }

    // Rule 2: count the member's active loans (Pending, Approved, Borrowed).
    const activeLoanCount = await Loan.countDocuments({
      user: req.user._id,
      status: { $in: ACTIVE_LOAN_STATUSES },
    });

    if (activeLoanCount >= MAX_ACTIVE_LOANS) {
      return next(
        makeError(
          `You already have ${MAX_ACTIVE_LOANS} active loans. You cannot request more until one is finished.`,
          400
        )
      );
    }

    // Rule 3: block a second active request for the same book.
    // A finished loan (Returned, Rejected, Cancelled) does not count, so
    // the member can borrow the same book again another time.
    const duplicateLoan = await Loan.findOne({
      user: req.user._id,
      resource: resource._id,
      status: { $in: ACTIVE_LOAN_STATUSES },
    });

    if (duplicateLoan) {
      return next(
        makeError('You already have an active loan request for this resource', 400)
      );
    }

    // All checks passed. Create the slip. Status defaults to "Pending".
    // availableCopies stays the same on purpose.
    const loan = await Loan.create({
      user: req.user._id,
      resource: resource._id,
      status: 'Pending',
    });

    res.status(201).json({
      success: true,
      message: 'Loan request submitted successfully',
      data: { loan },
    });
  } catch (error) {
    next(error);
  }
};

// getMyLoans: the logged-in member's own borrowing history.
// Route: GET /api/loans/my-loans (protect)
// WHY: a member should only see their own slips, never another member's.
// We use req.user._id from the token, not an ID sent by the user, so nobody
// can peek at someone else's loans by changing the URL.
// .populate('resource', ...) swaps the stored resource ID for useful book
// details, so the page can show the title without a second request.
const getMyLoans = async (req, res, next) => {
  try {
    const loans = await Loan.find({ user: req.user._id })
      .populate('resource', 'title author category coverImageUrl')
      .sort({ createdAt: -1 }); // Newest requests first.

    res.status(200).json({
      success: true,
      count: loans.length,
      data: loans,
    });
  } catch (error) {
    next(error);
  }
};

// cancelMyLoan: a member cancels one of their own Pending requests.
// Route: PATCH /api/loans/:id/cancel (protect)
// WHY: a member may change their mind before the librarian decides.
// Step 1: The loan must exist.
// Step 2: The loan must belong to the logged-in member (else 403).
// Step 3: The status must be "Pending". Once a loan is Approved, a copy is
//         already set aside, so only an admin can cancel it.
const cancelMyLoan = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(makeError('Loan not found', 404));
    }

    const loan = await Loan.findById(req.params.id);

    if (!loan) {
      return next(makeError('Loan not found', 404));
    }

    // Step 2: ownership check. Both sides are IDs, so compare them as text.
    if (loan.user.toString() !== req.user._id.toString()) {
      return next(makeError('You do not have permission to cancel this loan', 403));
    }

    // Step 3: members can only cancel Pending loans.
    if (loan.status !== 'Pending') {
      return next(
        makeError(
          `Only Pending loans can be cancelled. This loan is "${loan.status}".`,
          400
        )
      );
    }

    // Change the status. No copy count changes, because no copy was ever
    // taken off the shelf for a Pending loan.
    loan.status = 'Cancelled';
    await loan.save();

    res.status(200).json({
      success: true,
      message: 'Loan cancelled successfully',
      data: { loan },
    });
  } catch (error) {
    next(error);
  }
};

// getAllLoans: the admin list of every loan in the library.
// Route: GET /api/loans (protect + authorize('admin'))
// WHY: admins need the full picture to approve, lend, and receive books.
// Optional filter: ?status=Pending shows only loans with that status.
// .populate('user', ...) shows who asked, and .populate('resource', ...)
// shows which book and how many copies are on the shelf.
const getAllLoans = async (req, res, next) => {
  try {
    const { status } = req.query;

    // Start with an empty filter: "all loans".
    const filter = {};

    // If a status was sent, it must be a real status word.
    if (typeof status === 'string' && status.trim() !== '') {
      const wanted = status.trim();
      if (!LOAN_STATUSES.includes(wanted)) {
        return next(
          makeError(`Status must be one of: ${LOAN_STATUSES.join(', ')}`, 400)
        );
      }
      filter.status = wanted;
    }

    const loans = await Loan.find(filter)
      .populate('user', 'name email')
      .populate('resource', 'title author availableCopies totalCopies')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: loans.length,
      data: loans,
    });
  } catch (error) {
    next(error);
  }
};

// getLoanById: show one borrowing slip by its ID.
// Route: GET /api/loans/:id (protect)
// WHY: a member may open their own loan, and an admin may open any loan.
// Step 1: The loan must exist (else 404).
// Step 2: The logged-in user must be the owner OR an admin (else 403).
// The isOverdue field comes from the Loan model virtual, so it is included.
const getLoanById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(makeError('Loan not found', 404));
    }

    const loan = await Loan.findById(req.params.id)
      .populate('user', 'name email')
      .populate('resource', 'title author category coverImageUrl availableCopies totalCopies');

    if (!loan) {
      return next(makeError('Loan not found', 404));
    }

    // After populate, loan.user is an object, so take its _id.
    // (The || loan.user keeps the code safe if populate finds nothing.)
    const ownerId = (loan.user && loan.user._id ? loan.user._id : loan.user).toString();
    const isOwner = ownerId === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return next(makeError('You do not have permission to view this loan', 403));
    }

    res.status(200).json({
      success: true,
      data: { loan },
    });
  } catch (error) {
    next(error);
  }
};

// updateLoanStatus: an admin moves a loan to its next step.
// Route: PATCH /api/loans/:id/status (protect + authorize('admin'))
// Think of this as the librarian stamping the borrowing slip.
// Steps:
//   1. Find the loan and the book it points to.
//   2. Check the move is on the allowed transitions table (else 400).
//   3. Do the copy-count work for that move:
//      - Pending  -> Approved  : take 1 copy off the shelf (stop at 0).
//      - Approved -> Borrowed  : start the 14-day stopwatch.
//      - Borrowed -> Returned  : put 1 copy back on the shelf.
//      - Approved -> Cancelled : put 1 copy back on the shelf.
//      - Pending  -> Rejected / Cancelled : no copy change (none was taken).
const updateLoanStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(makeError('Loan not found', 404));
    }

    const loan = await Loan.findById(req.params.id);

    if (!loan) {
      return next(makeError('Loan not found', 404));
    }

    // The book linked to this loan. We need it to change availableCopies.
    const resource = await Resource.findById(loan.resource);

    if (!resource) {
      return next(makeError('Resource not found', 404));
    }

    const nextStatus = req.body.status;

    // Step 2: check the move against the transitions table.
    if (nextStatus === loan.status) {
      return next(makeError(`This loan is already "${loan.status}".`, 400));
    }

    const allowedNextStatuses = ALLOWED_TRANSITIONS[loan.status] || [];

    if (!allowedNextStatuses.includes(nextStatus)) {
      // Give a clear reason that can be shown to the admin.
      const allowedText =
        allowedNextStatuses.length > 0
          ? `Allowed next status: ${allowedNextStatuses.join(', ')}.`
          : 'This loan is finished and cannot be changed.';
      return next(
        makeError(
          `Invalid status change: cannot change a loan from "${loan.status}" to "${nextStatus}". ${allowedText}`,
          400
        )
      );
    }

    // Step 3: do the work for this specific move.
    if (loan.status === 'Pending' && nextStatus === 'Approved') {
      // No copy on the shelf means we cannot approve the request.
      if (resource.availableCopies <= 0) {
        return next(makeError('No copies available to approve this loan', 400));
      }
      // Take 1 copy off the shelf and save the book.
      resource.availableCopies -= 1;
      await resource.save();
      loan.status = 'Approved';
    } else if (loan.status === 'Approved' && nextStatus === 'Borrowed') {
      // The member is picking up the book now. Start the 14-day stopwatch.
      const now = new Date();
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + LOAN_PERIOD_DAYS);

      loan.borrowedAt = now;
      loan.dueDate = dueDate;
      loan.status = 'Borrowed';
    } else if (loan.status === 'Borrowed' && nextStatus === 'Returned') {
      // The member gave the book back. Put 1 copy back on the shelf.
      loan.returnedAt = new Date();
      // Never let availableCopies go above totalCopies.
      resource.availableCopies = Math.min(
        resource.availableCopies + 1,
        resource.totalCopies
      );
      await resource.save();
      loan.status = 'Returned';
    } else if (loan.status === 'Approved' && nextStatus === 'Cancelled') {
      // The copy was set aside at approval, so put it back on the shelf.
      resource.availableCopies = Math.min(
        resource.availableCopies + 1,
        resource.totalCopies
      );
      await resource.save();
      loan.status = 'Cancelled';
    } else {
      // Pending -> Rejected or Pending -> Cancelled.
      // No copy was ever taken off the shelf, so nothing to change there.
      loan.status = nextStatus;
    }

    // Save the borrowing slip with its new status and dates.
    await loan.save();

    // Reload the loan with book and member details for a helpful response.
    const updatedLoan = await Loan.findById(loan._id)
      .populate('user', 'name email')
      .populate('resource', 'title author availableCopies totalCopies');

    res.status(200).json({
      success: true,
      message: `Loan status changed to "${nextStatus}"`,
      data: { loan: updatedLoan },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  requestLoan,
  getMyLoans,
  cancelMyLoan,
  getAllLoans,
  getLoanById,
  updateLoanStatus,
};
