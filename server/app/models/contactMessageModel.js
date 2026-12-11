const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, trim: true, maxlength: 254 },
  message: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
}, {
  collection: "blingg_contact_messages",
  timestamps: { createdAt: true, updatedAt: false },
});

module.exports = mongoose.model("BlinggContactMessage", contactMessageSchema);
