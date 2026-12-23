const express = require("express");
const Payment = require("../models/Payment");
const Invoice = require("../models/Invoice");
const auth = require("../middleware/auth");

const router = express.Router();

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Record a payment against an invoice
// Body: { invoiceId, amount, method, note }
router.post("/", auth, async (req, res) => {
  try {
    const { invoiceId, method, note } = req.body;
    const amount = Number(req.body.amount);

    if (!invoiceId || !amount || amount <= 0)
      return res.status(400).json({ message: "Invoice and a valid amount are required" });

    const invoice = await Invoice.findOne({ _id: invoiceId, owner: req.user.id });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const balance = round2(invoice.grandTotal - invoice.paidAmount);
    if (balance <= 0)
      return res.status(400).json({ message: "Invoice is already fully paid" });
    if (amount > balance)
      return res.status(400).json({ message: `Amount exceeds balance due (${balance})` });

    const payment = await Payment.create({
      owner: req.user.id,
      invoice: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      customerName: invoice.customerName,
      amount,
      method,
      note,
    });

    invoice.paidAmount = round2(invoice.paidAmount + amount);
    invoice.paymentStatus =
      invoice.paidAmount >= invoice.grandTotal ? "paid" : "partial";
    await invoice.save();

    res.status(201).json({
      payment,
      invoice: {
        invoiceNumber: invoice.invoiceNumber,
        grandTotal: invoice.grandTotal,
        paidAmount: invoice.paidAmount,
        balance: round2(invoice.grandTotal - invoice.paidAmount),
        paymentStatus: invoice.paymentStatus,
      },
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// List payments (optional: ?invoiceId=...)
router.get("/", auth, async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.invoiceId) filter.invoice = req.query.invoiceId;
  const payments = await Payment.find(filter).sort({ createdAt: -1 });
  res.json(payments);
});

module.exports = router;