const mongoose = require('mongoose');

const gradeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student is required'],
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    marks: {
      type: Number,
      required: [true, 'Marks are required'],
      min: 0,
      max: 100,
    },
    grade: {
      type: String,
      enum: ['A+', 'A', 'B', 'C', 'D', 'F'],
    },
    semester: {
      type: String,
      required: [true, 'Semester is required'],
      trim: true,
    },
    examType: {
      type: String,
      enum: ['Midterm', 'Final', 'Quiz', 'Assignment'],
      default: 'Final',
    },
    remarks: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Auto-calculate letter grade before saving
gradeSchema.pre('save', function (next) {
  const m = this.marks;
  if (m >= 90)      this.grade = 'A+';
  else if (m >= 80) this.grade = 'A';
  else if (m >= 70) this.grade = 'B';
  else if (m >= 60) this.grade = 'C';
  else if (m >= 50) this.grade = 'D';
  else              this.grade = 'F';
  next();
});

// Also recalculate on findOneAndUpdate
gradeSchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (update.marks !== undefined) {
    const m = update.marks;
    if (m >= 90)      update.grade = 'A+';
    else if (m >= 80) update.grade = 'A';
    else if (m >= 70) update.grade = 'B';
    else if (m >= 60) update.grade = 'C';
    else if (m >= 50) update.grade = 'D';
    else              update.grade = 'F';
  }
  next();
});

module.exports = mongoose.models.Grade      || mongoose.model('Grade', gradeSchema);