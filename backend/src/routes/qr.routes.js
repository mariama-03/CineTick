const express = require("express");
const router  = express.Router();
const qrController = require("../controllers/qr.controller");
const authMiddleware = require("../middlewares/auth");
const { agentMiddleware } = require("../middlewares/admin");
const { qrValidation, handleValidationErrors } = require("../utils/validators");

// GET /api/qr/info/:uuid — consulter un billet sans le valider (agent/admin)
router.get("/info/:uuid", authMiddleware, agentMiddleware, (req, res, next) => {
  /* #swagger.tags = ['QR / Contrôle d\'accès']
     #swagger.summary = 'Consulter les infos d\'un billet via son QR (sans le valider)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[404] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, qrController.getInfo);

// POST /api/qr/valider — valider un billet, le marque comme utilisé (agent/admin)
router.post("/valider", authMiddleware, agentMiddleware, qrValidation, handleValidationErrors, (req, res, next) => {
  /* #swagger.tags = ['QR / Contrôle d\'accès']
     #swagger.summary = 'Valider un billet (anti-double-scan)'
     #swagger.security = [{ "bearerAuth": [] }]
     #swagger.responses[200] = { schema: { $ref: '#/definitions/SuccessResponse' } }
     #swagger.responses[409] = { schema: { $ref: '#/definitions/ErrorResponse' } }
  */
  next();
}, qrController.valider);

module.exports = router;
