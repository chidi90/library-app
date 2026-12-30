const mongoose = require('mongoose');
const Visit = require('../models/Visit');
const Resource = require('../models/Resource');
const {
  TIME_SLOTS,
  SLOT_CAPACITY,
  MAX_BOOKING_DAYS_AHEAD,
} = require('../config/constants');

// One day in milliseconds. Used to count days between two dates.
const DAY_IN_MS = 24 * 60 * 60 * 1000;

// makeError: a small helper that builds an error with a status code.
// WHY: the central errorHandler reads error.statusCode. This saves us from
// creating the same Error object by hand in every check below.
const makeError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// toDateOnlyString: turn a Date into the text "YYYY-MM-DD" in the server's
// local time zone. Example: 5 January 2026 becomes "2026-01-05".
// WHY local time: "today" for the library means today where the library is.
// padStart(2, '0') adds a leading zero, so month 1 becomes "01".
const toDateOnlyString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// parseDateOnly: turn the text "YYYY-MM-DD" into a Date at midnight UTC.
// Returns null if the text is not a real calendar day.
// WHY UTC here: we only compare whole days. Fixing both sides at UTC midnight
// means a daylight-saving clock change can never shift a day by one.
// Example: "2026-02-31" looks right but is not a real day. We build the date,
// then check that the day did not roll over into March, and reject it.
const parseDateOnly = (value) => {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  const isRealDay =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return isRealDay ? date : null;
};

// countDaysFromToday: how many days is this visit day from today?
// 0 = today, 1 = tomorrow, -1 = yesterday.
// Both days are turned into UTC midnight first, so the result is a whole
// number of days with no hours or minutes in the way.
const countDaysFromToday = (dateString, todayString) => {
  const target = parseDateOnly(dateString);
  const today = parseDateOnly(todayString);
  return Math.round((target.getTime() - today.getTime()) / DAY_IN_MS);
};

// getAvailability: show how many seats are left in every time slot of a day.
// Route: GET /api/visits/availability?date=YYYY-MM-DD (protect)
// WHY one aggregation: instead of asking the database 4 times (once per
// slot), we send ONE request that groups Booked visits by time slot.
// The index { date, timeSlot, status } covers this query, so MongoDB reads
// only the matching entries.
// Slots with zero bookings do not appear in the result, so we map over
// TIME_SLOTS and fill those in with 0.
const getAvailability = async (req, res, next) => {
  try {
    const { date } = req.query;

    if (!parseDateOnly(date)) {
      return next(makeError('Date must be a real date in YYYY-MM-DD format', 400));
    }

    const grouped = await Visit.aggregate([
      // Step 1: keep only Booked visits for this day.
      // Cancelled and Completed visits do not hold a seat, so they are out.
      { $match: { date, status: 'Booked' } },
      // Step 2: group the remaining visits by time slot and count each group.
      { $group: { _id: '$timeSlot', bookedCount: { $sum: 1 } } },
    ]);

    // Put the counts in a Map for instant lookup by slot name:
    // "09:00-11:00" -> 3. A Map lookup is faster than searching an array.
    const countBySlot = new Map(
      grouped.map((item) => [item._id, item.bookedCount])
    );

    // Build one row for EVERY slot in TIME_SLOTS, even the empty ones.
    const slots = TIME_SLOTS.map((timeSlot) => {
      const bookedCount = countBySlot.get(timeSlot) || 0;
      return {
        timeSlot,
        bookedCount,
        capacity: SLOT_CAPACITY,
        // Math.max keeps the number at 0 or more, never negative.
        spacesLeft: Math.max(SLOT_CAPACITY - bookedCount, 0),
      };
    });

    res.status(200).json({
      success: true,
      data: { date, slots },
    });
  } catch (error) {
    next(error);
  }
};

