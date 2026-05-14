const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Attendance = require('../models/Attendance');

// ── GET /api/attendance ─────────────────────────────────
router.get('/', auth, async (req, res) => {
  try {
    const { student, course, date, status } = req.query;
    const query = {};

    if (student) query.student = student;
    if (course)  query.course  = course;
    if (status)  query.status  = status;

    if (date) {
      const d = new Date(date);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      query.date = { $gte: d, $lt: next };
    }

    const records = await Attendance.find(query)
      .populate('student', 'firstName lastName studentId')
      .populate('course', 'name courseCode')
      .populate('markedBy', 'name')
      .sort({ date: -1 });

    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/attendance ────────────────────────────────
router.post('/', auth, async (req, res) => {
  try {
    const record = await Attendance.create({ ...req.body, markedBy: req.user.id });
    await record.populate('student', 'firstName lastName studentId');
    await record.populate('course', 'name courseCode');
    res.status(201).json(record);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── POST /api/attendance/bulk ───────────────────────────
router.post('/bulk', auth, async (req, res) => {
  try {
    const { records } = req.body;

    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ message: 'No records provided' });
    }

    const withUser = records.map((r) => ({ ...r, markedBy: req.user.id }));
    await Attendance.insertMany(withUser, { ordered: false });

    res.status(201).json({
      message: `Attendance saved for ${records.length} students`,
      count: records.length,
    });
  } catch (err) {
    // ordered: false means partial inserts are possible; still return success for what was saved
    if (err.name === 'BulkWriteError') {
      return res.status(207).json({ message: 'Some records were saved, some failed', error: err.message });
    }
    res.status(400).json({ message: err.message });
  }
});

// ── PUT /api/attendance/:id ─────────────────────────────
router.put('/:id', auth, async (req, res) => {
  try {
    const record = await Attendance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    )
      .populate('student', 'firstName lastName studentId')
      .populate('course', 'name courseCode');

    if (!record) return res.status(404).json({ message: 'Record not found' });
    res.json(record);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ── GET /api/attendance/stats/:studentId ────────────────
router.get('/stats/:studentId', auth, async (req, res) => {
  try {
    const stats = await Attendance.aggregate([
      {
        $match: { student: new mongoose.Types.ObjectId(req.params.studentId) },
      },
      {
        $group: { _id: '$status', count: { $sum: 1 } },
      },
    ]);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
