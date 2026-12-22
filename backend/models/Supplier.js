const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    gstin: { type: String, trim: true, uppercase: true },
    address: { type: String, trim: true },
    state: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Supplier", supplierSchema);