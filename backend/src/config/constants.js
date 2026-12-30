// Business rules from The City Library handbook.
// Keep them here so every part of the app uses the same numbers and words.

const MAX_ACTIVE_LOANS = 3; // A member can have at most 3 active loans.
const LOAN_PERIOD_DAYS = 14; // A borrowed book is due 14 days after approval.
const SLOT_CAPACITY = 10; // A visit time slot holds at most 10 members.
const MAX_BOOKING_DAYS_AHEAD = 30; // A visit can be booked at most 30 days ahead.

// The fixed visit time slots. Each value is a text label used in bookings.
const TIME_SLOTS = ['09:00-11:00', '11:00-13:00', '14:00-16:00', '16:00-18:00'];

// Allowed enum values. Models and validators will reuse these lists.
const ROLES = ['member', 'admin'];
const LOAN_STATUSES = ['Pending', 'Approved', 'Borrowed', 'Returned', 'Rejected', 'Cancelled'];
const VISIT_STATUSES = ['Booked', 'Completed', 'Cancelled'];

module.exports = {
  MAX_ACTIVE_LOANS,
  LOAN_PERIOD_DAYS,
  SLOT_CAPACITY,
  MAX_BOOKING_DAYS_AHEAD,
  TIME_SLOTS,
  ROLES,
  LOAN_STATUSES,
  VISIT_STATUSES,
};
