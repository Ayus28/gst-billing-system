const express = require("express");
const Customer = require("../models/Customer");
const auth = require("../middleware/auth");

const router = express.Router();

// Get all customers (optional search: ?search=name)
router.get("/", auth, async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.search)
    filter.name = { $regex: req.query.search, $options: "i" };
  const customers = await Customer.find(filter).sort({ createdAt: -1 });
  res.json(customers);
});

// Create customer
router.post("/", auth, async (req, res) => {
  try {
    const { name, state } = req.body;
    if (!name || !state)
      return res.status(400).json({ message: "Name and state are required" });
    const customer = await Customer.create({ ...req.body, owner: req.user.id });
    res.status(201).json(customer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update customer
router.put("/:id", auth, async (req, res) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!customer)
      return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Delete customer
router.delete("/:id", auth, async (req, res) => {
  try {
    const customer = await Customer.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });
    if (!customer)
      return res.status(404).json({ message: "Customer not found" });
    res.json({ message: "Customer deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;