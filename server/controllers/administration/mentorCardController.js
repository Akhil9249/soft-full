const MentorCard = require("../../models/administration/mentorCardModal");
const Intern = require("../../models/administration/internModel");
const { Staff } = require("../../models/administration/staffModel");

// Create a new Mentor Card entry (supports single or multiple date entries)
const createMentorCard = async (req, res) => {
    try {
        const callerId = req.userId;
        if (!callerId) {
            return res.status(401).json({ message: "Authentication required" });
        }

        // Support array of entries or single entry
        const isBulk = Array.isArray(req.body.entries) || Array.isArray(req.body);
        const entriesList = Array.isArray(req.body.entries)
            ? req.body.entries
            : (Array.isArray(req.body) ? req.body : null);
        const targetInternId = req.body.internId || (entriesList && entriesList[0]?.internId) || callerId;

        if (!targetInternId) {
            return res.status(400).json({ message: "Intern ID is required" });
        }

        const intern = await Intern.findById(targetInternId);
        if (!intern) {
            return res.status(404).json({ message: "Intern not found" });
        }

        // Determine mentorId: if caller is Staff, use callerId; if caller is Intern, use intern's careerAdvisor or null
        const isStaff = await Staff.exists({ _id: callerId });
        const mentorId = isStaff ? callerId : (intern.careerAdvisor || undefined);

        // Handle multiple date entries
        if (isBulk && entriesList && entriesList.length > 0) {
            // Keep entries that have at least subject, topic, test, or note
            const validEntries = entriesList.filter(e =>
                (e.subject && e.subject.toString().trim()) ||
                (e.topic && e.topic.toString().trim()) ||
                e.isTest ||
                (e.note && e.note.toString().trim())
            );

            if (validEntries.length === 0) {
                return res.status(400).json({ message: "Please provide at least one entry with subject or topic" });
            }

            const docsToInsert = validEntries.map(item => ({
                internId: targetInternId,
                subject: item.subject ? item.subject.toString().trim() : '',
                topic: item.topic ? item.topic.toString().trim() : '',
                startDate: item.startDate ? new Date(item.startDate) : new Date(),
                isTest: Boolean(item.isTest),
                test_name: item.isTest ? (item.test_name ? item.test_name.toString().trim() : undefined) : undefined,
                test_marks: item.isTest ? (Number(item.test_marks) || 0) : undefined,
                test_total: item.isTest ? (Number(item.test_total) || 100) : undefined,
                note: item.note ? item.note.toString().trim() : undefined,
                mentorId
            }));

            const createdDocs = await MentorCard.insertMany(docsToInsert);
            const populatedDocs = await MentorCard.find({ _id: { $in: createdDocs.map(d => d._id) } })
                .populate("mentorId", "fullName email")
                .sort({ startDate: 1 });

            return res.status(201).json({
                message: `${createdDocs.length} mentor card ${createdDocs.length === 1 ? 'entry' : 'entries'} created successfully`,
                data: populatedDocs
            });
        }

        // Single entry creation
        const { subject, topic, startDate, test_name, test_marks, test_total, isTest, note } = req.body;

        const newEntry = new MentorCard({
            internId: targetInternId,
            subject: subject ? subject.toString().trim() : undefined,
            topic: topic ? topic.toString().trim() : undefined,
            startDate: startDate ? new Date(startDate) : new Date(),
            isTest: Boolean(isTest),
            test_name: isTest ? (test_name ? test_name.toString().trim() : undefined) : undefined,
            test_marks: isTest ? (Number(test_marks) || 0) : undefined,
            test_total: isTest ? (Number(test_total) || 100) : undefined,
            note: note ? note.toString().trim() : undefined,
            mentorId
        });

        await newEntry.save();
        const populated = await MentorCard.findById(newEntry._id).populate("mentorId", "fullName email");
        res.status(201).json({ message: "Mentor card entry created successfully", data: populated });
    } catch (error) {
        console.error("Error creating mentor card:", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "A mentor card entry for this intern already exists.", error: error.message });
        }
        res.status(500).json({ message: error.message || "Failed to create mentor card", error: error.message });
    }
};

