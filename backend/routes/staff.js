const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const auth = require("../middleware/auth");
const role = require("../middleware/role");

const router = express.Router();

const ROLES = ["manager", "staff", "accountant"];

// List team members of this business
router.get("/", auth, role("admin"), async (req, res) => {
  const users = await User.find({
    $or: [{ tenant: req.tenant }, { _id: req.tenant }],
  })
    .select("-password")
    .sort({ createdAt: 1 });
  res.json(users);
});

// Add a team member
router.post("/", auth, role("admin"), async (req, res) => {
  try {
    const { name, email, password, role: userRole } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email and password are required" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (!ROLES.includes(userRole))
      return res.status(400).json({ message: "Invalid role" });

    const exists = await User.findOne({ email });
    if (exists)
      return res.status(400).json({ message: "Email is already registered" });

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: userRole,
      tenant: req.tenant,
    });
    res.status(201).json({ id: user._id, name, email, role: userRole });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Remove a team member
router.delete("/:id", auth, role("admin"), async (req, res) => {
  try {
    if (req.params.id === req.user.id)
      return res.status(400).json({ message: "You cannot remove yourself" });
    const user = await User.findOneAndDelete({
      _id: req.params.id,
      tenant: req.tenant,
    });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User removed" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;