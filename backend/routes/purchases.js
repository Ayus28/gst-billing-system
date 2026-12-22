const express = require("express");
const Purchase = require("../models/Purchase");
const Supplier = require("../models/Supplier");
const Product = require("../models/Product");
const auth = require("../middleware/auth");

const router = express.Router();

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Create purchase and increase stock
// Body: { supplierId, billNumber, items: [{ productId, qty, costPrice }], paidAmount }
router.post("/", auth, async (req, res) => {
  try {
    const { supplierId, billNumber, items, paidAmount = 0 } = req.body;
    if (!supplierId || !Array.isArray(items) || items.length === 0)
      return res.status(400).json({ message: "Supplier and items are required" });

    const supplier = await Supplier.findOne({ _id: supplierId, owner: req.user.id });
    if (!supplier) return res.status(404).json({ message: "Supplier not found" });

    const lines = [];
    for (const item of items) {
      const qty = Number(item.qty);
      const costPrice = Number(item.costPrice);
      if (!item.productId || !qty || qty < 1 || isNaN(costPrice) || costPrice < 0)
        return res
          .status(400)
          .json({ message: "Each item needs productId, qty and costPrice" });

      const product = await Product.findOne({ _id: item.productId, owner: req.user.id });
      if (!product)
        return res.status(404).json({ message: "Product not found: " + item.productId });

      lines.push({
        product: product._id,
        name: product.name,
        qty,
        costPrice,
        total: round2(qty * costPrice),
      });
    }

    const totalAmount = round2(lines.reduce((s, l) => s + l.total, 0));
    const paid = Number(paidAmount);
    if (paid < 0 || paid > totalAmount)
      return res.status(400).json({ message: "Invalid paid amount" });
    const paymentStatus =
      paid === 0 ? "pending" : paid >= totalAmount ? "paid" : "partial";

    const purchase = await Purchase.create({
      owner: req.user.id,
      supplier: supplier._id,
      supplierName: supplier.name,
      billNumber,
      items: lines,
      totalAmount,
      paidAmount: paid,
      paymentStatus,
    });

    // Increase stock after purchase is saved
    for (const l of lines)
      await Product.updateOne({ _id: l.product }, { $inc: { stock: l.qty } });

    res.status(201).json(purchase);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// List purchases (optional: ?status=pending)
router.get("/", auth, async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.status) filter.paymentStatus = req.query.status;
  const purchases = await Purchase.find(filter).sort({ createdAt: -1 });
  res.json(purchases);
});

// Get one purchase
router.get("/:id", auth, async (req, res) => {
  try {
    const purchase = await Purchase.findOne({ _id: req.params.id, owner: req.user.id });
    if (!purchase) return res.status(404).json({ message: "Purchase not found" });
    res.json(purchase);
  } catch (err) {
    res.status(400).json({ message: "Invalid purchase id" });
  }
});

module.exports = router;