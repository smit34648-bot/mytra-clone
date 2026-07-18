const mongoose = require("mongoose");

const savedCartItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    size: { type: String, required: true },
    color: { type: String, default: "" },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

savedCartItemSchema.index({ user: 1, product: 1, size: 1, color: 1 }, { unique: true });

module.exports = mongoose.models.SavedCartItem || mongoose.model("SavedCartItem", savedCartItemSchema);
