const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: String,
    hsnCode: String,
    unit: String,
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true },
    discount: { type: Number, default: 0 }, // percent
    gstRate: { type: Number, required: true },
    taxableValue: Number,
    cgst: { type: Number, default: 0 },
    sgst: { type: Number, default: 0 },
    igst: { type: Number, default: 0 },
    total: Number,
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    invoiceNumber: { type: String, required: true },
    date: { type: Date, default: Date.now },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    customerName: String,
    customerGstin: String,
    customerState: String,
    businessState: String,
    isInterState: Boolean,
    items: [itemSchema],
    subtotal: Number,
    totalCgst: Number,
    totalSgst: Number,
    totalIgst: Number,
    totalTax: Number,
    grandTotal: Number,
    paidAmount: { type: Number, default: 0 },
    paymentStatus: { type: String, enum: ["pending", "partial", "paid"], default: "pending" },
  },
  { timestamps: true }
);

invoiceSchema.index({ owner: 1, invoiceNumber: 1 }, { unique: true });

module.exports = mongoose.model("Invoice", invoiceSchema);