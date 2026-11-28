import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import { expireUnpaidOrders } from "./controllers/orderController.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing. Check your .env file.");
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error("JWT_SECRET is missing. Check your .env file.");
    process.exit(1);
  }

  await connectDB();

  // Release stock from abandoned checkouts once the payment window expires.
  expireUnpaidOrders().catch((error) =>
    console.error("Could not expire unpaid orders:", error)
  );
  const cleanupTimer = setInterval(() => {
    expireUnpaidOrders().catch((error) =>
      console.error("Could not expire unpaid orders:", error)
    );
  }, 5 * 60 * 1000);
  cleanupTimer.unref();

  app.listen(PORT, () => {
    console.log(`StockFlow API listening on http://localhost:${PORT}`);
  });
};

startServer();
