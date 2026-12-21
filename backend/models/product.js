const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: true, trim: true },
    hsnCode: { type: String, trim: true },
    unit: { type: String, default: "pcs", trim: true },
    price: { type: Number, required: true, min: 0 },
    gstRate: {
      type: Number,
      enum: [0, 5, 12, 18, 28],
      default: 18,
    },
    stock: { type: Number, default: 0, min: 0 },
    lowStockLimit: { type: Number, default: 5, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Product", productSchema);