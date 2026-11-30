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

// Helper to drop legacy index if it exists in the database
const dropLegacyIndexes = async () => {
    try {
        if (mongoose.connection.readyState === 1) {
            const coll = mongoose.connection.db.collection('mentorcards');
            if (coll) {
                const indexes = await coll.indexes();
                const legacy = indexes.find(i => i.name === 'internId_1_week_1_mentorId_1');
                if (legacy) {
                    await coll.dropIndex('internId_1_week_1_mentorId_1');
                    console.log('Dropped legacy unique index internId_1_week_1_mentorId_1');
                }
            }
        }
    } catch (err) {
        // Safe to ignore if index does not exist or collection not initialized yet
    }
};

mongoose.connection.on('connected', dropLegacyIndexes);
if (mongoose.connection.readyState === 1) {
    dropLegacyIndexes();
}

module.exports = mongoose.model("MentorCard", mentorCardSchema);
