const express = require("express");
const Invoice = require("../models/Invoice");
const Customer = require("../models/Customer");
const Product = require("../models/Product");
const Business = require("../models/Business");
const auth = require("../middleware/auth");

const router = express.Router();

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const sameState = (a, b) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

// Next invoice number like INV-0001
const nextInvoiceNumber = async (owner) => {
  const count = await Invoice.countDocuments({ owner });
  return "INV-" + String(count + 1).padStart(4, "0");
};

// Create invoice
// Body: { customerId, items: [{ productId, qty, discount }], paidAmount }
router.post("/", auth, async (req, res) => {
  try {
    const { customerId, items, paidAmount = 0 } = req.body;
    if (!customerId || !Array.isArray(items) || items.length === 0)
      return res.status(400).json({ message: "Customer and items are required" });

    const business = await Business.findOne({ owner: req.user.id });
    if (!business)
      return res.status(400).json({ message: "Create your business profile first" });

    const customer = await Customer.findOne({ _id: customerId, owner: req.user.id });
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    // CGST + SGST for same state, IGST for different state
    const isInterState = !sameState(business.state, customer.state);

    const lines = [];
    for (const item of items) {
      const qty = Number(item.qty);
      const discount = Number(item.discount || 0);
      if (!item.productId || !qty || qty < 1)
        return res.status(400).json({ message: "Each item needs productId and qty" });
      if (discount < 0 || discount > 100)
        return res.status(400).json({ message: "Discount must be between 0 and 100" });

      const product = await Product.findOne({ _id: item.productId, owner: req.user.id });
      if (!product)
        return res.status(404).json({ message: "Product not found: " + item.productId });
      if (product.stock < qty)
        return res.status(400).json({
          message: `Not enough stock for ${product.name} (available: ${product.stock})`,
        });

      const taxableValue = round2(qty * product.price * (1 - discount / 100));
      const tax = round2((taxableValue * product.gstRate) / 100);

      const line = {
        product: product._id,
        name: product.name,
        hsnCode: product.hsnCode,
        unit: product.unit,
        qty,
        price: product.price,
        discount,
        gstRate: product.gstRate,
        taxableValue,
        cgst: 0,
        sgst: 0,
        igst: 0,
      };
      if (isInterState) line.igst = tax;
      else {
        line.cgst = round2(tax / 2);
        line.sgst = round2(tax / 2);
      }
      line.total = round2(taxableValue + line.cgst + line.sgst + line.igst);
      lines.push(line);
    }

    const sum = (key) => round2(lines.reduce((s, l) => s + l[key], 0));
    const subtotal = sum("taxableValue");
    const totalCgst = sum("cgst");
    const totalSgst = sum("sgst");
    const totalIgst = sum("igst");
    const totalTax = round2(totalCgst + totalSgst + totalIgst);
    const grandTotal = round2(subtotal + totalTax);

    const paid = Number(paidAmount);
    if (paid < 0 || paid > grandTotal)
      return res.status(400).json({ message: "Invalid paid amount" });
    const paymentStatus =
      paid === 0 ? "pending" : paid >= grandTotal ? "paid" : "partial";

    const invoice = await Invoice.create({
      owner: req.user.id,
      invoiceNumber: await nextInvoiceNumber(req.user.id),
      customer: customer._id,
      customerName: customer.name,
      customerGstin: customer.gstin,
      customerState: customer.state,
      businessState: business.state,
      isInterState,
      items: lines,
      subtotal,
      totalCgst,
      totalSgst,
      totalIgst,
      totalTax,
      grandTotal,
      paidAmount: paid,
      paymentStatus,
    });

    // Reduce stock after invoice is saved
    for (const l of lines)
      await Product.updateOne({ _id: l.product }, { $inc: { stock: -l.qty } });

    res.status(201).json(invoice);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// List invoices (optional: ?status=pending)
router.get("/", auth, async (req, res) => {
  const filter = { owner: req.user.id };
  if (req.query.status) filter.paymentStatus = req.query.status;
  const invoices = await Invoice.find(filter).sort({ createdAt: -1 });
  res.json(invoices);
});

// Get one invoice
router.get("/:id", auth, async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ _id: req.params.id, owner: req.user.id });
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });
    res.json(invoice);
  } catch (err) {
    res.status(400).json({ message: "Invalid invoice id" });
  }
});

module.exports = router;