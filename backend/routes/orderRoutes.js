const express = require("express");
const CartItem = require("../models/CartItem");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { runTransaction } = require("./cartRoutes");
const { protect } = require("../middleware/auth");

const router = express.Router();

const makeOrderNumber = () => {
  const stamp = Date.now().toString().slice(-8);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ORD${stamp}${random}`;
};

router.use(protect);

router.get("/", async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch order", error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { shippingAddress, paymentMethod } = req.body;
    if (
      !shippingAddress?.name ||
      !shippingAddress?.address ||
      !shippingAddress?.city ||
      !shippingAddress?.state ||
      !shippingAddress?.zipcode ||
      !shippingAddress?.country
    ) {
      return res.status(400).json({ message: "Complete shipping address is required" });
    }

    const order = await runTransaction(async (session) => {
      const cartItems = await CartItem.find({ user: req.user._id }).populate("product").session(session);
      const activeItems = cartItems.filter((item) => item.product);
      if (!activeItems.length) throw new Error("Your cart is empty");

      const priceChanges = activeItems.filter((item) => item.unitPrice !== item.product.price);
      if (priceChanges.length) {
        throw new Error("Prices changed. Review your bag before placing the order.");
      }

      for (const item of activeItems) {
        const result = await Product.updateOne(
          { _id: item.product._id, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session }
        );
        if (result.modifiedCount !== 1) {
          throw new Error(`${item.product.name} is no longer available in the requested quantity.`);
        }
      }

      const subtotal = activeItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const delivery = subtotal > 0 && subtotal < 999 ? 99 : 0;
      const [createdOrder] = await Order.create([{
        user: req.user._id,
        orderNumber: makeOrderNumber(),
        items: activeItems.map((item) => ({ product: item.product._id, name: item.product.name, brand: item.product.brand, image: item.product.images[0], size: item.size, price: item.product.price, quantity: item.quantity })),
        shippingAddress,
        paymentMethod: { type: paymentMethod?.type || "Card", label: paymentMethod?.label || "Card payment", last4: paymentMethod?.last4 || "" },
        subtotal, delivery, total: subtotal + delivery,
        tracking: [{ status: "Order Confirmed", location: "Online", timestamp: new Date() }, { status: "Processing", location: "Warehouse", timestamp: new Date() }],
      }], { session });

      await CartItem.deleteMany({ user: req.user._id }, { session });
      return createdOrder;
    });

    res.status(201).json(order);
  } catch (error) {
    res.status(409).json({ message: error.message || "Failed to place order" });
  }
});

module.exports = router;
