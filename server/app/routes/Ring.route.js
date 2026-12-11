const { ringController } = require("../controllers/Ring.controller");
const { createCatalogRouter } = require("./catalogRouter");

module.exports = createCatalogRouter(ringController);
