require("dotenv").config();
const mongoose = require("mongoose");
const HsnRate = require("../models/HsnRate");

// IMPORTANT: these rows only show the format.
// Fill code, description and rate from the official CBIC rate schedule (cbic-gst.gov.in)
// and re-check them whenever the GST Council revises rates.
const rates = [
  { code: "1006", description: "Rice", gstRate: 5 },
  { code: "3926", description: "Other articles of plastics", gstRate: 18 },
  // add more rows here after verifying on the official site
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  for (const r of rates)
    await HsnRate.updateOne({ code: r.code }, r, { upsert: true });
  console.log(`Seeded ${rates.length} HSN rates`);
  process.exit(0);
})();