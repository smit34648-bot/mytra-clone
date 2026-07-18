const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    legacyId: { type: Number, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    subcategory: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, required: true, min: 0 },
    discount: { type: String, default: "" },
    description: { type: String, default: "" },
    sizes: [{ type: String, required: true }],
    
    images: [{ type: String, required: true }],
    stock: { type: Number, default: 25, min: 0 },
    rating: { type: Number, default: 4.2, min: 0, max: 5 },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Product || mongoose.model("Product", productSchema);
