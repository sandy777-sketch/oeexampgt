const express = require('express');
const pool = require('../db');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const router = express.Router();

// Get all exams (for students/admin)
router.get('/', authenticateToken, async (req, res) => {
    try {
        const [exams] = await pool.query('SELECT * FROM Exams ORDER BY created_at DESC');
        res.json(exams);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Create exam
router.post('/', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { title, description, duration_minutes, pass_marks, start_time, end_time } = req.body;
        const [result] = await pool.query(
            'INSERT INTO Exams (title, description, duration_minutes, pass_marks, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)',
            [title, description, duration_minutes, pass_marks, start_time || null, end_time || null]
        );
        res.status(201).json({ message: 'Exam created successfully', examId: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Add question
router.post('/:examId/questions', authenticateToken, isAdmin, async (req, res) => {
    try {
        const { examId } = req.params;
        const { question_text, option_a, option_b, option_c, option_d, correct_option } = req.body;
        await pool.query(
            'INSERT INTO Questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [examId, question_text, option_a, option_b, option_c, option_d, correct_option]
        );
        res.status(201).json({ message: 'Question added successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get exam questions for taking the exam (hide correct answers unless admin)
router.get('/:examId/questions', authenticateToken, async (req, res) => {
    try {
        const { examId } = req.params;
        let query = 'SELECT id, exam_id, question_text, option_a, option_b, option_c, option_d FROM Questions WHERE exam_id = ?';
        if (req.user.role === 'admin') {
            query = 'SELECT * FROM Questions WHERE exam_id = ?'; // Admin sees correct_option
        }
        const [questions] = await pool.query(query, [examId]);
        res.json(questions);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Student: Submit answers
router.post('/:examId/submit', authenticateToken, async (req, res) => {
    try {
        const { examId } = req.params;
        const { answers, proctoringLog } = req.body; // answers is { qId: option }
        const userId = req.user.id;
        
        // 1. Evaluate answers
        const [questions] = await pool.query('SELECT id, correct_option FROM Questions WHERE exam_id = ?', [examId]);
        const [exams] = await pool.query('SELECT pass_marks FROM Exams WHERE id = ?', [examId]);
        
        if (questions.length === 0 || exams.length === 0) return res.status(404).json({ error: 'Exam not found' });
        
        let score = 0;
        questions.forEach(q => {
            if (answers[q.id] === q.correct_option) {
                score++;
            }
        });
        
        const passed = score >= exams[0].pass_marks;
        
        // 2. Insert submission
        const [submitResult] = await pool.query(
            'INSERT INTO Submissions (exam_id, user_id, score, total_questions, passed) VALUES (?, ?, ?, ?, ?)',
            [examId, userId, score, questions.length, passed]
        );
        const submissionId = submitResult.insertId;
        
        // 3. Save proctoring logs if any
        if (proctoringLog && proctoringLog.length > 0) {
            for (let log of proctoringLog) {
                await pool.query(
                    'INSERT INTO ProctoringLogs (submission_id, event_type, image_snapshot_url) VALUES (?, ?, ?)',
                    [submissionId, log.event_type, log.image_snapshot_url || null]
                );
            }
        }
        
        res.json({ message: 'Exam submitted', score, total: questions.length, passed });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
