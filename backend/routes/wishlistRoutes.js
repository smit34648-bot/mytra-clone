const express = require("express");
const WishlistItem = require("../models/WishlistItem");
const { protect } = require("../middleware/auth");
const { findProductByIdentifier } = require("./productRoutes");

const router = express.Router();

const getWishlistPayload = async (userId) => {
  const items = await WishlistItem.find({ user: userId })
    .populate("product")
    .sort({ createdAt: -1 });

  return {
    items: items.filter((item) => item.product),
  };
};

const addProductToWishlist = async (req, res) => {
  try {
    const productId = req.params.productId || req.body.productId;
    const product = await findProductByIdentifier(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await WishlistItem.findOneAndUpdate(
      { user: req.user._id, product: product._id },
      { user: req.user._id, product: product._id },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json(await getWishlistPayload(req.user._id));
  } catch (error) {
    res.status(400).json({ message: "Failed to add wishlist item", error: error.message });
  }
};

router.use(protect);

router.get("/", async (req, res) => {
  try {
    res.json(await getWishlistPayload(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch wishlist", error: error.message });
  }
});

router.post("/", addProductToWishlist);
router.post("/:productId", addProductToWishlist);

router.delete("/:productId", async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.productId);
    const productId = product?._id || req.params.productId;

    await WishlistItem.findOneAndDelete({
      user: req.user._id,
      product: productId,
    });

    res.json(await getWishlistPayload(req.user._id));
  } catch (error) {
    res.status(500).json({ message: "Failed to remove wishlist item", error: error.message });
  }
});

module.exports = { router, getWishlistPayload };
