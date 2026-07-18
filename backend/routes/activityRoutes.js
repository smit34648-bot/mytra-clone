const express = require("express");
const mongoose = require("mongoose");
const ProductActivity = require("../models/ProductActivity");
const Order = require("../models/Order");
const { protect } = require("../middleware/auth");
const { findProductByIdentifier } = require("./productRoutes");

const router = express.Router();
const MAX_RECENT_PRODUCTS = 20;

const validViewedAt = (value) => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

const trimActivity = async (userId) => {
  const stale = await ProductActivity.find({ user: userId })
    .sort({ viewedAt: -1, _id: -1 })
    .skip(MAX_RECENT_PRODUCTS)
    .select("_id");

  if (stale.length) {
    await ProductActivity.deleteMany({ _id: { $in: stale.map((entry) => entry._id) } });
  }
};

const getActivityPayload = async (userId) => {
  const entries = await ProductActivity.find({ user: userId })
    .populate("product")
    .sort({ viewedAt: -1, _id: -1 })
    .limit(MAX_RECENT_PRODUCTS);
  const recent = entries.filter((entry) => entry.product);

  const orders = await Order.find({ user: userId }).select("items.product");
  const purchased = new Set(
    orders.flatMap((order) => order.items.map((item) => String(item.product)).filter(Boolean))
  );

  return {
    recent,
    continueShopping: recent.filter((entry) => !purchased.has(String(entry.product._id))),
  };
};

const saveView = async (userId, productId, viewedAt) => {
  const filter = { user: userId, product: productId };
  const update = {
    $setOnInsert: { user: userId, product: productId },
    $max: { viewedAt },
  };

  try {
    await ProductActivity.findOneAndUpdate(filter, update, {
      upsert: true, new: true, setDefaultsOnInsert: true,
    });
  } catch (error) {
    // A concurrent first view can race the upsert. The unique compound index
    // wins that race; retrying as an update preserves the newest timestamp.
    if (error?.code !== 11000) throw error;
    await ProductActivity.findOneAndUpdate(filter, { $max: { viewedAt } }, { new: true });
  }
};

router.use(protect);

router.get("/", async (req, res) => {
  try {
    res.json(await getActivityPayload(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch product activity", error: error.message });
  }
});

router.post("/view", async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.body.productId);
    if (!product) return res.status(404).json({ message: "Product not found" });

    await saveView(req.user._id, product._id, validViewedAt(req.body.viewedAt));
    await trimActivity(req.user._id);
    res.json(await getActivityPayload(req.user._id));
  } catch (error) {
    res.status(400).json({ message: "Failed to record product view", error: error.message });
  }
});

router.post("/merge", async (req, res) => {
  try {
    const views = Array.isArray(req.body.views) ? req.body.views.slice(0, MAX_RECENT_PRODUCTS) : [];
    const newestByProduct = new Map();

    views.forEach((view) => {
      if (!view?.productId || !mongoose.isValidObjectId(view.productId)) return;
      const viewedAt = validViewedAt(view.viewedAt);
      const current = newestByProduct.get(view.productId);
      if (!current || viewedAt > current) newestByProduct.set(view.productId, viewedAt);
    });

    for (const [productId, viewedAt] of newestByProduct) {
      const product = await findProductByIdentifier(productId);
      if (product) await saveView(req.user._id, product._id, viewedAt);
    }

    await trimActivity(req.user._id);
    res.json(await getActivityPayload(req.user._id));
  } catch (error) {
    res.status(400).json({ message: "Failed to merge product activity", error: error.message });
  }
});

module.exports = { router, getActivityPayload };
