const { body, query } = require('express-validator');
const { TIME_SLOTS } = require('../config/constants');

// Validation rules check the input BEFORE it reaches the controller.
// Think of it as the front-desk librarian checking the visitor form:
// "Is the date written in the right shape? Is this a real time slot?"
// If a line looks wrong, the request is stopped with a clean 400 error.
// The shared "validate" helper lives in authValidators.js and is reused
// in visitRoutes.js after these rules.

// The exact text shape of a visit day: four digits, dash, two digits, dash,
// two digits. Example: "2026-01-05".
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// The only statuses an admin may move a Booked visit to.
// "Booked" itself is not allowed here, because a new visit already starts
// as Booked; an admin only closes it.
const FINAL_VISIT_STATUSES = ['Completed', 'Cancelled'];

// Rules for POST /api/visits (a member books a visit)
// Required: date ("YYYY-MM-DD") and timeSlot (one of TIME_SLOTS).
// Optional: resources (a list of book IDs) and note (text).
const bookVisitValidator = [
  body('date')
    .notEmpty()
    .withMessage('Date is required')
    .isString()
    .withMessage('Date must be text')
    .matches(DATE_PATTERN)
    .withMessage('Date must be in YYYY-MM-DD format'),

  // Rule 2 lives here as well as in the controller: only real slots pass.
  body('timeSlot')
    .notEmpty()
    .withMessage('Time slot is required')
    .isString()
    .withMessage('Time slot must be text')
    .isIn(TIME_SLOTS)
    .withMessage(`Time slot must be one of: ${TIME_SLOTS.join(', ')}`),

  // resources: optional. If sent, it must be a list of real MongoDB IDs.
  // "resources.*" means "every item inside the resources list".
  body('resources')
    .optional()
    .isArray()
    .withMessage('Resources must be a list of resource IDs'),
  body('resources.*')
    .optional()
    .isMongoId()
    .withMessage('Each resource ID must be a valid resource ID'),

  // note: optional text. optional({ values: 'falsy' }) skips the checks when
  // the field is missing, null, or an empty string.
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be text')
    .trim(),
];

// Rules for GET /api/visits/availability?date=YYYY-MM-DD
// The date query parameter is required and must have the right shape.
// "query('date')" checks the part after the "?" in the URL.
const availabilityQueryValidator = [
  query('date')
    .notEmpty()
    .withMessage('Date query parameter is required')
    .isString()
    .withMessage('Date must be text')
    .matches(DATE_PATTERN)
    .withMessage('Date must be in YYYY-MM-DD format'),
];

// Rules for PATCH /api/visits/:id/status (an admin closes a visit)
// The new status must be "Completed" or "Cancelled".
const updateVisitStatusValidator = [
  body('status')
    .notEmpty()
    .withMessage('Status is required')
    .isString()
    .withMessage('Status must be text')
    .isIn(FINAL_VISIT_STATUSES)
    .withMessage(`Status must be one of: ${FINAL_VISIT_STATUSES.join(', ')}`),
];

module.exports = {
  bookVisitValidator,
  availabilityQueryValidator,
  updateVisitStatusValidator,
};
