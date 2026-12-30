const mongoose = require('mongoose');

// Connect to MongoDB Atlas with the connection string from the .env file.
const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing. Add it to backend/.env');
    }

    const conn = await mongoose.connect(process.env.MONGO_URI);

    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    // Stop the app. A server without a database cannot do its job.
    process.exit(1);
  }
};

module.exports = connectDB;