// Get all Mentor Card entries for a specific intern (by internId or req.userId)
const getMentorCardsByIntern = async (req, res) => {
    try {
        const internId = req.params.internId || req.userId;

        if (!internId) {
            return res.status(400).json({ message: "Intern ID is required" });
        }

        // Fetch Intern details
        const intern = await Intern.findById(internId)
            .populate('course', 'courseName')
            .populate('branch', 'branchName');

        const entries = await MentorCard.find({ internId, isDeleted: { $ne: true } })
            .populate("mentorId", "fullName email")
            .sort({ startDate: 1, createdAt: 1 });

        res.status(200).json({
            message: "Mentor card entries retrieved successfully",
            data: {
                cards: entries,
                intern: intern
            }
        });
    } catch (error) {
        console.error("Error getting mentor cards:", error);
        res.status(500).json({ message: error.message || "Failed to get mentor cards", error: error.message });
    }
};

// Update an existing Mentor Card entry
const updateMentorCard = async (req, res) => {
    try {
        const { id } = req.params;
        const { subject, topic, startDate, test_name, test_marks, test_total, isTest, note } = req.body;
        const mentorId = req.userId;

        const card = await MentorCard.findOne({ _id: id, isDeleted: { $ne: true } });
        if (!card) {
            return res.status(404).json({ message: "Mentor card not found" });
        }

        // Check authorization: allow creator or admin
        if (card.mentorId && card.mentorId.toString() !== mentorId.toString()) {
            const user = await Staff.findById(mentorId).populate('role');
            const roleName = user?.role?.role?.toLowerCase();
            if (roleName !== 'super admin' && roleName !== 'admin' && roleName !== 'sub admin') {
                return res.status(403).json({ message: "You are not authorized to edit this card" });
            }
        }

        const updateData = {
            subject: subject ? subject.trim() : '',
            topic: topic ? topic.trim() : '',
            startDate: startDate ? new Date(startDate) : undefined,
            isTest: Boolean(isTest),
            test_name: isTest ? (test_name ? test_name.trim() : '') : '',
            test_marks: isTest ? (Number(test_marks) || 0) : 0,
            test_total: isTest ? (Number(test_total) || 100) : 100,
            note: note ? note.trim() : ''
        };

        const updatedCard = await MentorCard.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        ).populate("mentorId", "fullName email");

        res.status(200).json({ message: "Mentor card updated successfully", data: updatedCard });
    } catch (error) {
        console.error("Error updating mentor card:", error);
        if (error.code === 11000) {
            return res.status(400).json({ message: "A mentor card entry for this intern already exists.", error: error.message });
        }
        res.status(500).json({ message: error.message || "Failed to update mentor card", error: error.message });
    }
};

// Delete a Mentor Card entry (soft delete)
const deleteMentorCard = async (req, res) => {
    try {
        const { id } = req.params;
        const mentorId = req.userId;

        const card = await MentorCard.findOne({ _id: id, isDeleted: { $ne: true } });
        if (!card) {
            return res.status(404).json({ message: "Mentor card not found" });
        }

        // Check authorization: allow creator or admin
        if (card.mentorId && card.mentorId.toString() !== mentorId.toString()) {
            const user = await Staff.findById(mentorId).populate('role');
            const roleName = user?.role?.role?.toLowerCase();
            if (roleName !== 'super admin' && roleName !== 'admin' && roleName !== 'sub admin') {
                return res.status(403).json({ message: "You are not authorized to delete this card" });
            }
        }

        card.isDeleted = true;
        card.deletedAt = new Date();
        await card.save();

        res.status(200).json({ message: "Mentor card deleted successfully" });
    } catch (error) {
        console.error("Error deleting mentor card:", error);
        res.status(500).json({ message: error.message || "Failed to delete mentor card", error: error.message });
    }
};

module.exports = {
    createMentorCard,
    getMentorCardsByIntern,
    updateMentorCard,
    deleteMentorCard
};
