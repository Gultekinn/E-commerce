const { randomUUID } = require('node:crypto');
const Order = require('../models/orderModel');
const { Ring } = require('../models/Ring.model');
const { Bracelets } = require('../models/Bracelets.model');
const { Earrings } = require('../models/Earrings.model');
const { Necklaces } = require('../models/Necklaces.model');

async function createOrder(req, res) {
  const { cart } = req.body;
  const ids = [...new Set(cart.map(item => item._id.toLowerCase()))];

  try {
    const [rings, ...otherGroups] = await Promise.all(
      [Ring, Bracelets, Earrings, Necklaces].map(model =>
        model.find({ _id: { $in: ids } }, '_id title price').lean()
      )
    );
    const products = new Map([...rings, ...otherGroups.flat()].map(item => [String(item._id), item]));
    const ringIds = new Set(rings.map(item => String(item._id)));
    const items = [];
    let totalCents = 0;

    for (const line of cart) {
      const id = line._id.toLowerCase();
      const product = products.get(id);
      if (!product || !Number.isFinite(product.price) || product.price < 0) {
        return res.status(400).json({ message: 'A product in your bag is unavailable.' });
      }
      if (ringIds.has(id) !== Boolean(line.size)) {
        return res.status(400).json({ message: 'Choose a size for each ring in your bag.' });
      }
      const unitCents = Math.round(product.price * 100);
      totalCents += unitCents * line.quantity;
      if (!Number.isSafeInteger(totalCents)) {
        return res.status(400).json({ message: 'Your order total is too large.' });
      }
      items.push({
        productId: product._id,
        title: product.title,
        quantity: line.quantity,
        size: line.size,
        price: unitCents / 100
      });
    }

    const orderId = 'ORD-' + randomUUID();
    await Order.create({ orderId, customerId: req.customerId, totalAmount: totalCents / 100, items });
    return res.status(201).json({ message: 'Order created successfully', orderId });
  } catch (error) {
    console.error('Failed to create order:', error.message);
    return res.status(500).json({ message: 'Failed to create order.' });
  }
}

async function getOrderStatus(req, res) {
  try {
    const { orderId } = req.params;
    const owner = req.customerId ? [{ customerId: req.customerId }] : [];
    // Guest receipts use the random UUID in the receipt link. Legacy timestamp IDs are not guest credentials.
    if (/^ORD-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(orderId)) {
      owner.push({ customerId: null });
    }
    if (!owner.length) return res.status(404).json({ message: "Order not found." });

    const order = await Order.findOne({ orderId, $or: owner }).select("-customerId").lean();
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    const ids = [...new Set(order.items.map(item => String(item.productId)))].filter(id => /^[a-f0-9]{24}$/i.test(id));
    if (ids.length) {
      const groups = await Promise.allSettled([Ring, Bracelets, Earrings, Necklaces].map(model =>
        model.find({ _id: { $in: ids } }, "_id mainimage").lean()
      ));
      const images = new Map(groups.flatMap(group => group.status === "fulfilled"
        ? group.value.map(product => [String(product._id), product.mainimage])
        : []));
      for (const item of order.items) item.mainimage = images.get(String(item.productId));
    }
    return res.status(200).json({ order });
  } catch (error) {
    console.error('Failed to retrieve order:', error.message);
    return res.status(500).json({ message: 'Error fetching order status.' });
  }
}

async function listCustomerOrders(req, res) {
  const { before } = req.query;
  if (before !== undefined && (typeof before !== "string" || !/^[a-f0-9]{24}$/i.test(before))) {
    return res.status(400).json({ message: "Invalid order page." });
  }

  try {
    const orders = await Order.find({ customerId: req.customerId, ...(before ? { _id: { $lt: before } } : {}) })
      .select("orderId status totalAmount createdAt items.title items.size items.quantity").sort({ _id: -1 }).limit(21).lean();
    const page = orders.slice(0, 20);
    res.json({ orders: page, next: orders.length > 20 ? String(page[page.length - 1]._id) : null });
  } catch (error) {
    console.error("Failed to list customer orders:", error.name);
    res.status(503).json({ message: "Could not load your orders." });
  }
}

module.exports = { createOrder, getOrderStatus, listCustomerOrders };
