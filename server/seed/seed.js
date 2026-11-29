import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=700&q=80`;

const users = [
  { name: "Aditya Sharma", email: "admin@stockflow.com", password: "Admin@123", role: "admin" },
  { name: "Riya Kapoor", email: "staff@stockflow.com", password: "Staff@123", role: "staff" },
  { name: "Priya Mehta", email: "priya@example.com", password: "Customer@123", role: "customer" },
  { name: "Arjun Nair", email: "arjun@example.com", password: "Customer@123", role: "customer" },
  { name: "Neha Verma", email: "neha@example.com", password: "Customer@123", role: "customer" },
];

const products = [
  {
    name: "Aurora Wireless Headphones",
    sku: "ELEC-001",
    description:
      "Over-ear Bluetooth headphones with active noise cancellation, 40-hour battery life and a comfortable memory-foam headband.",
    category: "Electronics",
    price: 3499,
    quantity: 24,
    lowStockThreshold: 5,
    imageUrl: img("photo-1505740420928-5e560c06d30e"),
  },
  {
    name: "Pulse Smart Watch",
    sku: "ELEC-002",
    description:
      "Fitness-focused smart watch with heart-rate monitoring, AMOLED display and up to 7 days of battery life.",
    category: "Electronics",
    price: 5999,
    quantity: 8,
    lowStockThreshold: 5,
    imageUrl: img("photo-1523275335684-37898b6baf30"),
  },
  {
    name: "Nimbus Mechanical Keyboard",
    sku: "ELEC-003",
    description:
      "Compact 75% mechanical keyboard with hot-swappable switches, white backlight and a detachable USB-C cable.",
    category: "Electronics",
    price: 4299,
    quantity: 0,
    lowStockThreshold: 5,
    imageUrl: img("photo-1587829741301-dc798b83add3"),
  },
  {
    name: "Glide Wireless Mouse",
    sku: "ELEC-004",
    description:
      "Ergonomic wireless mouse with silent clicks, adjustable DPI and a 12-month battery life.",
    category: "Electronics",
    price: 1299,
    quantity: 42,
    lowStockThreshold: 10,
    imageUrl: img("photo-1527864550417-7fd91fc51a46"),
  },
  {
    name: "Lumen LED Desk Lamp",
    sku: "HOME-001",
    description:
      "Adjustable LED desk lamp with three colour temperatures, five brightness levels and a built-in USB charging port.",
    category: "Home",
    price: 1899,
    quantity: 15,
    lowStockThreshold: 4,
    imageUrl: img("photo-1507473885765-e6ed057f782c"),
  },
  {
    name: "Focus A5 Notebook",
    sku: "STAT-001",
    description:
      "Hardbound dotted notebook with 200 pages of 100gsm paper, an elastic closure and two ribbon bookmarks.",
    category: "Stationery",
    price: 249,
    quantity: 120,
    lowStockThreshold: 20,
    imageUrl: img("photo-1531346878377-a5be20888e57"),
  },
  {
    name: "Trail 20L Backpack",
    sku: "ACC-001",
    description:
      "Water-resistant everyday backpack with a padded laptop sleeve, hidden pocket and breathable shoulder straps.",
    category: "Accessories",
    price: 2199,
    quantity: 6,
    lowStockThreshold: 8,
    imageUrl: img("photo-1553062407-98eeb64c6a62"),
  },
  {
    name: "Hydro Steel Bottle 750ml",
    sku: "HOME-002",
    description:
      "Double-walled stainless steel bottle that keeps drinks cold for 24 hours or hot for 12 hours.",
    category: "Home",
    price: 799,
    quantity: 35,
    lowStockThreshold: 10,
    imageUrl: img("photo-1602143407151-7111542de6e8"),
  },
  {
    name: "Echo Mini Bluetooth Speaker",
    sku: "ELEC-005",
    description:
      "Pocket-sized speaker with rich sound, IPX5 water resistance and 10 hours of playtime.",
    category: "Electronics",
    price: 2799,
    quantity: 3,
    lowStockThreshold: 5,
    imageUrl: img("photo-1608043152269-423dbba4e7e1"),
  },
  {
    name: "ClearView HD Webcam",
    sku: "ELEC-006",
    description:
      "1080p webcam with a built-in privacy shutter, dual microphones and automatic light correction.",
    category: "Electronics",
    price: 3199,
    quantity: 11,
    lowStockThreshold: 4,
    imageUrl: img("photo-1587826080692-f439cd0b70da"),
  },
  {
    name: "Ergo Mesh Office Chair",
    sku: "OFF-001",
    description:
      "Breathable mesh chair with adjustable lumbar support, 3D armrests and smooth-rolling casters.",
    category: "Office",
    price: 8999,
    quantity: 7,
    lowStockThreshold: 3,
    imageUrl: img("photo-1580480055273-228ff5388ef8"),
  },
  {
    name: "PortHub 6-in-1 USB-C Hub",
    sku: "ACC-002",
    description:
      "Aluminium USB-C hub with HDMI, two USB-A ports, SD and microSD readers, and 100W pass-through charging.",
    category: "Accessories",
    price: 2499,
    quantity: 0,
    lowStockThreshold: 4,
    imageUrl: img("photo-1625842268584-8f3296236761"),
  },
  {
    name: "NoteStand Laptop Riser",
    sku: "OFF-002",
    description:
      "Foldable aluminium laptop stand with six height settings and a ventilated design to keep your laptop cool.",
    category: "Office",
    price: 1499,
    quantity: 18,
    lowStockThreshold: 5,
    imageUrl: img("photo-1527864550417-7fd91fc51a46"),
  },
  {
    name: "InkGel Pen Pack (5)",
    sku: "STAT-002",
    description:
      "Pack of five quick-drying gel pens with a comfortable grip, ideal for everyday note-taking.",
    category: "Stationery",
    price: 199,
    quantity: 200,
    lowStockThreshold: 30,
    imageUrl: img("photo-1585336261022-680e295ce3fe"),
  },
];

const orderPlans = [
  { customer: 2, status: "Delivered", daysAgo: 21, items: [[0, 1], [3, 1]] },
  { customer: 2, status: "Confirmed", daysAgo: 9, items: [[7, 2]] },
  { customer: 2, status: "Pending", daysAgo: 1, items: [[5, 3], [13, 2]] },
  { customer: 3, status: "Delivered", daysAgo: 30, items: [[1, 1]] },
  { customer: 3, status: "Processing", daysAgo: 4, items: [[9, 1], [12, 1]] },
  { customer: 3, status: "Cancelled", daysAgo: 12, items: [[10, 1]] },
  { customer: 4, status: "Shipped", daysAgo: 3, items: [[4, 2]] },
  { customer: 4, status: "Delivered", daysAgo: 18, items: [[8, 1], [6, 1]] },
  { customer: 4, status: "Pending", daysAgo: 0, items: [[11, 1]] },
  { customer: 2, status: "Delivered", daysAgo: 45, items: [[3, 2]] },
];

const seed = async () => {
  await connectDB();

  console.log("Clearing existing data...");
  await Promise.all([User.deleteMany(), Product.deleteMany(), Order.deleteMany()]);

  console.log("Creating users...");
  const createdUsers = await User.create(users);

  console.log("Creating products...");
  const createdProducts = await Product.create(products);

  // Give the main demo customer a few saved products so the wishlist page is
  // not empty on a fresh seed.
  const demoWishlist = [
    createdProducts[0]._id,
    createdProducts[4]._id,
    createdProducts[7]._id,
  ];
  await User.updateOne(
    { _id: createdUsers[2]._id },
    { $set: { wishlist: demoWishlist } }
  );

  console.log("Creating orders...");
  for (const plan of orderPlans) {
    const orderItems = plan.items.map(([productIndex, quantity]) => {
      const product = createdProducts[productIndex];
      return {
        product: product._id,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitPrice: product.price,
      };
    });

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );

    const isCancelled = plan.status === "Cancelled";
    const order = await Order.create({
      customer: createdUsers[plan.customer]._id,
      items: orderItems,
      totalAmount,
      status: plan.status,
      // Demo orders are historical, so they are shown as already paid.
      paymentStatus: isCancelled ? "Refunded" : "Paid",
    });

    // Backdate orders so the dashboard, reports and tables look realistic.
    // Mongoose treats createdAt as immutable, so use the native collection to
    // write the historical timestamp directly.
    const date = new Date();
    date.setDate(date.getDate() - plan.daysAgo);
    await Order.collection.updateOne(
      { _id: order._id },
      {
        $set: {
          createdAt: date,
          updatedAt: date,
          paidAt: isCancelled ? null : date,
          refundedAt: isCancelled ? date : null,
        },
      }
    );
  }

  console.log("\nSeed complete.");
  console.log(`  Users: ${createdUsers.length}`);
  console.log(`  Products: ${createdProducts.length}`);
  console.log(`  Orders: ${orderPlans.length}`);
  console.log(`  Wishlist items for Priya: ${demoWishlist.length}`);
  console.log("\nDemo accounts");
  console.log("  Admin:    admin@stockflow.com / Admin@123");
  console.log("  Staff:    staff@stockflow.com / Staff@123");
  console.log("  Customer: priya@example.com / Customer@123");
  console.log("  Customer: arjun@example.com / Customer@123");
  console.log("  Customer: neha@example.com  / Customer@123");

  await mongoose.connection.close();
};

seed().catch(async (error) => {
  console.error("Seed failed:", error);
  await mongoose.connection.close();
  process.exit(1);
});
