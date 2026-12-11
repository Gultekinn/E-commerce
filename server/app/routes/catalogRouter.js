const express = require("express");
const multer = require("multer");
const { randomUUID } = require("node:crypto");
const path = require("node:path");

const extensions = new Map([
  ["image/jpeg", ".jpg"], ["image/png", ".png"], ["image/webp", ".webp"]
]);
const storage = multer.diskStorage({
  destination: path.join(__dirname, "../../public"),
  filename(req, file, done) {
    done(null, randomUUID() + extensions.get(file.mimetype));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 4 },
  fileFilter(req, file, done) {
    if (extensions.has(file.mimetype)) return done(null, true);
    done(new Error("Choose a JPG, PNG or WebP image."));
  }
}).single("mainimage");

function parseImage(req, res, next) {
  upload(req, res, error => {
    if (!error) return next();
    res.status(400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "Images must be 5 MB or smaller." : "Choose a valid JPG, PNG or WebP image." });
  });
}

function createCatalogRouter(controller) {
  const router = express.Router();
  const handle = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
  router.route("/").get(handle(controller.getAll)).post(parseImage, handle(controller.add));
  router.route("/:id").get(handle(controller.getById)).put(parseImage, handle(controller.edit)).delete(handle(controller.delete));
  router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error("Catalog request failed:", error.message);
    res.status(500).json({ error: "Could not complete the catalog request." });
  });
  return router;
}

module.exports = { createCatalogRouter };
