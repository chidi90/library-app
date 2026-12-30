// Standalone script: creates the first admin account.
// Run it from the project root OR the backend folder:
//   node backend/src/seed/seedAdmin.js
//   cd backend && node src/seed/seedAdmin.js
//
// HOW process.env PROTECTS SECRETS (simple explanation):
// - process.env is a list of "environment variables": values kept outside the
//   code, in a .env file on your computer. Think of .env as a safe, and each
//   variable name as the label on a key.
// - backend/.env is listed in .gitignore. Git never saves it and never sends
//   it to GitHub. Your real email and password stay on your computer only.
// - This file only reads the NAMES (ADMIN_EMAIL, ADMIN_PASSWORD). It asks the
//   safe for the key by name. No real value is written here, so this file is
//   safe to commit.
// - backend/.env.example holds the same names with fake placeholder values.
//   It is safe to push and shows other people which names to set.

// Load the .env file from the backend folder, no matter which folder you run
// the command from. __dirname is the folder of THIS file (.../backend/src/seed),
// so '../../.env' points to .../backend/.env.
// override: true makes .env values win over the shell (as fixed in Module 2).
const path = require('path');
const dotenvResult = require('dotenv').config({
  path: path.join(__dirname, '..', '..', '.env'),
  override: true,
});

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

// Read the admin details from process.env.
// The real values come from backend/.env. Nothing real is written in code.
const ADMIN_NAME = process.env.ADMIN_NAME || 'Library Admin';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// Stop before we touch the database if something is missing.
// This function only prints variable NAMES, never their values.
const checkAdminEnv = () => {
  // If the .env file itself was not found, say so clearly.
  if (dotenvResult.error) {
    console.error('ERROR: could not read backend/.env');
    console.error(`Reason: ${dotenvResult.error.message}`);
    console.error('Make sure the file backend/.env exists.');
    console.error('No admin was created.');
    process.exit(1);
  }

  // List the variables that are missing or empty, by name only.
  const missing = [];
  if (!ADMIN_EMAIL) missing.push('ADMIN_EMAIL');
  if (!ADMIN_PASSWORD) missing.push('ADMIN_PASSWORD');

  if (missing.length > 0) {
    console.error(`ERROR: missing or empty in backend/.env: ${missing.join(', ')}`);
    console.error('Copy the ADMIN_ lines from backend/.env.example into backend/.env,');
    console.error('then put your real admin email and a strong password there.');
    console.error('Tip: if a password starts with #, wrap it in double quotes,');
    console.error('like ADMIN_PASSWORD="#your_password". # starts a comment in .env.');
    console.error('No admin was created.');
    process.exit(1);
  }
};

const seedAdmin = async () => {
  // Stop early if the secrets are missing. Nothing is created in that case.
  checkAdminEnv();

  try {
    // Step 1: Connect to the database. connectDB stops the script on failure.
    await connectDB();

    // Step 2: Check if a user with this email already exists.
    const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });

    if (existingAdmin) {
      // Say clearly that nothing new was created.
      console.log(`Admin already exists: ${ADMIN_EMAIL}. Nothing was changed.`);
    } else {
      // Step 3: Create the admin. We pass the plain password here.
      // The pre-save hook in User.js hashes it before it reaches the database.
      await User.create({
        name: ADMIN_NAME,
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        role: 'admin',
      });

      // Say clearly that the admin was created. Never print the password.
      console.log('Admin account created successfully.');
      console.log(`  Name:  ${ADMIN_NAME}`);
      console.log(`  Email: ${ADMIN_EMAIL}`);
      console.log('Log in with the password from your .env file, then change it.');
      console.log('Do not share the password or commit backend/.env to Git.');
    }
  } catch (error) {
    console.error(`Seed failed: ${error.message}`);
    await mongoose.connection.close();
    process.exit(1);
  }

  // Step 4: Close the database connection so the script can exit cleanly.
  await mongoose.connection.close();
  process.exit(0);
};

seedAdmin();
