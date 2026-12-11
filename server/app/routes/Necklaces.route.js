const { necklacesController } = require("../controllers/Necklaces.controller");
const { createCatalogRouter } = require("./catalogRouter");

module.exports = createCatalogRouter(necklacesController);
