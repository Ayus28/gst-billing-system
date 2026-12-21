const express = require("express");
const Product = require("../models/Product");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

const router = express.Router();

// Get all products (optional: ?search=name, ?lowStock=true)
router.get("/", auth, async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.search)
    filter.name = { $regex: req.query.search, $options: "i" };

  let products = await Product.find(filter).sort({ createdAt: -1 });

  if (req.query.lowStock === "true")
    products = products.filter((p) => p.stock <= p.lowStockLimit);

  res.json(products);
});

// Create product
router.post("/", auth, async (req, res) => {
  try {
    const { name, price } = req.body;
    if (!name || price === undefined)
      return res.status(400).json({ message: "Name and price are required" });
    const product = await Product.create({ ...req.body, owner: req.user.id });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update product
router.put("/:id", auth, async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete product (admin only)
router.delete("/:id", auth, role("admin"), async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;