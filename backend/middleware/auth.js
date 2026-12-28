const jwt = require("jsonwebtoken");

module.exports = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer "))
    return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    if (!decoded.tenant)
      return res.status(401).json({ message: "Session expired, please login again" });
    req.user = decoded;
    req.tenant = decoded.tenant; // business id used to filter all data
    next();
  } catch {
    res.status(401).json({ message: "Token is invalid or expired" });
  }
};