// bookVisit: a member books a visit to the library.
// Route: POST /api/visits (protect)
// The 5 handbook rules, checked in order:
//   1. The date must be today or later, and at most 30 days ahead.
//   2. The time slot must be one of TIME_SLOTS (also checked by the validator).
//   3. The slot must have fewer than SLOT_CAPACITY (10) Booked visits.
//   4. Each chosen book must exist, be published, and have a free copy for
//      this slot (fewer Booked visits in this slot use it than availableCopies).
//   5. The member must not already have a Booked visit for this date and slot.
// We do NOT change availableCopies: looking at a book in the library is not
// borrowing it, so the shelf count stays the same.
const bookVisit = async (req, res, next) => {
  try {
    const { date, timeSlot } = req.body;
    const note = typeof req.body.note === 'string' && req.body.note !== ''
      ? req.body.note
      : null;

    // Remove duplicate book IDs, so sending the same book twice counts once.
    // Set keeps only one copy of each value. Array.from turns it back into a list.
    const resourceIds = Array.from(
      new Set((req.body.resources || []).map((id) => id.toString()))
    );

    // --- Rule 1: date range ---
    if (!parseDateOnly(date)) {
      return next(makeError('Date must be a real date in YYYY-MM-DD format', 400));
    }

    const daysAhead = countDaysFromToday(date, toDateOnlyString(new Date()));

    if (daysAhead < 0) {
      return next(makeError('Visit date cannot be in the past', 400));
    }

    if (daysAhead > MAX_BOOKING_DAYS_AHEAD) {
      return next(
        makeError(
          `Visits can only be booked up to ${MAX_BOOKING_DAYS_AHEAD} days ahead`,
          400
        )
      );
    }

    // --- Rule 2: time slot ---
    // The validator already blocks a bad slot. We check again here so the
    // controller is safe even if a future route forgets the validator.
    if (!TIME_SLOTS.includes(timeSlot)) {
      return next(
        makeError(`Time slot must be one of: ${TIME_SLOTS.join(', ')}`, 400)
      );
    }

    // --- Rules 3, 4 and 5: database checks ---
    // These checks do not depend on each other, so we run them AT THE SAME
    // TIME with Promise.all. MongoDB handles them in parallel instead of one
    // after another, which makes the request faster as the data grows.
    const slotFilter = { date, timeSlot, status: 'Booked' };
    const hasResources = resourceIds.length > 0;

    // Each item in this array is a query that starts right away.
    const [slotBookedCount, existingVisit, resources, resourceUsage] =
      await Promise.all([
        // Rule 3 query: how many Booked visits fill this slot?
        // Uses index { date, timeSlot, status }.
        Visit.countDocuments(slotFilter),

        // Rule 5 query: does this member already have a Booked visit here?
        // Uses index { user, date, timeSlot, status }.
        Visit.findOne({ ...slotFilter, user: req.user._id })
          .select('_id')
          .lean(),

        // Rule 4 query A: load every chosen book in ONE query, with only the
        // three fields we need. .lean() returns plain objects instead of full
        // Mongoose documents, which is lighter on memory.
        hasResources
          ? Resource.find({ _id: { $in: resourceIds } })
              .select('title isPublished availableCopies')
              .lean()
          : Promise.resolve([]),

        // Rule 4 query B: count, for each chosen book, how many Booked visits
        // in this slot already include it. One aggregation gives us all the
        // counts, so we do not run one query per book.
        // Uses index { date, timeSlot, status, resources }.
        hasResources
          ? Visit.aggregate([
              {
                $match: {
                  ...slotFilter,
                  resources: { $in: resourceIds.map((id) => new mongoose.Types.ObjectId(id)) },
                },
              },
              // Split the resources list into one row per book.
              { $unwind: '$resources' },
              // Keep only the chosen books (the visit may plan other books too).
              {
                $match: {
                  resources: { $in: resourceIds.map((id) => new mongoose.Types.ObjectId(id)) },
                },
              },
              // Count the rows for each book.
              { $group: { _id: '$resources', bookedCount: { $sum: 1 } } },
            ])
          : Promise.resolve([]),
      ]);

    // --- Rule 3: capacity ---
    if (slotBookedCount >= SLOT_CAPACITY) {
      return next(
        makeError('This time slot is full. Please choose another date or time', 400)
      );
    }

    // --- Rule 4: books exist, are published, and have a free copy ---
    if (hasResources) {
      // Put the books in a Map by ID for instant lookup.
      const resourceById = new Map(
        resources.map((resource) => [resource._id.toString(), resource])
      );

      // Put the visit counts in a Map too: book ID -> count.
      const usageById = new Map(
        resourceUsage.map((item) => [item._id.toString(), item.bookedCount])
      );

      for (const resourceId of resourceIds) {
        const resource = resourceById.get(resourceId);

        if (!resource) {
          return next(makeError('Resource not found', 404));
        }

        if (!resource.isPublished) {
          return next(
            makeError(
              `"${resource.title}" is not published and cannot be added to a visit`,
              400
            )
          );
        }

        // How many Booked visits in this slot already plan to look at this book?
        const bookedForResource = usageById.get(resourceId) || 0;

        // The library cannot show more copies in one slot than it has on the
        // shelf right now. Example: 2 copies on the shelf, 2 visits already
        // plan this book -> the third visit must pick another book.
        if (bookedForResource >= resource.availableCopies) {
          return next(
            makeError(`${resource.title} has no free copy for this slot`, 400)
          );
        }
      }
    }

    // --- Rule 5: one booking per member per slot ---
    if (existingVisit) {
      return next(
        makeError('You already have a Booked visit for this date and time slot', 400)
      );
    }

    // All checks passed. Save the booking with status "Booked".
    // availableCopies is NOT touched on purpose.
    const visit = await Visit.create({
      user: req.user._id,
      date,
      timeSlot,
      resources: resourceIds,
      note,
      status: 'Booked',
    });

    // Swap the book IDs for title, author and category in the response,
    // so the member sees the real book names right away.
    await visit.populate('resources', 'title author category');

    res.status(201).json({
      success: true,
      message: 'Visit booked successfully',
      data: { visit },
    });
  } catch (error) {
    next(error);
  }
};

