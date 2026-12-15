const mongoose = require('mongoose');
const seedAdmin = require('./seedAdmin');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
    await seedAdmin();
    // Drop the old unique index on meetings if it still exists
    try {
      await conn.connection.collection('meetings').dropIndex('teacher_1_date_1_startTime_1');
    } catch {
      // Index didn't exist — that's fine
    }
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
