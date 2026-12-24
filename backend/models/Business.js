const mongoose = require("mongoose");

const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    name: { type: String, required: true, trim: true },
    gstin: { type: String, trim: true, uppercase: true },
    address: { type: String, trim: true },
    state: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    upiId: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Business", businessSchema);