const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const userRoutes = require("./routes/Userroutes");
const { router: productRoutes } = require("./routes/productRoutes");
const { router: cartRoutes } = require("./routes/cartRoutes");
const { router: wishlistRoutes } = require("./routes/wishlistRoutes");
const orderRoutes = require("./routes/orderRoutes");
const { router: activityRoutes } = require("./routes/activityRoutes");
const Product = require("./models/Product");
const seedProducts = require("./data/seedProducts");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "*",
  credentials: true,
}));


app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", process.env.CLIENT_ORIGIN || "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Mytra backend working" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState });
});

app.use("/api/users", userRoutes);
app.use("/api/v1/user", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/activity", activityRoutes);

// Keep API clients from receiving Express's HTML default 404 page.
app.use("/api", (req, res) => {
  res.status(404).json({ message: "API endpoint not found" });
});

const seedProductsIfNeeded = async () => {
  const count = await Product.countDocuments();

  if (count === 0) {
    await Product.insertMany(seedProducts);
    console.log("Seeded default products");
  }
};

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is required in .env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");

    await seedProductsIfNeeded();

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
