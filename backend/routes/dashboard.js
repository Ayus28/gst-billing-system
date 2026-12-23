const express = require("express");
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const Product = require("../models/Product");
const Customer = require("../models/Customer");
const auth = require("../middleware/auth");

const router = express.Router();

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

router.get("/", auth, async (req, res) => {
  try {
    const owner = new mongoose.Types.ObjectId(req.user.id);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startOfMonth = new Date(startOfDay.getFullYear(), startOfDay.getMonth(), 1);

    const salesSince = async (from) => {
      const r = await Invoice.aggregate([
        { $match: { owner, date: { $gte: from } } },
        { $group: { _id: null, total: { $sum: "$grandTotal" }, count: { $sum: 1 } } },
      ]);
      return { total: round2(r[0]?.total || 0), count: r[0]?.count || 0 };
    };

    const pending = await Invoice.aggregate([
      { $match: { owner, paymentStatus: { $ne: "paid" } } },
      {
        $group: {
          _id: null,
          amount: { $sum: { $subtract: ["$grandTotal", "$paidAmount"] } },
          count: { $sum: 1 },
        },
      },
    ]);

    const topProducts = await Invoice.aggregate([
      { $match: { owner } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.name",
          qtySold: { $sum: "$items.qty" },
          revenue: { $sum: "$items.taxableValue" },
        },
      },
      { $sort: { qtySold: -1 } },
      { $limit: 5 },
    ]);

    const [today, month, lowStockCount, totalProducts, totalCustomers] =
      await Promise.all([
        salesSince(startOfDay),
        salesSince(startOfMonth),
        Product.countDocuments({
          owner: req.user.id,
          $expr: { $lte: ["$stock", "$lowStockLimit"] },
        }),
        Product.countDocuments({ owner: req.user.id }),
        Customer.countDocuments({ owner: req.user.id }),
      ]);

    res.json({
      todaySales: today.total,
      todayInvoices: today.count,
      monthSales: month.total,
      monthInvoices: month.count,
      pendingAmount: round2(pending[0]?.amount || 0),
      pendingInvoices: pending[0]?.count || 0,
      lowStockCount,
      totalProducts,
      totalCustomers,
      topProducts: topProducts.map((p) => ({
        name: p._id,
        qtySold: p.qtySold,
        revenue: round2(p.revenue),
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;