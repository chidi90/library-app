const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../config/constants');

// User model: the shape of one library account in the database.
// Think of it as a membership form. Each field is one line on that form.
const userSchema = new mongoose.Schema(
  {
    // Full name of the person, for example "Ama Mensah".
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true, // Remove spaces at the start and end.
    },

    // Email is the login name. It must be unique, so one email = one account.
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // MongoDB will refuse a second user with the same email.
      lowercase: true, // Always store email in small letters, so Ama@x.com = ama@x.com.
      trim: true,
    },

    // The password is stored scrambled (hashed), never as plain text.
    // select: false means normal database queries do not return it.
    // We must ask for it on purpose with .select('+password') only at login.
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },

    // Phone number is optional. A member can add it later.
    phone: {
      type: String,
      trim: true,
      default: null,
    },

    // Role decides what the user can do. "member" is a normal user.
    // "admin" is a librarian with extra power. The list comes from constants.js.
    role: {
      type: String,
      enum: ROLES, // Only 'member' or 'admin' are allowed.
      default: 'member',
    },

    // isActive works like a switch on the account.
    // An admin can turn it off to block a user from logging in.
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    // timestamps adds createdAt and updatedAt automatically.
    timestamps: true,
  }
);

// Pre-save hook: this function runs automatically BEFORE a user is saved.
// WHY: we never want a plain password in the database.
// It scrambles (hashes) the password with bcryptjs, like a blender that is
// hard to reverse. We only do this when the password is new or changed,
// so we do not scramble an already-scrambled password on every profile edit.
userSchema.pre('save', async function () {
  // "this" is the user document that is about to be saved.
  if (!this.isModified('password')) {
    return; // Password did not change. Nothing to do.
  }

  // 10 is the "cost": how slow and hard the scramble is. Higher = safer but slower.
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method: a function that every user document gets.
// WHY: at login, compare the typed password with the stored scrambled one.
// bcrypt.compare scrambles the typed password the same way and checks the match.
// It returns true or false. We never "unscramble" the stored password.
userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
