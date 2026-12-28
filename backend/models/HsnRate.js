const mongoose = require("mongoose");

const hsnRateSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    gstRate: { type: Number, required: true, min: 0, max: 100 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("HsnRate", hsnRateSchema);