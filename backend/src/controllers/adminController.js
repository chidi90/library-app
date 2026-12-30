const Resource = require('../models/Resource');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Visit = require('../models/Visit');

// getAdminStats: the numbers for the admin dashboard cards.
// Route: GET /api/admin/stats (protect + authorize('admin'))
// Returns:
//   totalResources : all books in the catalog (drafts included, because the
//                    admin dashboard counts the whole back room too)
//   totalMembers   : all user accounts with role "member"
//   pendingLoans   : loan requests waiting for an admin decision
//   borrowedLoans  : books currently out of the library
//   todayVisits    : Booked visits for today's date
// WHY Promise.all: the 5 counts do not depend on each other. Running them at
// the same time lets MongoDB work on all 5 in parallel. One after another
// would take 5 round trips; together it takes about the time of the slowest
// one, so the dashboard opens much faster.
const getAdminStats = async (req, res, next) => {
  try {
    // Today's date as "YYYY-MM-DD" in local time, the same format the Visit
    // model stores. This matches how bookVisit writes the date.
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    // Each countDocuments reads only the index count, not full documents.
    const [
      totalResources,
      totalMembers,
      pendingLoans,
      borrowedLoans,
      todayVisits,
    ] = await Promise.all([
      Resource.countDocuments(),
      User.countDocuments({ role: 'member' }),
      Loan.countDocuments({ status: 'Pending' }),
      Loan.countDocuments({ status: 'Borrowed' }),
      // Uses the Visit index { date, timeSlot, status }: date is first.
      Visit.countDocuments({ date: today, status: 'Booked' }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalResources,
        totalMembers,
        pendingLoans,
        borrowedLoans,
        todayVisits,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAdminStats };
