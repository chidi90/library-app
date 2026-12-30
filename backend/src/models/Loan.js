const mongoose = require('mongoose');
const { LOAN_STATUSES } = require('../config/constants');

// Loan model: the blueprint for ONE borrowing slip.
// Think of it as the paper slip a librarian keeps when a member borrows a book.
// The slip records WHO wants the book, WHICH book, and WHERE the loan is in
// its life (Pending, Approved, Borrowed, Returned, Rejected, Cancelled).
// Every loan we save later must follow these rules.
const loanSchema = new mongoose.Schema(
  {
    // The member who made the loan request. It is a link to the User collection.
    // "ref: 'User'" means MongoDB keeps the user's _id, and .populate('user')
    // can later swap that _id for the real user card (name, email, ...).
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },

    // The book the member wants. It is a link to the Resource collection.
    // Same idea: we store the resource _id, and .populate('resource') can
    // later swap it for the real book details (title, author, ...).
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: [true, 'Resource is required'],
    },

    // Where the borrowing slip is in its life right now.
    // The allowed words come from constants.js, so we never invent a new
    // status by mistake. A new loan request always starts as "Pending".
    status: {
      type: String,
      enum: {
        values: LOAN_STATUSES,
        message: `Status must be one of: ${LOAN_STATUSES.join(', ')}`,
      },
      default: 'Pending',
    },

    // The date the member picked up the book (when an admin marks it
    // "Borrowed"). Empty until then.
    borrowedAt: {
      type: Date,
      default: null,
    },

    // The date the book must be returned ("the 14-day stopwatch" end).
    // Set when the loan is marked "Borrowed". Empty until then.
    dueDate: {
      type: Date,
      default: null,
    },

    // The date the member gave the book back (when an admin marks it
    // "Returned"). Empty until then.
    returnedAt: {
      type: Date,
      default: null,
    },
  },
  {
    // timestamps adds createdAt and updatedAt automatically.
    // createdAt tells us when the request was made.
    timestamps: true,

    // virtuals: true means extra "made-up" fields (like isOverdue below)
    // are included when a loan is turned into JSON for the API response.
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field: isOverdue.
// Think of it as a question we ask the borrowing slip:
// "Is this book late right now?" We do not store the answer in the database,
// because the answer changes every day. It is true ONLY when BOTH are true:
//   1. The book is out of the library right now (status === "Borrowed").
//   2. The due date is in the past (dueDate is earlier than now).
// A Pending or Approved loan is never overdue (the member has no book yet).
// "this" is the loan document, the same way it works in schema methods.
loanSchema.virtual('isOverdue').get(function () {
  return this.status === 'Borrowed' && !!this.dueDate && this.dueDate < new Date();
});

module.exports = mongoose.model('Loan', loanSchema);
