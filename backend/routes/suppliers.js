const express = require("express");
const Supplier = require("../models/Supplier");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

const router = express.Router();

// Get all suppliers (optional search: ?search=name)
router.get("/", auth, async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.search)
    filter.name = { $regex: req.query.search, $options: "i" };
  const suppliers = await Supplier.find(filter).sort({ createdAt: -1 });
  res.json(suppliers);
});

// Create supplier
router.post("/", auth, async (req, res) => {
  try {
    if (!req.body.name)
      return res.status(400).json({ message: "Name is required" });
    const supplier = await Supplier.create({ ...req.body, owner: req.user.id });
    res.status(201).json(supplier);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update supplier
router.put("/:id", auth, async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!supplier) return res.status(404).json({ message: "Supplier not found" });
    res.json(supplier);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete supplier (admin only)
router.delete("/:id", auth, role("admin"), async (req, res) => {
  try {
    const supplier = await Supplier.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });
    if (!supplier) return res.status(404).json({ message: "Supplier not found" });
    res.json({ message: "Supplier deleted" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;