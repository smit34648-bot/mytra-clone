const express = require("express");
const mongoose = require("mongoose");
const CartItem = require("../models/CartItem");
const SavedCartItem = require("../models/SavedCartItem");
const { protect } = require("../middleware/auth");
const { findProductByIdentifier } = require("./productRoutes");

const router = express.Router();

const serializeItem = (item) => ({
  ...item.toObject(),
  priceChanged: item.unitPrice !== item.product.price,
  unavailable: item.product.stock < item.quantity,
});

const getCartPayload = async (userId) => {
  const [cartItems, savedItems] = await Promise.all([
    CartItem.find({ user: userId }).populate("product").sort({ updatedAt: -1 }),
    SavedCartItem.find({ user: userId }).populate("product").sort({ updatedAt: -1 }),
  ]);
  const activeItems = cartItems.filter((item) => item.product).map(serializeItem);
  const savedForLater = savedItems.filter((item) => item.product).map(serializeItem);
  const issues = activeItems.flatMap((item) => {
    const messages = [];
    if (item.priceChanged) messages.push({ itemId: String(item._id), type: "price_changed", message: `${item.product.name} is now Rs. ${item.product.price}.` });
    if (item.unavailable) messages.push({ itemId: String(item._id), type: "unavailable", message: `${item.product.name} has insufficient stock.` });
    return messages;
  });
  const subtotal = activeItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const delivery = subtotal > 0 && subtotal < 999 ? 99 : 0;

  return { items: activeItems, savedForLater, issues, summary: { subtotal, delivery, total: subtotal + delivery, count: activeItems.reduce((sum, item) => sum + item.quantity, 0) } };
};

const normalizeVariant = (product, body) => {
  const size = body.size;
  const color = body.color || "";
  if (!size || !product.sizes.includes(size)) throw new Error("Please select a valid size");
  if (product.colors?.length && !product.colors.includes(color)) throw new Error("Please select a valid color");
  return { size, color };
};

const incrementItem = async (Model, data, session) => {
  const filter = { user: data.user, product: data.product, size: data.size, color: data.color };
  try {
    await Model.findOneAndUpdate(filter, { $setOnInsert: data, $inc: { quantity: data.quantity } }, { upsert: true, new: true, setDefaultsOnInsert: true, session });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    await Model.findOneAndUpdate(filter, { $inc: { quantity: data.quantity } }, { new: true, session });
  }
};

const runTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } finally { await session.endSession(); }
};

router.use(protect);

router.get("/", async (req, res) => {
  try { res.json(await getCartPayload(req.user._id)); }
  catch (error) { res.status(500).json({ message: "Failed to fetch cart", error: error.message }); }
});

router.post("/validate", async (req, res) => {
  try {
    const payload = await getCartPayload(req.user._id);
    res.json({ ...payload, valid: payload.items.length > 0 && payload.issues.length === 0 });
  } catch (error) { res.status(500).json({ message: "Failed to validate cart", error: error.message }); }
});

router.post("/accept-price-changes", async (req, res) => {
  try {
    const items = await CartItem.find({ user: req.user._id }).populate("product");
    const changes = items
      .filter((item) => item.product && item.unitPrice !== item.product.price)
      .map((item) => ({ updateOne: { filter: { _id: item._id }, update: { $set: { unitPrice: item.product.price } } } }));
    if (changes.length) await CartItem.bulkWrite(changes);
    res.json(await getCartPayload(req.user._id));
  } catch (error) { res.status(500).json({ message: "Failed to accept price changes", error: error.message }); }
});

router.post("/", async (req, res) => {
  try {
    const quantity = Number(req.body.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: "Quantity must be at least 1" });
    const product = await findProductByIdentifier(req.body.productId);
    if (!product) return res.status(404).json({ message: "Product not found" });
    const variant = normalizeVariant(product, req.body);
    if (product.stock < quantity) return res.status(409).json({ message: "Requested quantity is unavailable" });
    await incrementItem(CartItem, { user: req.user._id, product: product._id, ...variant, quantity, unitPrice: product.price });
    res.status(201).json(await getCartPayload(req.user._id));
  } catch (error) { res.status(400).json({ message: "Failed to add item to cart", error: error.message }); }
});

router.put("/:itemId", async (req, res) => {
  try {
    const quantity = Number(req.body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: "Quantity must be at least 1" });
    const item = await CartItem.findOneAndUpdate({ _id: req.params.itemId, user: req.user._id }, { quantity }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: "Cart item not found" });
    res.json(await getCartPayload(req.user._id));
  } catch (error) { res.status(400).json({ message: "Failed to update cart", error: error.message }); }
});

const moveItem = (sourceModel, destinationModel) => async (req, res) => {
  try {
    await runTransaction(async (session) => {
      const item = await sourceModel.findOne({ _id: req.params.itemId, user: req.user._id }).session(session);
      if (!item) throw new Error("Cart item not found");
      await incrementItem(destinationModel, { user: item.user, product: item.product, size: item.size, color: item.color, quantity: item.quantity, unitPrice: item.unitPrice }, session);
      await item.deleteOne({ session });
    });
    res.json(await getCartPayload(req.user._id));
  } catch (error) { res.status(400).json({ message: `Failed to move item`, error: error.message }); }
};

router.post("/:itemId/save", moveItem(CartItem, SavedCartItem));
router.post("/saved/:itemId/move-to-cart", moveItem(SavedCartItem, CartItem));

router.delete("/:itemId", async (req, res) => {
  try {
    const item = await CartItem.findOneAndDelete({ _id: req.params.itemId, user: req.user._id });
    if (!item) return res.status(404).json({ message: "Cart item not found" });
    res.json(await getCartPayload(req.user._id));
  } catch (error) { res.status(500).json({ message: "Failed to remove item", error: error.message }); }
});

router.delete("/saved/:itemId", async (req, res) => {
  try {
    await SavedCartItem.findOneAndDelete({ _id: req.params.itemId, user: req.user._id });
    res.json(await getCartPayload(req.user._id));
  } catch (error) { res.status(500).json({ message: "Failed to remove saved item", error: error.message }); }
});

router.delete("/", async (req, res) => {
  try { await CartItem.deleteMany({ user: req.user._id }); res.json(await getCartPayload(req.user._id)); }
  catch (error) { res.status(500).json({ message: "Failed to clear cart", error: error.message }); }
});

module.exports = { router, getCartPayload, runTransaction };
