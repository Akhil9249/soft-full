// controllers/settings/employeeTypeController.js
const EmployeeType = require("../../models/settings/employeeTypeModel");

// Create Employee Type
const createEmployeeType = async (req, res) => {
  try {
    const rawTitle = req.body.title || req.body.name;
    if (!rawTitle || !rawTitle.trim()) {
      return res.status(400).json({ message: "Employee type title is required" });
    }

    const title = rawTitle.trim();

    // Check if an active employee type with this title already exists (case-insensitive)
    const existing = await EmployeeType.findOne({
      title: { $regex: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      isDeleted: { $ne: true }
    });

    if (existing) {
      return res.status(400).json({ message: "Employee type with this title already exists" });
    }

    // Check if previously soft-deleted, restore if exists
    const softDeleted = await EmployeeType.findOne({
      title: { $regex: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      isDeleted: true
    });

    if (softDeleted) {
      softDeleted.isDeleted = false;
      softDeleted.deletedAt = null;
      softDeleted.isActive = req.body.isActive !== undefined ? req.body.isActive : true;
      softDeleted.title = title;
      await softDeleted.save();
      return res.status(201).json({
        success: true,
        message: "Employee type created successfully",
        data: softDeleted
      });
    }

    const newEmployeeType = await EmployeeType.create({
      title,
      isActive: req.body.isActive !== undefined ? req.body.isActive : true
    });

    res.status(201).json({
      success: true,
      message: "Employee type created successfully",
      data: newEmployeeType
    });
  } catch (error) {
    console.error("Error creating employee type:", error);
    res.status(500).json({ message: error.message || "Failed to create employee type" });
  }
};

// Get All Employee Types
const getEmployeeTypes = async (req, res) => {
  try {
    const query = { isDeleted: { $ne: true } };

    if (req.query.isActive !== undefined) {
      query.isActive = req.query.isActive === 'true';
    }

    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.title = { $regex: searchRegex };
    }

    const employeeTypes = await EmployeeType.find(query).sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      message: "Employee types retrieved successfully",
      data: employeeTypes
    });
  } catch (error) {
    console.error("Error getting employee types:", error);
    res.status(500).json({ message: error.message || "Failed to fetch employee types" });
  }
};

// Get Employee Type By ID
const getEmployeeTypeById = async (req, res) => {
  try {
    const employeeType = await EmployeeType.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true }
    });

    if (!employeeType) {
      return res.status(404).json({ message: "Employee type not found" });
    }

    res.status(200).json({
      success: true,
      message: "Employee type retrieved successfully",
      data: employeeType
    });
  } catch (error) {
    console.error("Error getting employee type by id:", error);
    res.status(500).json({ message: error.message || "Failed to fetch employee type" });
  }
};

// Update Employee Type
const updateEmployeeType = async (req, res) => {
  try {
    const rawTitle = req.body.title || req.body.name;
    const updateFields = {};

    if (rawTitle !== undefined) {
      const title = rawTitle.trim();
      if (!title) {
        return res.status(400).json({ message: "Employee type title cannot be empty" });
      }

      // Check duplicate
      const duplicate = await EmployeeType.findOne({
        title: { $regex: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        _id: { $ne: req.params.id },
        isDeleted: { $ne: true }
      });

      if (duplicate) {
        return res.status(400).json({ message: "Employee type with this title already exists" });
      }

      updateFields.title = title;
    }

    if (req.body.isActive !== undefined) {
      updateFields.isActive = req.body.isActive;
    }

    const updated = await EmployeeType.findOneAndUpdate(
      { _id: req.params.id, isDeleted: { $ne: true } },
      updateFields,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Employee type not found" });
    }

    res.status(200).json({
      success: true,
      message: "Employee type updated successfully",
      data: updated
    });
  } catch (error) {
    console.error("Error updating employee type:", error);
    res.status(400).json({ message: error.message || "Failed to update employee type" });
  }
};

// Delete Employee Type (Soft Delete)
const deleteEmployeeType = async (req, res) => {
  try {
    const deleted = await EmployeeType.findOneAndUpdate(
      { _id: req.params.id, isDeleted: { $ne: true } },
      { isDeleted: true, deletedAt: new Date(), isActive: false },
      { new: true }
    );

    if (!deleted) {
      return res.status(404).json({ message: "Employee type not found" });
    }

    res.status(200).json({
      success: true,
      message: "Employee type deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting employee type:", error);
    res.status(500).json({ message: error.message || "Failed to delete employee type" });
  }
};

// Toggle Employee Type Status
const toggleEmployeeTypeStatus = async (req, res) => {
  try {
    const employeeType = await EmployeeType.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true }
    });

    if (!employeeType) {
      return res.status(404).json({ message: "Employee type not found" });
    }

    employeeType.isActive = !employeeType.isActive;
    await employeeType.save();

    res.status(200).json({
      success: true,
      message: `Employee type ${employeeType.isActive ? 'activated' : 'deactivated'} successfully`,
      data: employeeType
    });
  } catch (error) {
    console.error("Error toggling employee type status:", error);
    res.status(500).json({ message: error.message || "Failed to toggle status" });
  }
};

module.exports = {
  createEmployeeType,
  getEmployeeTypes,
  getEmployeeTypeById,
  updateEmployeeType,
  deleteEmployeeType,
  toggleEmployeeTypeStatus
};
