const { Bracelets } = require("../models/Bracelets.model");
const { createCatalogController } = require("./catalogController");

const braceletsController = createCatalogController(Bracelets, "bracelets");
module.exports = { braceletsController };
