const mongoose = require("mongoose");

let mongoConnected = false;

async function connectDb() {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smart_fleet";
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
      socketTimeoutMS: 3000,
    });
    mongoConnected = true;
    console.log("✅ MongoDB connected");
  } catch (error) {
    mongoConnected = false;
    console.warn("⚠️  MongoDB connection failed:", error.message.split(",")[0]);
    console.log("💡 Running in mock data mode — start MongoDB for persistence");
    // Disable buffering in offline mode
    mongoose.set("bufferCommands", false);
    mongoose.disconnect().catch(() => {});
  }
}

function isMongoConnected() {
  return mongoConnected;
}

module.exports = { connectDb, isMongoConnected };
