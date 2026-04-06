const express = require('express');
const pool = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/dashboard', authenticateToken, async (req, res) => {
    try {
        if (req.user.role === 'admin') {
            // Admin stats
            const [[{ total_students }]] = await pool.query('SELECT COUNT(*) as total_students FROM Users WHERE role = "student"');
            const [[{ total_exams }]] = await pool.query('SELECT COUNT(*) as total_exams FROM Exams');
            const [[{ total_submissions }]] = await pool.query('SELECT COUNT(*) as total_submissions FROM Submissions');
            res.json({ role: 'admin', data: { total_students, total_exams, total_submissions } });
        } else {
            // Student stats
            const [[{ total_taken }]] = await pool.query('SELECT COUNT(*) as total_taken FROM Submissions WHERE user_id = ?', [req.user.id]);
            const [[{ total_passed }]] = await pool.query('SELECT COUNT(*) as total_passed FROM Submissions WHERE user_id = ? AND passed = 1', [req.user.id]);
            const [recent_results] = await pool.query(
                `SELECT E.title, S.score, S.total_questions, S.passed, S.submitted_at 
                 FROM Submissions S 
                 JOIN Exams E ON S.exam_id = E.id 
                 WHERE S.user_id = ? 
                 ORDER BY S.submitted_at DESC LIMIT 5`,
                [req.user.id]
            );
            res.json({ role: 'student', data: { total_taken, total_passed, recent_results } });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
