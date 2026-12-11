// models/orderModel.js
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  status: { 
    type: String, 
    enum: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],  // Sabit durumlar
    default: 'Processing' 
  },
  customerId: { type: String, immutable: true },
  totalAmount: { type: Number, required: true },
  items: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },  // Product modeline referans
    title: { type: String },
    size: { type: String, enum: ['14', '15', '16', '17'] },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true }
  }],
  createdAt: { type: Date, default: Date.now }
});

orderSchema.index({ customerId: 1, _id: -1 });

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;
