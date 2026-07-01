const express = require("express");
const CartItem = require("../models/CartItem");
const { protect } = require("../middleware/auth");
const { findProductByIdentifier } = require("./productRoutes");

const router = express.Router();

const getCartPayload = async (userId) => {
  const items = await CartItem.find({ user: userId })
    .populate("product")
    .sort({ updatedAt: -1 });

  const activeItems = items.filter((item) => item.product);
  const subtotal = activeItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const delivery = subtotal > 0 && subtotal < 999 ? 99 : 0;

  return {
    items: activeItems,
    summary: {
      subtotal,
      delivery,
      total: subtotal + delivery,
      count: activeItems.reduce((sum, item) => sum + item.quantity, 0),
    },
  };
};

router.use(protect);

router.get("/", async (req, res) => {
  try {
    res.json(await getCartPayload(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch cart", error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { productId, size, quantity = 1 } = req.body;
    const product = await findProductByIdentifier(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (!size || !product.sizes.includes(size)) {
      return res.status(400).json({ message: "Please select a valid size" });
    }

    const existingItem = await CartItem.findOne({
      user: req.user._id,
      product: product._id,
      size,
    });

    if (existingItem) {
      existingItem.quantity += Number(quantity);
      await existingItem.save();
    } else {
      await CartItem.create({
        user: req.user._id,
        product: product._id,
        size,
        quantity,
      });
    }

    res.status(201).json(await getCartPayload(req.user._id));
  } catch (error) {
    res.status(400).json({ message: "Failed to add item to cart", error: error.message });
  }
});

router.put("/:itemId", async (req, res) => {
  try {
    const quantity = Number(req.body.quantity);

    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1" });
    }

    const item = await CartItem.findOneAndUpdate(
      { _id: req.params.itemId, user: req.user._id },
      { quantity },
      { new: true, runValidators: true }
    );

    if (!item) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    res.json(await getCartPayload(req.user._id));
  } catch (error) {
    res.status(400).json({ message: "Failed to update cart item", error: error.message });
  }
});

router.delete("/:itemId", async (req, res) => {
  try {
    const item = await CartItem.findOneAndDelete({
      _id: req.params.itemId,
      user: req.user._id,
    });

    if (!item) {
      return res.status(404).json({ message: "Cart item not found" });
    }

    res.json(await getCartPayload(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Failed to remove cart item", error: error.message });
  }
});

router.delete("/", async (req, res) => {
  try {
    await CartItem.deleteMany({ user: req.user._id });
    res.json(await getCartPayload(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Failed to clear cart", error: error.message });
  }
});

module.exports = { router, getCartPayload };
