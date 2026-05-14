const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Grade = require('../models/Grade');

// ── GET /api/grades ─────────────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const { student, course, semester, examType } = req.query;
    const query = {};

    if (student)  query.student  = student;
    if (course)   query.course   = course;
    if (semester) query.semester = { $regex: semester, $options: 'i' };
    if (examType) query.examType = examType;

    const grades = await Grade.find(query)
      .populate('student', 'firstName lastName studentId')
      .populate('course', 'name courseCode')
      .sort({ createdAt: -1 });

    res.json(grades);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/grades/stats/distribution ──────────────────
router.get('/stats/distribution', auth, async (req, res) => {
  try {
    const dist = await Grade.aggregate([
      { $group: { _id: '$grade', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);
    res.json(dist);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/grades ────────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    const grade = await Grade.create(req.body);
    await grade.populate('student', 'firstName lastName studentId');
    await grade.populate('course', 'name courseCode');
    res.status(201).json(grade);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── PUT /api/grades/:id ─────────────────────────────────
router.put('/:id', auth, async (req, res) => {
  try {
    const grade = await Grade.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('student', 'firstName lastName studentId')
      .populate('course', 'name courseCode');

    if (!grade) return res.status(404).json({ message: 'Grade not found' });
    res.json(grade);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── DELETE /api/grades/:id ──────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const grade = await Grade.findByIdAndDelete(req.params.id);
    if (!grade) return res.status(404).json({ message: 'Grade not found' });
    res.json({ message: 'Grade deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
