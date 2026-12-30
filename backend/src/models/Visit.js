const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_STATUSES } = require('../config/constants');

// Visit model: the blueprint for ONE visit booking.
// Think of it as the entry in the library's visitor book:
// "Ama will come on 2026-01-05 at 09:00-11:00 to look at these books."
// Every visit we save later must follow these rules.
const visitSchema = new mongoose.Schema(
  {
    // The member who booked the visit. A link to the User collection.
    // "ref: 'User'" lets .populate('user') swap this ID for the member card.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required'],
    },

    // The visit day in the text form "YYYY-MM-DD", for example "2026-01-05".
    // WHY a plain string: a full Date in the database is stored in UTC time.
    // "2026-01-05" saved as a Date can turn into "2026-01-04" for a user in
    // another time zone. Keeping the day as text means the day never shifts.
    date: {
      type: String,
      required: [true, 'Date is required'],
      trim: true,
    },

    // The fixed time window inside that day, for example "09:00-11:00".
    // The allowed words come from TIME_SLOTS in constants.js.
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: {
        values: TIME_SLOTS,
        message: `Time slot must be one of: ${TIME_SLOTS.join(', ')}`,
      },
    },

    // Optional list of books the member wants to look at during the visit.
    // Each item is a link to the Resource collection. It can be empty.
    // Wait: booking a visit does NOT take a copy off the shelf. The list is
    // only a plan ("I want to see these books"), so availableCopies stays put.
    resources: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resource',
      },
    ],

    // Optional short message from the member, for example "I need help with
    // research". trim removes spaces at the start and end.
    note: {
      type: String,
      trim: true,
      default: null,
    },

    // Where the booking is in its life: Booked, Completed, or Cancelled.
    // A new booking always starts as "Booked".
    status: {
      type: String,
      enum: {
        values: VISIT_STATUSES,
        message: `Status must be one of: ${VISIT_STATUSES.join(', ')}`,
      },
      default: 'Booked',
    },
  },
  {
    // timestamps adds createdAt and updatedAt automatically.
    timestamps: true,
  }
);

// --- Indexes: the "fast lookup" tables MongoDB keeps ready in the background ---
// Think of an index like the alphabetical index at the back of a book:
// without it, MongoDB reads every page (every visit) to find a match.
// With it, MongoDB jumps straight to the right entries.
// We NEVER add unused indexes: each extra index makes writes a little slower.

// Index 1: slot lookups.
// Used by: getAvailability, Rule 3 (is this slot full?), todayVisits in stats.
// Query shape: find visits with THIS date, THIS time slot, and THIS status.
visitSchema.index({ date: 1, timeSlot: 1, status: 1 });

// Index 2: double-booking checks (Rule 5) and a member's own visit lists.
// Query shape: does THIS user already have a visit for THIS date and slot?
visitSchema.index({ user: 1, date: 1, timeSlot: 1, status: 1 });

// Index 3: resource-conflict checks (Rule 4).
// Query shape: which Booked visits for THIS date and slot include THESE books?
// MongoDB can match the date, slot and status by index, then scan the small
// list of matching visits for the book IDs.
visitSchema.index({ date: 1, timeSlot: 1, status: 1, resources: 1 });

module.exports = mongoose.model('Visit', visitSchema);
