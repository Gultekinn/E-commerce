require('dotenv').config();

const mongoose = require("mongoose");
const { createHash, timingSafeEqual } = require("node:crypto");
const express = require("express");
const app = express();
const cors = require("cors");
const ringRoute = require("./app/routes/Ring.route");
const braceletsRoute = require("./app/routes/Bracelets.route");
const earringsRoute = require("./app/routes/Earrings.route");
const necklacesRoute = require("./app/routes/Necklaces.route");
const orderRoutes = require('./app/routes/orderRoutes');

const digest = value => createHash("sha256").update(value).digest();
const adminToken = process.env.ADMIN_TOKEN;
const expectedAdminToken = adminToken && adminToken.length >= 32 ? digest(adminToken) : null;

function requireAdmin(req, res, next) {
  if (!expectedAdminToken) {
    return res.status(503).json({ message: "Admin access is not configured." });
  }
  const supplied = /^Bearer (\S+)$/.exec(req.get("authorization") || "");
  if (!supplied || !timingSafeEqual(digest(supplied[1]), expectedAdminToken)) {
    return res.status(401).json({ message: "Invalid admin access key." });
  }
  next();
}

function protectCatalogWrites(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  return requireAdmin(req, res, next);
}

const cookieParser = require("cookie-parser");
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000";
app.use(cors({ credentials: true, origin: frontendOrigin }));
app.use(cookieParser());
app.use(express.json({ limit: "20mb" }));
mongoose.set("strictQuery", true);

const path = require('path');
const uploadPath = path.join(__dirname, 'public');
app.use('/public', express.static(uploadPath));

app.get('/admin/session', requireAdmin, (req, res) => res.sendStatus(204));
app.use('/rings', protectCatalogWrites, ringRoute);
app.use('/bracelets', protectCatalogWrites, braceletsRoute);
app.use('/earrings', protectCatalogWrites, earringsRoute);
app.use('/necklaces', protectCatalogWrites, necklacesRoute);
app.use('/orders', orderRoutes);

const port = process.env.PORT || 8085;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("connected");
    app.listen(port, () => console.log("server running on port " + port));
  })
  .catch(error => {
    console.error("MongoDB connection failed:", error.name);
    process.exitCode = 1;
  });