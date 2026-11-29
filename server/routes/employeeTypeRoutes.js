// routes/employeeTypeRoutes.js
const express = require("express");
const router = express.Router();
const employeeTypeController = require("../controllers/settings/employeeTypeController");
const { checkAuth } = require("../middlewares/checkAuth");

// Employee Type routes
router.get("/", checkAuth, employeeTypeController.getEmployeeTypes);
router.post("/", checkAuth, employeeTypeController.createEmployeeType);
router.get("/:id", checkAuth, employeeTypeController.getEmployeeTypeById);
router.put("/:id", checkAuth, employeeTypeController.updateEmployeeType);
router.delete("/:id", checkAuth, employeeTypeController.deleteEmployeeType);
router.patch("/:id/toggle-status", checkAuth, employeeTypeController.toggleEmployeeTypeStatus);

module.exports = router;
