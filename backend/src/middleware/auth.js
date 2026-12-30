const jwt = require('jsonwebtoken');
const User = require('../models/User');

// protect: the "bouncer" at the door for protected routes.
// It checks the ID card (JWT) before the request can reach the controller.
// If the card is missing, fake, expired, or the account is switched off,
// the request is stopped with 401 (not allowed).
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Step 1: The header must look like "Bearer <token>".
    // "Bearer" just means "the person carrying this token".
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      const error = new Error('Not authorized, no token provided');
      error.statusCode = 401;
      return next(error);
    }

    // Step 2: Take the token part after the word "Bearer ".
    const token = authHeader.split(' ')[1];

    // Step 3: Verify the signature and expiry. If the token was changed
    // or is expired, jwt.verify throws an error and we go to the catch block.
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Step 4: Find the user fresh in the database.
    // WHY: the account may have been deleted or switched off after the token
    // was made. The token is not enough on its own; the account must still exist.
    const user = await User.findById(decoded.id);

    if (!user) {
      const error = new Error('Not authorized, user no longer exists');
      error.statusCode = 401;
      return next(error);
    }

    if (!user.isActive) {
      const error = new Error('Your account has been deactivated');
      error.statusCode = 401;
      return next(error);
    }

    // Step 5: Attach the user to the request, so controllers can use req.user.
    req.user = user;

    // Step 6: Let the request continue to the next function (controller).
    next();
  } catch (error) {
    // Any failure here means "not allowed in". Use 401.
    error.statusCode = 401;
    error.message = 'Not authorized, token is invalid or expired';
    next(error);
  }
};

// authorize: a second bouncer for role rules, used after protect.
// Example: authorize('admin') means only admins can pass.
// protect checks "who are you?". authorize checks "are you allowed here?".
const authorize = (...roles) => {
  // We return a middleware function because we pass it into routes.
  return (req, res, next) => {
    // req.user was set by protect. If the role is not in the allowed list,
    // return 403 (logged in, but not permitted for this action).
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error('You do not have permission to perform this action');
      error.statusCode = 403;
      return next(error);
    }

    next();
  };
};

module.exports = { protect, authorize };
