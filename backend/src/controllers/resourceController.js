const mongoose = require('mongoose');
const Resource = require('../models/Resource');
const Loan = require('../models/Loan');

// escapeRegex: makes user text safe to use inside a search pattern.
// WHY: characters like . * + ? have special meaning in a regular expression.
// If a visitor searches for "C++", we want the literal text "C++", not an
// error or a strange pattern. We put a backslash in front of each special
// character so the search treats it as plain text.
const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// getPublishedResources: the public catalog list.
// Route: GET /api/resources (Public, no token needed)
// WHY: visitors only see the "storefront": books with isPublished: true.
// Draft books stay in the "back room" and never show up here.
// Query params (all optional):
//   ?search=ocean       -> title OR author contains the text (any letter case)
//   ?category=Fiction   -> category is exactly "Fiction" (any letter case)
//   ?available=true     -> only books with at least one copy on the shelf
// They can be combined, for example /api/resources?search=ocean&available=true
const getPublishedResources = async (req, res, next) => {
  try {
    const { search, category, available } = req.query;

    // Start with the storefront rule: published books only.
    const filter = { isPublished: true };

    // search: match the text against the title OR the author.
    // "i" means case-insensitive, so "Ocean" and "ocean" both match.
    if (typeof search === 'string' && search.trim() !== '') {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      // $or means: the title matches, OR the author matches. One is enough.
      filter.$or = [{ title: pattern }, { author: pattern }];
    }

    // category: exact match, but ignore letter case.
    // "^" means "starts with" and "$" means "ends with", so the whole
    // category word must match exactly. "Fiction" matches "fiction",
    // but "Fiction" does NOT match "Non-Fiction".
    if (typeof category === 'string' && category.trim() !== '') {
      const pattern = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
      filter.category = pattern;
    }

    // available=true: only books with copies on the shelf.
    // "$gt: 0" means "greater than 0".
    if (available === 'true') {
      filter.availableCopies = { $gt: 0 };
    }

    // Newest books first. "-1" means descending order.
    const resources = await Resource.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: resources.length,
      data: resources,
    });
  } catch (error) {
    next(error);
  }
};

// getPublishedResourceById: show one public book by its database ID.
// Route: GET /api/resources/:id (Public)
// WHY: a visitor may open a book from the catalog list. We check the ID is
// a real database ID, and we also require isPublished: true. This way a
// draft book cannot be seen just because someone guessed its ID.
// Invalid ID format, not found, or unpublished all give the same 404 message,
// so a visitor cannot tell if an unpublished book exists or not.
const getPublishedResourceById = async (req, res, next) => {
  try {
    // An ID that is not a valid MongoDB ID can never match a book.
    // Return 404 right away instead of asking the database.
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error('Resource not found');
      error.statusCode = 404;
      return next(error);
    }

    // Find one document that matches BOTH conditions: the ID and published.
    const resource = await Resource.findOne({
      _id: req.params.id,
      isPublished: true,
    });

    if (!resource) {
      const error = new Error('Resource not found');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      success: true,
      data: { resource },
    });
  } catch (error) {
    next(error);
  }
};

// getAllResourcesAdmin: the admin catalog list with every book.
// Route: GET /api/resources/admin/all (protect + authorize('admin'))
// WHY: admins work in the "back room", so they must see drafts too.
// This is why it is NOT the same as the public list.
const getAllResourcesAdmin = async (req, res, next) => {
  try {
    const resources = await Resource.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: resources.length,
      data: resources,
    });
  } catch (error) {
    next(error);
  }
};

// createResource: an admin adds a new book to the catalog.
// Route: POST /api/resources (protect + authorize('admin'))
// WHY: a new book has all its copies on the shelf, so we set
// availableCopies equal to totalCopies ourselves. We ignore any
// availableCopies sent in the body, so nobody can create a book with
// availableCopies different from totalCopies.
const createResource = async (req, res, next) => {
  try {
    const {
      title,
      author,
      category,
      description,
      isbn,
      coverImageUrl,
      totalCopies,
      isPublished,
    } = req.body;

    const resource = await Resource.create({
      title,
      author,
      category,
      description,
      isbn,
      coverImageUrl,
      totalCopies,
      // On creation, available copies always equal total copies.
      availableCopies: totalCopies,
      // If the admin did not send isPublished, the book is published.
      isPublished: isPublished === undefined ? true : isPublished,
    });

    res.status(201).json({
      success: true,
      message: 'Resource created successfully',
      data: { resource },
    });
  } catch (error) {
    next(error);
  }
};

