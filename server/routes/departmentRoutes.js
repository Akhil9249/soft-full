// routes/departmentRoutes.js
const express = require("express");
const router = express.Router();
const departmentController = require("../controllers/settings/departmentController");
const { checkAuth } = require("../middlewares/checkAuth");

// Department routes
router.get("/", checkAuth, departmentController.getDepartments);
router.post("/", checkAuth, departmentController.createDepartment);
router.get("/:id", checkAuth, departmentController.getDepartmentById);
router.put("/:id", checkAuth, departmentController.updateDepartment);
router.delete("/:id", checkAuth, departmentController.deleteDepartment);
router.patch("/:id/toggle-status", checkAuth, departmentController.toggleDepartmentStatus);

module.exports = router;
