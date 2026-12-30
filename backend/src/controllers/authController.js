const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// signup: creates a new library account.
// Route: POST /api/auth/signup
// WHY: new visitors need a way to join. New accounts are always "member".
const signup = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Clean the email the same way the model stores it, so our duplicate
    // check matches correctly, for example "Ama@x.com" becomes "ama@x.com".
    const cleanEmail = email.trim().toLowerCase();

    // Check if this email already has an account.
    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      const error = new Error('An account with this email already exists');
      error.statusCode = 400;
      return next(error);
    }

    // Create the user. Notice we set role: 'member' on purpose.
    // We ignore any role value the request body may contain, so nobody can
    // make themselves an admin by sending role: 'admin' in the request.
    // The pre-save hook in User.js scrambles the password before saving.
    const user = await User.create({
      name,
      email: cleanEmail,
      password,
      phone: phone || null,
      role: 'member',
    });

    // Build a safe copy of the user without the password.
    // (User.create returns the document in memory, which still has password.)
    const safeUser = {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
    };

    // Make an ID card (JWT) so the user is logged in right after signup.
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: { user: safeUser, token },
    });
  } catch (error) {
    // Duplicate email can still slip through here if two signups happen at
    // the same moment. The error handler turns code 11000 into a 409 message.
    next(error);
  }
};

// login: checks email and password, then gives back a token.
// Route: POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const cleanEmail = email.trim().toLowerCase();

    // Find the user by email. We add .select('+password') because the model
    // hides the password by default. Login is the ONE place we need it.
    const user = await User.findOne({ email: cleanEmail }).select('+password');

    // Wrong email or wrong password: give the SAME message for both.
    // WHY: this does not tell an attacker which emails have accounts.
    if (!user) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      return next(error);
    }

    // A switched-off account cannot log in. 403 means "known, but blocked".
    if (!user.isActive) {
      const error = new Error('Your account has been deactivated. Contact the library admin');
      error.statusCode = 403;
      return next(error);
    }

    // Compare the typed password with the stored scrambled one.
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      return next(error);
    }

    // Success. Make a new token and return safe user info (no password).
    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
        },
        token,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { signup, login };
