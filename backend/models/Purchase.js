const mongoose = require("mongoose");

const purchaseItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: String,
    qty: { type: Number, required: true, min: 1 },
    costPrice: { type: Number, required: true, min: 0 },
    total: Number,
  },
  { _id: false }
);

const purchaseSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
    supplierName: String,
    billNumber: { type: String, trim: true },
    date: { type: Date, default: Date.now },
    items: [purchaseItemSchema],
    totalAmount: Number,
    paidAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ["pending", "partial", "paid"], default: "pending" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Purchase", purchaseSchema);