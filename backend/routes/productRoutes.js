const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const { protect, requireAdmin } = require("../middleware/auth");

const router = express.Router();

const buildProductQuery = ({ search, category, subcategory, featured }) => {
  const query = {};

  if (search) {
    const searchRegex = new RegExp(search, "i");
    query.$or = [
      { name: searchRegex },
      { brand: searchRegex },
      { category: searchRegex },
      { subcategory: searchRegex },
    ];
  }

  if (category) {
    query.category = new RegExp(`^${category}$`, "i");
  }

  if (subcategory) {
    query.subcategory = new RegExp(`^${subcategory}$`, "i");
  }

  if (featured === "true") {
    query.featured = true;
  }

  return query;
};

const findProductByIdentifier = async (identifier) => {
  if (mongoose.isValidObjectId(identifier)) {
    return Product.findById(identifier);
  }

  const legacyId = Number(identifier);
  if (!Number.isNaN(legacyId)) {
    return Product.findOne({ legacyId });
  }

  return null;
};

router.get("/categories", async (req, res) => {
  try {
    const products = await Product.find({}).sort({ category: 1, subcategory: 1 });
    const categoryMap = new Map();

    products.forEach((product) => {
      if (!categoryMap.has(product.category)) {
        categoryMap.set(product.category, {
          id: product.category.toLowerCase(),
          name: product.category,
          image: product.images[0],
          subcategories: new Set(),
          productCount: 0,
        });
      }

      const category = categoryMap.get(product.category);
      category.subcategories.add(product.subcategory);
      category.productCount += 1;
    });

    const categories = Array.from(categoryMap.values()).map((category) => ({
      ...category,
      subcategories: Array.from(category.subcategories),
    }));

    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch categories", error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const query = buildProductQuery(req.query);
    const products = await Product.find(query).sort({ featured: -1, createdAt: -1 });

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products", error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch product", error: error.message });
  }
});

router.post("/", protect, requireAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ message: "Failed to create product", error: error.message });
  }
});

router.put("/:id", protect, requireAdmin, async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    Object.assign(product, req.body);
    await product.save();

    res.json(product);
  } catch (error) {
    res.status(400).json({ message: "Failed to update product", error: error.message });
  }
});

router.delete("/:id", protect, requireAdmin, async (req, res) => {
  try {
    const product = await findProductByIdentifier(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    await product.deleteOne();
    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete product", error: error.message });
  }
});

module.exports = { router, findProductByIdentifier };
