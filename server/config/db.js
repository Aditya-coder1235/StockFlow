import mongoose from "mongoose";

/**
 * Connects to MongoDB using the MONGO_URI from the environment.
 * The app exits if the database is unreachable so we fail fast.
 */
const connectDB = async () => {
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