// getMyVisits: the logged-in member's own visit bookings.
// Route: GET /api/visits/my-visits (protect)
// WHY req.user._id: the member ID comes from the login token, not from the
// URL, so nobody can read another member's visits by changing a value.
// .lean() skips building full Mongoose documents: faster and lighter because
// this is a read-only list.
const getMyVisits = async (req, res, next) => {
  try {
    const visits = await Visit.find({ user: req.user._id })
      .populate('resources', 'title author category')
      .sort({ date: -1, timeSlot: 1 }) // Newest day first, then earliest slot.
      .lean();

    res.status(200).json({
      success: true,
      count: visits.length,
      data: visits,
    });
  } catch (error) {
    next(error);
  }
};

// cancelMyVisit: a member cancels one of their own Booked visits.
// Route: PATCH /api/visits/:id/cancel (protect)
// Steps:
//   1. The visit ID must be valid and the visit must exist (else 404).
//   2. The visit must belong to the logged-in member (else 403).
//   3. The visit must still be "Booked" (else 400). A Completed or already
//      Cancelled visit cannot be cancelled again.
// Cancelling frees the seat right away, because availability only counts
// visits with status "Booked".
const cancelMyVisit = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(makeError('Visit not found', 404));
    }

    const visit = await Visit.findById(req.params.id);

    if (!visit) {
      return next(makeError('Visit not found', 404));
    }

    // Both sides are IDs, so compare them as text.
    if (visit.user.toString() !== req.user._id.toString()) {
      return next(makeError('You do not have permission to cancel this visit', 403));
    }

    if (visit.status !== 'Booked') {
      return next(
        makeError(
          `Only Booked visits can be cancelled. This visit is "${visit.status}".`,
          400
        )
      );
    }

    visit.status = 'Cancelled';
    await visit.save();

    res.status(200).json({
      success: true,
      message: 'Visit cancelled successfully',
      data: { visit },
    });
  } catch (error) {
    next(error);
  }
};

// getAllVisits: the admin list of every visit booking.
// Route: GET /api/visits (protect + authorize('admin'))
// Optional filter: ?date=YYYY-MM-DD shows only visits on that day.
// WHY .lean(): admins read long lists and never edit these objects here, so
// plain objects save memory and CPU. The date filter uses the index
// { date, timeSlot, status } because date is the first field in it.
const getAllVisits = async (req, res, next) => {
  try {
    const { date } = req.query;

    // Start with an empty filter: "all visits".
    const filter = {};

    if (typeof date === 'string' && date.trim() !== '') {
      const wantedDate = date.trim();

      // Refuse a malformed date instead of returning an empty list by mistake.
      if (!parseDateOnly(wantedDate)) {
        return next(makeError('Date must be a real date in YYYY-MM-DD format', 400));
      }

      filter.date = wantedDate;
    }

    const visits = await Visit.find(filter)
      .populate('user', 'name email')
      .populate('resources', 'title author')
      .sort({ date: -1, timeSlot: 1 })
      .lean();

    res.status(200).json({
      success: true,
      count: visits.length,
      data: visits,
    });
  } catch (error) {
    next(error);
  }
};

// updateVisitStatus: an admin closes a visit as Completed or Cancelled.
// Route: PATCH /api/visits/:id/status (protect + authorize('admin'))
// The only legal move is Booked -> Completed or Booked -> Cancelled.
// Completed and Cancelled are final: a closed visit cannot be reopened or
// changed again. Any other move returns 400 with a clear reason.
const updateVisitStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(makeError('Visit not found', 404));
    }

    const visit = await Visit.findById(req.params.id);

    if (!visit) {
      return next(makeError('Visit not found', 404));
    }

    const nextStatus = req.body.status;

    // Same status (for example Completed -> Completed) is not a change.
    if (nextStatus === visit.status) {
      return next(makeError(`This visit is already "${visit.status}".`, 400));
    }

    // Only an open booking can move to a final status.
    if (visit.status !== 'Booked') {
      return next(
        makeError(
          `Cannot change a visit from "${visit.status}" to "${nextStatus}". This visit is finished and cannot be changed.`,
          400
        )
      );
    }

    // The validator already allows only Completed or Cancelled. Check again
    // so the controller is safe even if a future route forgets the validator.
    if (!['Completed', 'Cancelled'].includes(nextStatus)) {
      return next(
        makeError(
          `Cannot change a visit from "${visit.status}" to "${nextStatus}". Allowed statuses: Completed, Cancelled.`,
          400
        )
      );
    }

    visit.status = nextStatus;
    await visit.save();

    // Reload with member and book details for a helpful admin response.
    const updatedVisit = await Visit.findById(visit._id)
      .populate('user', 'name email')
      .populate('resources', 'title author')
      .lean();

    res.status(200).json({
      success: true,
      message: `Visit status changed to "${nextStatus}"`,
      data: { visit: updatedVisit },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAvailability,
  bookVisit,
  getMyVisits,
  cancelMyVisit,
  getAllVisits,
  updateVisitStatus,
};
