const express = require("express");
const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const Invoice = require("../models/Invoice");
const auth = require("../middleware/auth");

const router = express.Router();

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Build date range from ?month=YYYY-MM (defaults to current month)
const getRange = (month) => {
  const now = new Date();
  let year = now.getFullYear();
  let m = now.getMonth();
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    year = Number(month.slice(0, 4));
    m = Number(month.slice(5, 7)) - 1;
  }
  return { from: new Date(year, m, 1), to: new Date(year, m + 1, 1) };
};

// Monthly sales report: GET /api/reports/sales?month=2026-12
router.get("/sales", auth, async (req, res) => {
  try {
    const { from, to } = getRange(req.query.month);
    const owner = new mongoose.Types.ObjectId(req.user.id);

    const daily = await Invoice.aggregate([
      { $match: { owner, date: { $gte: from, $lt: to } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$date" } },
          invoices: { $sum: 1 },
          sales: { $sum: "$grandTotal" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const totals = await Invoice.aggregate([
      { $match: { owner, date: { $gte: from, $lt: to } } },
      {
        $group: {
          _id: null,
          invoices: { $sum: 1 },
          sales: { $sum: "$grandTotal" },
          paid: { $sum: "$paidAmount" },
        },
      },
    ]);

    const t = totals[0] || { invoices: 0, sales: 0, paid: 0 };
    res.json({
      from,
      to,
      totalInvoices: t.invoices,
      totalSales: round2(t.sales),
      totalPaid: round2(t.paid),
      totalPending: round2(t.sales - t.paid),
      daily: daily.map((d) => ({
        date: d._id,
        invoices: d.invoices,
        sales: round2(d.sales),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GST summary: GET /api/reports/gst?month=2026-12
router.get("/gst", auth, async (req, res) => {
  try {
    const { from, to } = getRange(req.query.month);
    const owner = new mongoose.Types.ObjectId(req.user.id);

    const byRate = await Invoice.aggregate([
      { $match: { owner, date: { $gte: from, $lt: to } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.gstRate",
          taxableValue: { $sum: "$items.taxableValue" },
          cgst: { $sum: "$items.cgst" },
          sgst: { $sum: "$items.sgst" },
          igst: { $sum: "$items.igst" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const rows = byRate.map((r) => ({
      gstRate: r._id,
      taxableValue: round2(r.taxableValue),
      cgst: round2(r.cgst),
      sgst: round2(r.sgst),
      igst: round2(r.igst),
      totalTax: round2(r.cgst + r.sgst + r.igst),
    }));

    const sum = (k) => round2(rows.reduce((s, r) => s + r[k], 0));
    res.json({
      from,
      to,
      rows,
      totals: {
        taxableValue: sum("taxableValue"),
        cgst: sum("cgst"),
        sgst: sum("sgst"),
        igst: sum("igst"),
        totalTax: sum("totalTax"),
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Excel export of invoices: GET /api/reports/export?month=2026-12
router.get("/export", auth, async (req, res) => {
  try {
    const { from, to } = getRange(req.query.month);
    const invoices = await Invoice.find({
      owner: req.user.id,
      date: { $gte: from, $lt: to },
    }).sort({ date: 1 });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Sales");
    ws.columns = [
      { header: "Invoice No", key: "no", width: 14 },
      { header: "Date", key: "date", width: 14 },
      { header: "Customer", key: "customer", width: 24 },
      { header: "Customer GSTIN", key: "gstin", width: 20 },
      { header: "Taxable Value", key: "taxable", width: 15 },
      { header: "CGST", key: "cgst", width: 10 },
      { header: "SGST", key: "sgst", width: 10 },
      { header: "IGST", key: "igst", width: 10 },
      { header: "Grand Total", key: "total", width: 14 },
      { header: "Paid", key: "paid", width: 12 },
      { header: "Status", key: "status", width: 10 },
    ];
    ws.getRow(1).font = { bold: true };

    for (const inv of invoices) {
      ws.addRow({
        no: inv.invoiceNumber,
        date: new Date(inv.date).toLocaleDateString("en-IN"),
        customer: inv.customerName,
        gstin: inv.customerGstin || "",
        taxable: inv.subtotal,
        cgst: inv.totalCgst,
        sgst: inv.totalSgst,
        igst: inv.totalIgst,
        total: inv.grandTotal,
        paid: inv.paidAmount,
        status: inv.paymentStatus,
      });
    }

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader("Content-Disposition", "attachment; filename=sales-report.xlsx");
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ message: err.message });
  }
});

module.exports = router;