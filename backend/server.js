// Load .env values first, before any other file reads process.env.
// override: true makes .env win over variables already set in the shell.
require('dotenv').config({ override: true });

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const connectDB = require('./src/config/db');
const { notFound, errorHandler } = require('./src/middleware/errorHandler');
const authRoutes = require('./src/routes/authRoutes');
const userRoutes = require('./src/routes/userRoutes');
const resourceRoutes = require('./src/routes/resourceRoutes');
const loanRoutes = require('./src/routes/loanRoutes');
const visitRoutes = require('./src/routes/visitRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();
// Use the PORT from .env. If it is missing, 0, or not a number, use 5000.
const PORT = Number(process.env.PORT) || 5000;

// --- Global middleware (runs on every request, in this order) ---
app.use(helmet()); // Set safe HTTP response headers.
app.use(cors()); // Allow the React app on another port to call this API.
app.use(morgan('dev')); // Print a short log line for each request.
app.use(express.json()); // Read JSON request bodies into req.body.

// --- Routes ---
// Health check. Use it to confirm the API is alive.
app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, message: 'City Library API is running' });
});

// Auth routes: signup and login (public, no token needed).
app.use('/api/auth', authRoutes);
// User routes: profile and admin user management (token needed inside).
app.use('/api/users', userRoutes);
// Resource routes: public catalog (published books) and admin catalog management.
app.use('/api/resources', resourceRoutes);
// Loan routes: borrow requests, status changes, and loan lists.
app.use('/api/loans', loanRoutes);
// Visit routes: slot availability, visit bookings, and visit lists.
app.use('/api/visits', visitRoutes);
// Admin routes: dashboard statistics (admin only inside).
app.use('/api/admin', adminRoutes);

// --- 404 and error handling (must be last) ---
app.use(notFound);
app.use(errorHandler);

// Connect to the database first, then start the server.
const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
