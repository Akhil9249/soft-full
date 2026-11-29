// models/settings/departmentModel.js
const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  isActive: { type: Boolean, default: true },
  isDeleted: {
    type: Boolean,
    default: false,
  },
  deletedAt: {
    type: Date,
    default: null,
  }     
}, { timestamps: true });

module.exports = mongoose.model("Department", departmentSchema);