// updateResource: an admin edits an existing book.
// Route: PUT /api/resources/:id (protect + authorize('admin'))
// WHY: we copy only the allowed fields from the body, one by one.
// When totalCopies changes, we adjust availableCopies by the same
// difference, so the number of copies that are out on loan is not lost.
// Example: 5 copies owned, 4 on the shelf (1 is borrowed).
//   - Add 2 copies -> 7 owned, 6 on the shelf (the same 1 stays borrowed).
//   - Remove 2 copies -> 3 owned, 2 on the shelf (never negative, never
//     more than the new total).
const updateResource = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error('Resource not found');
      error.statusCode = 404;
      return next(error);
    }

    const resource = await Resource.findById(req.params.id);

    if (!resource) {
      const error = new Error('Resource not found');
      error.statusCode = 404;
      return next(error);
    }

    const {
      title,
      author,
      category,
      description,
      isbn,
      coverImageUrl,
      totalCopies,
      isPublished,
    } = req.body;

    // Copy only the fields the admin actually sent (not undefined).
    if (title !== undefined) resource.title = title;
    if (author !== undefined) resource.author = author;
    if (category !== undefined) resource.category = category;
    if (description !== undefined) resource.description = description;
    if (isbn !== undefined) resource.isbn = isbn;
    if (coverImageUrl !== undefined) resource.coverImageUrl = coverImageUrl;
    if (isPublished !== undefined) resource.isPublished = isPublished;

    // totalCopies needs extra care, because availableCopies depends on it.
    if (totalCopies !== undefined) {
      // How many copies are we adding (positive) or removing (negative)?
      const difference = totalCopies - resource.totalCopies;

      // Move availableCopies by the same amount.
      const adjusted = resource.availableCopies + difference;

      resource.totalCopies = totalCopies;

      // Math.max(adjusted, 0) keeps it at 0 or more (never negative).
      // Math.min(result, totalCopies) keeps it at totalCopies or less.
      resource.availableCopies = Math.min(Math.max(adjusted, 0), totalCopies);
    }

    // .save() runs the model checks and the availableCopies rule again,
    // so the database can never store a broken number.
    await resource.save();

    res.status(200).json({
      success: true,
      message: 'Resource updated successfully',
      data: { resource },
    });
  } catch (error) {
    next(error);
  }
};

// deleteResource: an admin removes a book from the catalog.
// Route: DELETE /api/resources/:id (protect + authorize('admin'))
// WHY: findByIdAndDelete finds the book and removes it in one step.
// If nothing was found, we return 404.
// A book with active loans cannot be deleted (it would leave borrowing
// slips pointing to a book that no longer exists).
const deleteResource = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error('Resource not found');
      error.statusCode = 404;
      return next(error);
    }

    // Module 5 rule: block deletion if this book has active loans.
    // Active means Pending, Approved, or Borrowed. A member may still be
    // waiting for this book, or may still hold a copy of it.
    // Finished loans (Returned, Rejected, Cancelled) do not block deletion.
    const activeLoans = await Loan.countDocuments({
      resource: req.params.id,
      status: { $in: ['Pending', 'Approved', 'Borrowed'] },
    });

    if (activeLoans > 0) {
      const error = new Error('Cannot delete a resource that has active loans');
      error.statusCode = 400;
      return next(error);
    }

    const resource = await Resource.findByIdAndDelete(req.params.id);

    if (!resource) {
      const error = new Error('Resource not found');
      error.statusCode = 404;
      return next(error);
    }

    res.status(200).json({
      success: true,
      message: 'Resource deleted successfully',
      data: { resource },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPublishedResources,
  getPublishedResourceById,
  getAllResourcesAdmin,
  createResource,
  updateResource,
  deleteResource,
};
