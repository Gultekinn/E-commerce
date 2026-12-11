const express = require("express");
const { createOrder, getOrderStatus, listCustomerOrders } = require("../controllers/orderController");
const { identifyCustomer, requireCustomer } = require("../middlewares/customerAuth");
const { validateOrder } = require("../validations/orderValidator");

const router = express.Router();
router.use((req, res, next) => { res.set("Cache-Control", "no-store"); next(); });
router.post("/create-order", identifyCustomer, requireCustomer, validateOrder, createOrder);
router.get("/mine", identifyCustomer, requireCustomer, listCustomerOrders);
router.get("/order-status/:orderId", identifyCustomer, getOrderStatus);

module.exports = router;
