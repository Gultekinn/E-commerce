const { Ring } = require("../models/Ring.model");
const { createCatalogController } = require("./catalogController");

const ringController = createCatalogController(Ring, "rings");
module.exports = { ringController };
