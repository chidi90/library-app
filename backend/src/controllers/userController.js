const User = require('../models/User');
const { ROLES } = require('../config/constants');

// getProfile: returns the logged-in user's own details.
// Route: GET /api/users/profile (protected by protect middleware)
// WHY: req.user was already loaded by protect, so we just send it back.
const getProfile = async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};

// updateProfile: lets the logged-in user change their own name and phone.
// Route: PUT /api/users/profile (protected)
// WHY: we pick only name and phone from the body. We NEVER copy other fields,
// so nobody can change their own role or isActive through this route.
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = req.user; // Already loaded by the protect middleware.

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;

    // .save() runs the pre-save hook. Since the password did not change,
    // the hook skips hashing and the password stays as it is.
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

// getAllUsers: returns every user for the admin user list.
// Route: GET /api/users (protect + authorize('admin'))
// WHY: the password field has select: false, so it is not returned here.
const getAllUsers = async (req, res, next) => {
  try {
    // Newest users first. "-1" means descending order.
    const users = await User.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
};

// updateUserStatus: admin switches a user's account on or off.
// Route: PATCH /api/users/:id/status (protect + authorize('admin'))
// Body: { "isActive": true } or { "isActive": false }. If the body is empty,
// the status is flipped (true becomes false, false becomes true).
const updateUserStatus = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    // Safety rule: an admin cannot switch off their own account.
    // WHY: if the only admin locks themselves out, nobody can manage the system.
    if (targetUser._id.toString() === req.user._id.toString()) {
      const error = new Error('You cannot deactivate your own account');
      error.statusCode = 400;
      return next(error);
    }

    // If the admin sent true/false, use it. Otherwise, flip the current value.
    if (typeof req.body.isActive === 'boolean') {
      targetUser.isActive = req.body.isActive;
    } else {
      targetUser.isActive = !targetUser.isActive;
    }

    await targetUser.save();

    res.status(200).json({
      success: true,
      message: `User account ${targetUser.isActive ? 'activated' : 'deactivated'} successfully`,
      data: { user: targetUser },
    });
  } catch (error) {
    next(error);
  }
};

// updateUserRole: admin changes a user between 'member' and 'admin'.
// Route: PATCH /api/users/:id/role (protect + authorize('admin'))
// Body: { "role": "admin" } or { "role": "member" }.
const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    // Check the new role is one of the allowed words from constants.js.
    if (!ROLES.includes(role)) {
      const error = new Error(`Role must be one of: ${ROLES.join(', ')}`);
      error.statusCode = 400;
      return next(error);
    }

    const targetUser = await User.findById(req.params.id);

    if (!targetUser) {
      const error = new Error('User not found');
      error.statusCode = 404;
      return next(error);
    }

    // Safety rule: an admin cannot demote themselves to member.
    // WHY: this prevents the last admin from accidentally losing admin access.
    if (
      targetUser._id.toString() === req.user._id.toString() &&
      role !== 'admin'
    ) {
      const error = new Error('You cannot demote your own admin account');
      error.statusCode = 400;
      return next(error);
    }

    targetUser.role = role;
    await targetUser.save();

    res.status(200).json({
      success: true,
      message: `User role updated to ${role}`,
      data: { user: targetUser },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getAllUsers,
  updateUserStatus,
  updateUserRole,
};
