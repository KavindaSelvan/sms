const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Course = require('../models/Course');

// ── GET /api/courses ────────────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const { search, status } = req.query;
    const query = {};

    if (status) query.status = status;

    if (search) {
      query.$or = [
        { name:       { $regex: search, $options: 'i' } },
        { courseCode: { $regex: search, $options: 'i' } },
        { department: { $regex: search, $options: 'i' } },
        { instructor: { $regex: search, $options: 'i' } },
      ];
    }

    const courses = await Course.find(query).sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/courses/:id ────────────────────────────────
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/courses ───────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    const course = await Course.create(req.body);
    res.status(201).json(course);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'A course with this code already exists' });
    }
    res.status(400).json({ message: err.message });
  }
});

// ── PUT /api/courses/:id ────────────────────────────────
router.put('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json(course);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'A course with this code already exists' });
    }
    res.status(400).json({ message: err.message });
  }
});

// ── DELETE /api/courses/:id ─────────────────────────────
router.delete('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    res.json({ message: 'Course deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
