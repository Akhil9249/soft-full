const express = require('express');
const router = express.Router();
const { 
    createMentorCard, 
    getMentorCardsByIntern,
    updateMentorCard,
    deleteMentorCard
} = require('../controllers/administration/mentorCardController');
const { checkAuth } = require('../middlewares/checkAuth');
const { checkPermission } = require('../middlewares/checkPermission');

// Permission helper: allow staff with addMentorCard permission or intern themselves
const allowMentorOrIntern = (req, res, next) => {
    checkPermission('mentorCard', 'addMentorCard')(req, res, (err) => {
        if (!err) return next();
        // If staff permission fails, allow if caller is the intern
        const internId = req.body.internId || req.body.entries?.[0]?.internId;
        if (req.userId && internId && req.userId.toString() === internId.toString()) {
            return next();
        }
        return res.status(403).json({ message: "You do not have permission to add mentor card evaluations" });
    });
};

// Create a new Mentor Card entry
router.post('/create', checkAuth, allowMentorOrIntern, createMentorCard);

// Get all Mentor Card entries for logged-in intern
router.get('/my-cards', checkAuth, getMentorCardsByIntern);

// Get all Mentor Card entries for a specific intern
router.get('/intern/:internId', checkAuth, checkPermission('mentorCard', 'viewMentorCard'), getMentorCardsByIntern);

// Update an existing Mentor Card entry
router.put('/:id', checkAuth, checkPermission('mentorCard', 'editMentorCard'), updateMentorCard);

// Delete an existing Mentor Card entry
router.delete('/:id', checkAuth, checkPermission('mentorCard', 'deleteMentorCard'), deleteMentorCard);

module.exports = router;
