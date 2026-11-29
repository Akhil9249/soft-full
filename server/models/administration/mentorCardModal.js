const mongoose = require("mongoose");

const mentorCardSchema = new mongoose.Schema({
    internId: { type: mongoose.Schema.Types.ObjectId, ref: "Intern", required: true },
    subject: { type: String, trim: true },
    startDate: { type: Date },
    topic: { type: String, trim: true },
    isTest: { type: Boolean, default: false },
    test_name: { type: String, trim: true },
    test_marks: { type: Number, default: 0 },
    test_total: { type: Number, default: 100 },
    note: { type: String, trim: true },
    mentorId: { type: mongoose.Schema.Types.ObjectId, ref: "Staff", required: true },
    isDeleted: {
        type: Boolean,
        default: false,
    },
    deletedAt: {
        type: Date,
        default: null,
    },
}, { timestamps: true });

mentorCardSchema.index({ internId: 1, startDate: -1 });

module.exports = mongoose.model("MentorCard", mentorCardSchema);
