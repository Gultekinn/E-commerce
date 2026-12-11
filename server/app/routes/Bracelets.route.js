const { braceletsController } = require("../controllers/Bracelets.controller");
const { createCatalogRouter } = require("./catalogRouter");

module.exports = createCatalogRouter(braceletsController);
