const mongoose = require('mongoose');

// Resource model: the blueprint for ONE item in the library catalog.
// A "resource" is anything a member can borrow, such as a book.
// Think of this schema as a catalog card. Each field is one line on the card.
// Every book we add later must follow these rules.
const resourceSchema = new mongoose.Schema(
  {
    // The name of the book, for example "Things Fall Apart".
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true, // Remove spaces at the start and end.
    },

    // The person who wrote the book.
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true,
    },

    // The shelf group the book belongs to, for example "Fiction" or "Science".
    // It is plain text, so the library can add new categories without a code change.
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },

    // A short summary of the book, so a visitor can decide if they want it.
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },

    // The barcode number printed on the book. Optional.
    isbn: {
      type: String,
      trim: true,
      default: null,
    },

    // A web link to the book cover picture. Optional.
    coverImageUrl: {
      type: String,
      trim: true,
      default: null,
    },

    // How many copies the library owns in total.
    // It must be at least 1. A book with 0 copies makes no sense in a catalog.
    totalCopies: {
      type: Number,
      required: [true, 'Total copies is required'],
      min: [1, 'Total copies must be at least 1'],
    },

    // How many of those copies are on the shelf right now (not borrowed).
    // It can be 0 (all copies are out), but it can NEVER be negative,
    // and it must NEVER be more than totalCopies.
    // On creation it automatically starts equal to totalCopies (see the hook below).
    availableCopies: {
      type: Number,
      min: [0, 'Available copies cannot be negative'],
      validate: {
        // A custom rule that compares two fields on the same card.
        // "this" is the resource document that is being saved.
        validator: function (value) {
          return value <= this.totalCopies;
        },
        message: 'Available copies cannot be more than total copies',
      },
    },

    // A switch that decides if normal visitors can see this book.
    // true  = published: sits on the public "storefront" (visible to visitors).
    // false = draft: sits in the "back room" (only admins can see it).
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    // timestamps adds createdAt and updatedAt automatically.
    timestamps: true,
  }
);

// Pre-validate hook: this function runs automatically BEFORE a new resource
// is checked and saved.
// WHY: when a librarian adds a book, we do not want to type the available
// copies by hand. A new book has all its copies on the shelf, so available
// copies start equal to total copies. This is a safety net: the controller
// also sets it, and this hook makes sure no other creation path can forget.
// "this.isNew" is true only for a brand new document, not for an update.
resourceSchema.pre('validate', function () {
  if (
    this.isNew &&
    (this.availableCopies === undefined || this.availableCopies === null)
  ) {
    this.availableCopies = this.totalCopies;
  }
});

module.exports = mongoose.model('Resource', resourceSchema);
