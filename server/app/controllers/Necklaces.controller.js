const { Necklaces } = require("../models/Necklaces.model");
const { createCatalogController } = require("./catalogController");

const necklacesController = createCatalogController(Necklaces, "necklaces");
module.exports = { necklacesController };
