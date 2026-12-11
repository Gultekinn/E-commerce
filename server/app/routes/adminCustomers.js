const { createClerkClient } = require("@clerk/backend");
const mongoose = require("mongoose");
const Order = require("../models/orderModel");

const pageSize = 20;

async function listCustomers(req, res) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return res.status(503).json({ message: "Clerk is not configured." });

  const query = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
  const offset = Number(req.query.offset ?? 0);
  if (!Number.isSafeInteger(offset) || offset < 0) return res.status(400).json({ message: "Invalid page." });

  try {
    const clerk = createClerkClient({ secretKey });
    const { data, totalCount } = await clerk.users.getUserList({
      limit: pageSize, offset, ...(query ? { query } : {}),
    });
    const customers = data.map(user => ({
      id: user.id,
      name: [user.firstName, user.lastName].filter(Boolean).join(" "),
      email: user.emailAddresses.find(email => email.id === user.primaryEmailAddressId)?.emailAddress ?? "",
      providers: [...new Set(user.externalAccounts.map(account => account.provider))],
      createdAt: user.createdAt,
    }));
    res.json({ customers, totalCount, pageSize });
  } catch (error) {
    console.error("Could not list Clerk customers:", error.status ?? error.name);
    res.status(502).json({ message: "Could not load customers from Clerk." });
  }
}

async function listCustomerOrders(req, res) {
  const { id } = req.params;
  const { before } = req.query;
  if (!/^user_[A-Za-z0-9]+$/.test(id) ||
      (before !== undefined && (typeof before !== "string" || !mongoose.isValidObjectId(before)))) {
    return res.status(400).json({ message: "Invalid customer or order page." });
  }

  try {
    const filter = { customerId: id };
    if (before) filter._id = { $lt: before };
    const orders = await Order.find(filter).sort({ _id: -1 }).limit(pageSize + 1)
      .select("orderId status totalAmount items.title items.size items.quantity items.price createdAt").lean();
    const visible = orders.slice(0, pageSize);
    res.json({ orders: visible, next: orders.length > pageSize ? String(visible.at(-1)._id) : null });
  } catch (error) {
    console.error("Could not list customer orders:", error.name);
    res.status(500).json({ message: "Could not load customer orders." });
  }
}

module.exports = { listCustomers, listCustomerOrders };
