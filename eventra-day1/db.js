const mongoose = require('mongoose');

let cached = global.__mongooseConn || null;

async function connectDB() {
  const uri = (process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/eventra').trim();
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!cached) {
    cached = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 }).then((m) => {
      console.log('MongoDB connected');
      return m;
    }).catch((err) => {
      cached = null;
      throw err;
    });
    global.__mongooseConn = cached;
  }
  return cached;
}

module.exports = connectDB;
