import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Plus, Trash2, BarChart3 } from 'lucide-react';
import api from '../api/axios';
import Modal from '../components/Modal';

const GRADE_COLORS = {
  'A+': 'badge-green', 'A': 'badge-green', 'B': 'badge-blue',
  'C': 'badge-amber', 'D': 'badge-amber', 'F': 'badge-red',
};

const EMPTY_FORM = { student: '', course: '', marks: '', semester: '', examType: 'Final', remarks: '' };

function calcGrade(marks) {
  const m = Number(marks);
  if (m >= 90) return 'A+';
  if (m >= 80) return 'A';
  if (m >= 70) return 'B';
  if (m >= 60) return 'C';
  if (m >= 50) return 'D';
  return 'F';
}

export default function Grades() {
  const [grades, setGrades] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({ student: '', course: '', semester: '', examType: '' });
  const [deleteId, setDeleteId] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.student)  params.student  = filters.student;
      if (filters.course)   params.course   = filters.course;
      if (filters.semester) params.semester = filters.semester;
      if (filters.examType) params.examType = filters.examType;
      const [g, s, c] = await Promise.all([
        api.get('/grades', { params }),
        api.get('/students?limit=200'),
        api.get('/courses'),
      ]);
      setGrades(g.data);
      setStudents(s.data.students || []);
      setCourses(c.data);
    } catch { toast.error('Failed to load grades'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchAll(); }, [filters]);

  const handleSave = async () => {
    if (!form.student || !form.course || !form.marks || !form.semester)
      return toast.error('Fill required fields');
    setSaving(true);
    try {
      const { data } = await api.post('/grades', { ...form, marks: Number(form.marks) });
      setGrades([data, ...grades]);
      toast.success('Grade recorded');
      setModal(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/grades/${deleteId}`);
      setGrades(grades.filter(g => g._id !== deleteId));
      toast.success('Grade deleted');
      setDeleteId(null);
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Grades & Results</h1>
          <p>{grades.length} grade records</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(EMPTY_FORM); setModal(true); }}>
          <Plus size={15} /> Add Grade
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 18, marginBottom: 22, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <select style={{ width: 200 }} value={filters.student} onChange={e => setFilters({ ...filters, student: e.target.value })}>
          <option value="">All Students</option>
          {students.map(s => <option key={s._id} value={s._id}>{s.firstName} {s.lastName} ({s.studentId})</option>)}
        </select>
        <select style={{ width: 200 }} value={filters.course} onChange={e => setFilters({ ...filters, course: e.target.value })}>
          <option value="">All Courses</option>
          {courses.map(c => <option key={c._id} value={c._id}>{c.name} ({c.courseCode})</option>)}
        </select>
        <input placeholder="Semester (e.g. 2024-S1)" style={{ width: 180 }} value={filters.semester} onChange={e => setFilters({ ...filters, semester: e.target.value })} />
        <select style={{ width: 150 }} value={filters.examType} onChange={e => setFilters({ ...filters, examType: e.target.value })}>
          <option value="">All Types</option>
          {['Midterm','Final','Quiz','Assignment'].map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        {(filters.student || filters.course || filters.semester || filters.examType) && (
          <button className="btn btn-ghost btn-sm" onClick={() => setFilters({ student: '', course: '', semester: '', examType: '' })}>Clear filters</button>
        )}
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th><th>Course</th><th>Exam Type</th>
                <th>Semester</th><th>Marks</th><th>Grade</th><th>Remarks</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40 }}><span className="spinner" style={{ margin: '0 auto' }} /></td></tr>
              ) : grades.length === 0 ? (
                <tr><td colSpan={8}><div className="empty-state"><BarChart3 size={40} /><p>No grade records found</p></div></td></tr>
              ) : grades.map(g => (
                <tr key={g._id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{g.student?.firstName} {g.student?.lastName}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{g.student?.studentId}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{g.course?.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--accent)' }}>{g.course?.courseCode}</div>
                  </td>
                  <td><span className="badge badge-purple">{g.examType}</span></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{g.semester}</td>
                  <td>
                    <span style={{ fontFamily: 'monospace', fontSize: 15, fontWeight: 700 }}>
                      {g.marks}<span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>/100</span>
                    </span>
                  </td>
                  <td><span className={`badge ${GRADE_COLORS[g.grade] || 'badge-muted'}`}>{g.grade}</span></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>{g.remarks || '—'}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => setDeleteId(g._id)}><Trash2 size={13} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Grade Modal */}
      <Modal
        isOpen={modal}
        onClose={() => { setModal(false); setForm(EMPTY_FORM); }}
        title="Record Grade"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => { setModal(false); setForm(EMPTY_FORM); }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner" /> Saving…</> : 'Save Grade'}
            </button>
          </>
        }
      >
        <div className="form-group">
          <label>Student *</label>
          <select value={form.student} onChange={e => setForm({ ...form, student: e.target.value })}>
            <option value="">Select student…</option>
            {students.map(s => <option key={s._id} value={s._id}>{s.firstName} {s.lastName} — {s.studentId}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Course *</label>
          <select value={form.course} onChange={e => setForm({ ...form, course: e.target.value })}>
            <option value="">Select course…</option>
            {courses.map(c => <option key={c._id} value={c._id}>{c.name} ({c.courseCode})</option>)}
          </select>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Marks (0–100) *</label>
            <input type="number" min={0} max={100} value={form.marks} onChange={e => setForm({ ...form, marks: e.target.value })} placeholder="85" />
          </div>
          <div className="form-group">
            <label>Exam Type</label>
            <select value={form.examType} onChange={e => setForm({ ...form, examType: e.target.value })}>
              {['Midterm','Final','Quiz','Assignment'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Semester *</label>
          <input value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} placeholder="2024-S1" />
        </div>
        <div className="form-group">
          <label>Remarks</label>
          <input value={form.remarks} onChange={e => setForm({ ...form, remarks: e.target.value })} placeholder="Optional notes…" />
        </div>
        {form.marks !== '' && (
          <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Predicted grade:</span>
            <span className={`badge ${GRADE_COLORS[calcGrade(form.marks)] || 'badge-muted'}`} style={{ fontSize: 13 }}>
              {calcGrade(form.marks)}
            </span>
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <Modal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Grade?"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setDeleteId(null)}>Cancel</button>
            <button className="btn btn-danger" onClick={handleDelete}>Yes, Delete</button>
          </>
        }
      >
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--red-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Trash2 size={26} color="var(--red)" />
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>This grade record will be permanently removed.</p>
        </div>
      </Modal>
    </div>
  );
}