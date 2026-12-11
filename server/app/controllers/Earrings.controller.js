const { Earrings } = require("../models/Earrings.model");
const { createCatalogController } = require("./catalogController");

const earringsController = createCatalogController(Earrings, "earrings");
module.exports = { earringsController };
