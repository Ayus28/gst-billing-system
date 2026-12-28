const express = require("express");
const HsnRate = require("../models/HsnRate");
const auth = require("../middleware/auth");

const router = express.Router();

// Lookup rate for an HSN code. Tries the full code, then shorter prefixes (8, 6, 4 digits)
router.get("/lookup/:code", auth, async (req, res) => {
  try {
    const code = req.params.code.replace(/\D/g, "");
    if (code.length < 4)
      return res.status(400).json({ message: "HSN must be at least 4 digits" });

    for (const len of [8, 6, 4]) {
      if (code.length < len) continue;
      const found = await HsnRate.findOne({ code: code.slice(0, len) });
      if (found)
        return res.json({
          code: found.code,
          description: found.description,
          gstRate: found.gstRate,
        });
    }
    res.status(404).json({ message: "HSN not found. Enter the GST rate manually." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;