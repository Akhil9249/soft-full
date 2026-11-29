// controllers/settings/departmentController.js
const Department = require("../../models/settings/departmentModel");

// Create Department
const createDepartment = async (req, res) => {
  try {
    const rawTitle = req.body.title || req.body.name;
    if (!rawTitle || !rawTitle.trim()) {
      return res.status(400).json({ message: "Department title is required" });
    }

    const title = rawTitle.trim();

    // Check if an active department with this title already exists (case-insensitive)
    const existing = await Department.findOne({
      title: { $regex: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      isDeleted: { $ne: true }
    });

    if (existing) {
      return res.status(400).json({ message: "Department with this title already exists" });
    }

    // Check if previously soft-deleted, restore if exists
    const softDeleted = await Department.findOne({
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
        message: "Department created successfully",
        data: softDeleted
      });
    }

    const newDepartment = await Department.create({
      title,
      isActive: req.body.isActive !== undefined ? req.body.isActive : true
    });

    res.status(201).json({
      success: true,
      message: "Department created successfully",
      data: newDepartment
    });
  } catch (error) {
    console.error("Error creating department:", error);
    res.status(500).json({ message: error.message || "Failed to create department" });
  }
};

// Get All Departments
const getDepartments = async (req, res) => {
  try {
    const query = { isDeleted: { $ne: true } };

    if (req.query.isActive !== undefined) {
      query.isActive = req.query.isActive === 'true';
    }

    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.title = { $regex: searchRegex };
    }

    const departments = await Department.find(query).sort({ createdAt: 1 });
    res.status(200).json({
      success: true,
      message: "Departments retrieved successfully",
      data: departments
    });
  } catch (error) {
    console.error("Error getting departments:", error);
    res.status(500).json({ message: error.message || "Failed to fetch departments" });
  }
};

// Get Department By ID
const getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true }
    });

    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    res.status(200).json({
      success: true,
      message: "Department retrieved successfully",
      data: department
    });
  } catch (error) {
    console.error("Error getting department by id:", error);
    res.status(500).json({ message: error.message || "Failed to fetch department" });
  }
};

// Update Department
const updateDepartment = async (req, res) => {
  try {
    const rawTitle = req.body.title || req.body.name;
    const updateFields = {};

    if (rawTitle !== undefined) {
      const title = rawTitle.trim();
      if (!title) {
        return res.status(400).json({ message: "Department title cannot be empty" });
      }

      // Check duplicate
      const duplicate = await Department.findOne({
        title: { $regex: new RegExp(`^${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        _id: { $ne: req.params.id },
        isDeleted: { $ne: true }
      });

      if (duplicate) {
        return res.status(400).json({ message: "Department with this title already exists" });
      }

      updateFields.title = title;
    }

    if (req.body.isActive !== undefined) {
      updateFields.isActive = req.body.isActive;
    }

    const updated = await Department.findOneAndUpdate(
      { _id: req.params.id, isDeleted: { $ne: true } },
      updateFields,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Department not found" });
    }

    res.status(200).json({
      success: true,
      message: "Department updated successfully",
      data: updated
    });
  } catch (error) {
    console.error("Error updating department:", error);
    res.status(400).json({ message: error.message || "Failed to update department" });
  }
};

// Delete Department (Soft Delete)
const deleteDepartment = async (req, res) => {
  try {
    const deleted = await Department.findOneAndUpdate(
      { _id: req.params.id, isDeleted: { $ne: true } },
      { isDeleted: true, deletedAt: new Date(), isActive: false },
      { new: true }
    );

    if (!deleted) {
      return res.status(404).json({ message: "Department not found" });
    }

    res.status(200).json({
      success: true,
      message: "Department deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting department:", error);
    res.status(500).json({ message: error.message || "Failed to delete department" });
  }
};

// Toggle Department Status
const toggleDepartmentStatus = async (req, res) => {
  try {
    const department = await Department.findOne({
      _id: req.params.id,
      isDeleted: { $ne: true }
    });

    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    department.isActive = !department.isActive;
    await department.save();

    res.status(200).json({
      success: true,
      message: `Department ${department.isActive ? 'activated' : 'deactivated'} successfully`,
      data: department
    });
  } catch (error) {
    console.error("Error toggling department status:", error);
    res.status(500).json({ message: error.message || "Failed to toggle status" });
  }
};

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  toggleDepartmentStatus
};
