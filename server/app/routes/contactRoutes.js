const express = require("express");
const { body, matchedData, validationResult } = require("express-validator");
const ContactMessage = require("../models/contactMessageModel");

const router = express.Router();
router.post(
  "/",
  body("name").isString().bail().trim().isLength({ min: 2, max: 80 })
    .withMessage("Enter a name between 2 and 80 characters."),
  body("email").isString().bail().trim().isLength({ max: 254 }).bail().isEmail()
    .withMessage("Enter a valid email address."),
  body("message").isString().bail().trim().isLength({ min: 10, max: 2000 })
    .withMessage("Enter a message between 10 and 2,000 characters."),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      const messages = {
        name: "Enter a name between 2 and 80 characters.",
        email: "Enter a valid email address.",
        message: "Enter a message between 10 and 2,000 characters.",
      };
      return res.status(400).json({ message: messages[errors.array()[0].path] });
    }
    try {
      await ContactMessage.create(matchedData(req, { locations: ["body"] }));
      res.sendStatus(201);
    } catch (error) {
      console.error("Contact message could not be saved:", error.name);
      res.status(503).json({ message: "We couldn’t save your message. Please try again." });
    }
  }
);

async function listContactMessages(req, res) {
  res.set("Cache-Control", "no-store");
  const { before } = req.query;
  if (before !== undefined && (typeof before !== "string" || !/^[a-f0-9]{24}$/i.test(before))) {
    return res.status(400).json({ message: "Invalid message page." });
  }

  const pageSize = 20;
  try {
    const messages = await ContactMessage.find(before ? { _id: { $lt: before } } : {})
      .select("name email message createdAt").sort({ _id: -1 }).limit(pageSize + 1).lean();
    const page = messages.slice(0, pageSize);
    res.json({ messages: page, next: messages.length > pageSize ? String(page[page.length - 1]._id) : null });
  } catch (error) {
    console.error("Contact messages could not be read:", error.name);
    res.status(503).json({ message: "Messages are temporarily unavailable." });
  }
}

async function deleteContactMessage(req, res) {
  const { id } = req.params;
  if (!/^[a-f0-9]{24}$/i.test(id)) {
    return res.status(404).json({ message: "Message not found." });
  }

  try {
    const result = await ContactMessage.deleteOne({ _id: id });
    if (!result.deletedCount) return res.status(404).json({ message: "Message not found." });
    res.sendStatus(204);
  } catch (error) {
    console.error("Contact message could not be deleted:", error.name);
    res.status(503).json({ message: "We couldn’t delete this message. Please try again." });
  }
}

module.exports = { contactRoutes: router, listContactMessages, deleteContactMessage };
