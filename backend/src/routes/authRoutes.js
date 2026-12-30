const express = require('express');
const { signup, login } = require('../controllers/authController');
const {
  signupRules,
  loginRules,
  validate,
} = require('../validators/authValidators');

// A router is a small list of URLs for one area of the app.
// This file lists the public auth URLs. They are mounted at /api/auth in server.js.
const router = express.Router();

// POST /api/auth/signup
// Order matters: 1) check the input, 2) then run the controller.
router.post('/signup', signupRules, validate, signup);

// POST /api/auth/login
router.post('/login', loginRules, validate, login);

module.exports = router;
