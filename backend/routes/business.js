const express = require("express");
const Business = require("../models/Business");
const auth = require("../middleware/auth");

const router = express.Router();

// Get business profile
router.get("/", auth, async (req, res) => {
  const business = await Business.findOne({ owner: req.user.id });
  res.json(business);
});

// Create or update business profile
router.put("/", auth, async (req, res) => {
  try {
    const { name, gstin, address, state, phone, upiId } = req.body;
    if (!name || !state)
      return res.status(400).json({ message: "Name and state are required" });

    const business = await Business.findOneAndUpdate(
      { owner: req.user.id },
      { name, gstin, address, state, phone, upiId },
      { new: true, upsert: true, runValidators: true }
    );
    res.json(business);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;