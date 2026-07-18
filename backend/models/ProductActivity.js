const mongoose = require("mongoose");

// A single row per user/product makes an activity update idempotent, even when
// several devices report the same view at nearly the same time.
const productActivitySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    viewedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

productActivitySchema.index({ user: 1, product: 1 }, { unique: true });
productActivitySchema.index({ user: 1, viewedAt: -1 });

module.exports =
  mongoose.models.ProductActivity || mongoose.model("ProductActivity", productActivitySchema);
