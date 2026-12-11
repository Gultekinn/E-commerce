const mongoose = require("mongoose");
const { unlink } = require("node:fs/promises");

function createCatalogController(Model, category) {
  async function removeUpload(file) {
    if (!file) return;
    try {
      await unlink(file.path);
    } catch (error) {
      console.error("Could not clean up catalog upload:", error.code);
    }
  }

  function fields(req) {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const rawPrice = req.body?.price;
    const price = rawPrice !== undefined && String(rawPrice).trim() ? Number(rawPrice) : NaN;
    const description = req.body?.description;
    if (!title || title.length > 200 || !Number.isFinite(price) || price < 0 ||
      (description !== undefined && (typeof description !== "string" || description.length > 4000))) {
      return null;
    }
    return { title, price, category: [category], ...(description === undefined ? {} : { description: description.trim() }) };
  }

  return {
    async getAll(req, res) {
      res.json(await Model.find().lean());
    },
    async getById(req, res) {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(404).json({ error: "Product not found." });
      const product = await Model.findById(req.params.id).lean();
      if (!product) return res.status(404).json({ error: "Product not found." });
      res.json(product);
    },
    async add(req, res) {
      const file = req.file;
      const data = fields(req);
      if (!data || !file) {
        await removeUpload(file);
        return res.status(400).json({ error: "Enter a valid title and price and choose a product image." });
      }

      let product;
      try {
        product = await Model.create({ ...data, mainimage: file.filename });
      } catch (error) {
        await removeUpload(file);
        throw error;
      }
      res.status(201).json(product);
    },
    async edit(req, res) {
      const file = req.file;
      const data = fields(req);
      if (!data || !mongoose.isObjectIdOrHexString(req.params.id)) {
        await removeUpload(file);
        return res.status(400).json({ error: "Enter a valid title and price." });
      }

      let product;
      try {
        product = await Model.findByIdAndUpdate(
          req.params.id,
          { ...data, ...(file ? { mainimage: file.filename } : {}) },
          { returnDocument: "after", runValidators: true }
        );
      } catch (error) {
        await removeUpload(file);
        throw error;
      }
      if (!product) {
        await removeUpload(file);
        return res.status(404).json({ error: "Product not found." });
      }
      res.json(product);
    },
    async delete(req, res) {
      if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(404).json({ error: "Product not found." });
      const product = await Model.findByIdAndDelete(req.params.id);
      if (!product) return res.status(404).json({ error: "Product not found." });
      res.sendStatus(204);
    }
  };
}

module.exports = { createCatalogController };
