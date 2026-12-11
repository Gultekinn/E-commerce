require('dotenv').config();

const mongoose = require("mongoose");
const { createHash, randomBytes, timingSafeEqual } = require("node:crypto");
const express = require("express");
const app = express();
const cors = require("cors");
const ringRoute = require("./app/routes/Ring.route");
const braceletsRoute = require("./app/routes/Bracelets.route");
const earringsRoute = require("./app/routes/Earrings.route");
const necklacesRoute = require("./app/routes/Necklaces.route");
const orderRoutes = require('./app/routes/orderRoutes');
const { contactRoutes, listContactMessages, deleteContactMessage } = require("./app/routes/contactRoutes");

const { listCustomers, listCustomerOrders } = require("./app/routes/adminCustomers");

const digest = value => createHash("sha256").update(value).digest();
const adminToken = process.env.ADMIN_TOKEN;
const expectedAdminToken = adminToken && adminToken.length >= 32 ? digest(adminToken) : null;

const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000";
const sessionName = "blingg_admin";
const sessionDuration = 8 * 60 * 60 * 1000;
const sessions = new Map();
const secureCookie = frontendOrigin.startsWith("https://");
const sessionCookie = { httpOnly: true, secure: secureCookie, sameSite: secureCookie ? "none" : "lax", path: "/" };

function hasAdminKey(req) {
  const supplied = /^Bearer (\S+)$/.exec(req.get("authorization") || "");
  return Boolean(expectedAdminToken && supplied && timingSafeEqual(digest(supplied[1]), expectedAdminToken));
}

function sameFrontend(req) {
  return req.get("origin") === frontendOrigin;
}

function requireAdmin(req, res, next) {
  res.set("Cache-Control", "no-store");
  if (!expectedAdminToken) {
    return res.status(503).json({ message: "Admin access is not configured." });
  }
  if (hasAdminKey(req)) return next();

  const sessionId = req.cookies[sessionName];
  const expires = sessions.get(sessionId);
  if (!expires || expires <= Date.now()) {
    sessions.delete(sessionId);
    return res.status(401).json({ message: "Sign in to continue." });
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && !sameFrontend(req)) {
    return res.status(403).json({ message: "Request origin is not allowed." });
  }
  next();
}

function startAdminSession(req, res) {
  res.set("Cache-Control", "no-store");
  if (!sameFrontend(req)) return res.status(403).json({ message: "Request origin is not allowed." });
  if (!expectedAdminToken) return res.status(503).json({ message: "Admin access is not configured." });
  if (!hasAdminKey(req)) return res.status(401).json({ message: "Invalid admin access key." });

  const now = Date.now();
  for (const [id, expires] of sessions) {
    if (expires <= now) sessions.delete(id);
  }
  sessions.delete(req.cookies[sessionName]);
  if (sessions.size >= 32) sessions.delete(sessions.keys().next().value);
  const id = randomBytes(32).toString("hex");
  sessions.set(id, now + sessionDuration);
  res.cookie(sessionName, id, { ...sessionCookie, maxAge: sessionDuration });
  res.sendStatus(204);
}

function endAdminSession(req, res) {
  res.set("Cache-Control", "no-store");
  if (!sameFrontend(req)) return res.status(403).json({ message: "Request origin is not allowed." });
  sessions.delete(req.cookies[sessionName]);
  res.clearCookie(sessionName, sessionCookie);
  res.sendStatus(204);
}

function protectCatalogWrites(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  return requireAdmin(req, res, next);
}

const cookieParser = require("cookie-parser");

app.use(cors({ credentials: true, origin: frontendOrigin }));
app.use(cookieParser());
app.use(express.json({ limit: "20mb" }));
mongoose.set("strictQuery", true);

const path = require('path');
const uploadPath = path.join(__dirname, 'public');
app.use('/public', express.static(uploadPath));

app.route("/admin/session")
  .get(requireAdmin, (req, res) => res.sendStatus(204))
  .post(startAdminSession)
  .delete(endAdminSession);
app.get("/admin/customers", requireAdmin, listCustomers);
app.get("/admin/customers/:id/orders", requireAdmin, listCustomerOrders);
app.get("/admin/messages", requireAdmin, listContactMessages);
app.delete("/admin/messages/:id", requireAdmin, deleteContactMessage);
app.use('/rings', protectCatalogWrites, ringRoute);
app.use('/bracelets', protectCatalogWrites, braceletsRoute);
app.use('/earrings', protectCatalogWrites, earringsRoute);
app.use('/necklaces', protectCatalogWrites, necklacesRoute);
app.use('/orders', orderRoutes);
app.use("/contact", contactRoutes);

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