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
    await Order.create({ orderId, totalAmount: totalCents / 100, items });
    return res.status(201).json({ message: 'Order created successfully', orderId });
  } catch (error) {
    console.error('Failed to create order:', error.message);
    return res.status(500).json({ message: 'Failed to create order.' });
  }
}

async function getOrderStatus(req, res) {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) return res.status(404).json({ message: 'Order not found.' });
    return res.status(200).json({ order });
  } catch (error) {
    console.error('Failed to retrieve order:', error.message);
    return res.status(500).json({ message: 'Error fetching order status.' });
  }
}

module.exports = { createOrder, getOrderStatus };
