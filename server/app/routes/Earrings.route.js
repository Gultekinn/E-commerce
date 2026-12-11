const { earringsController } = require("../controllers/Earrings.controller");
const { createCatalogRouter } = require("./catalogRouter");

module.exports = createCatalogRouter(earringsController);
