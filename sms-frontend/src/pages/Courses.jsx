import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, BookOpen } from 'lucide-react';
import api from '../api/axios';
import Modal from '../components/Modal';

const EMPTY_FORM = {
  courseCode: '', name: '', description: '', credits: 3,
  instructor: '', department: '', maxStudents: 40, schedule: '', status: 'Active',
};

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/courses', { params: search ? { search } : {} });
      setCourses(data);
    } catch { toast.error('Failed to load courses'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchCourses(); }, [search]);

  const openAdd = () => { setEditing(null); setForm(EMPTY_FORM); setModal(true); };
  const openEdit = (c) => { setEditing(c._id); setForm({ ...EMPTY_FORM, ...c }); setModal(true); };
  const closeModal = () => { setModal(false); setEditing(null); setForm(EMPTY_FORM); };
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async () => {
    if (!form.courseCode || !form.name || !form.credits) return toast.error('Fill required fields');
    setSaving(true);
    try {
      if (editing) {
        const { data } = await api.put(`/courses/${editing}`, form);
        setCourses(courses.map(c => c._id === editing ? data : c));
        toast.success('Course updated');
      } else {
        const { data } = await api.post('/courses', form);
        setCourses([data, ...courses]);
        toast.success('Course added');
      }
      closeModal();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/courses/${deleteId}`);
      setCourses(courses.filter(c => c._id !== deleteId));
      toast.success('Course deleted');
      setDeleteId(null);
    } catch { toast.error('Delete failed'); }
  };

  const deptColors = ['var(--blue)', 'var(--green)', 'var(--purple)', 'var(--accent)', 'var(--red)'];
  const deptColor = (dept) => deptColors[dept ? dept.charCodeAt(0) % deptColors.length : 0];

  return (
    <div className="fade-up">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Courses</h1>
          <p>{courses.length} courses in the system</p>
        </div>
        <div className="page-header-actions">
          <div className="search-wrap">
            <Search size={15} />
            <input placeholder="Search courses…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 40, width: 220 }} />
          </div>
          <button className="btn btn-primary" onClick={openAdd}><Plus size={15} /> Add Course</button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><span className="spinner spinner-lg" /></div>
      ) : courses.length === 0 ? (
        <div className="card"><div className="empty-state"><BookOpen size={40} /><p>No courses found</p></div></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 18 }}>
          {courses.map((c) => (
            <div key={c._id} className="card" style={{ padding: 22, transition: 'transform 0.2s, box-shadow 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
              onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', color: deptColor(c.department), background: `${deptColor(c.department)}20`, padding: '3px 9px', borderRadius: 6 }}>{c.courseCode}</span>
                  <h3 style={{ fontSize: 16, marginTop: 10, fontWeight: 700 }}>{c.name}</h3>
                </div>
                <span className={`badge ${c.status === 'Active' ? 'badge-green' : 'badge-muted'}`}>{c.status}</span>
              </div>
              {c.description && <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>{c.description}</p>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
                {[['Credits', `${c.credits} cr`], ['Max Students', c.maxStudents], ['Department', c.department || '—'], ['Schedule', c.schedule || '—']].map(([k, v]) => (
                  <div key={k} style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '8px 10px' }}>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>{k}</div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{v}</div>
                  </div>
                ))}
              </div>
              {c.instructor && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: 'var(--purple-dim)', border: '1px solid var(--purple)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--purple)' }}>{c.instructor.charAt(0)}</div>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{c.instructor}</span>
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <button className="btn btn-ghost btn-sm" style={{ flex: 1, justifyContent: 'center' }} onClick={() => openEdit(c)}><Pencil size={13} /> Edit</button>
                <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(c._id)}><Trash2 size={13} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modal} onClose={closeModal} title={editing ? 'Edit Course' : 'Add New Course'}
        footer={<>
          <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <><span className="spinner" /> Saving…</> : editing ? 'Save Changes' : 'Add Course'}
          </button>
        </>}
      >
        <div className="form-row">
          <div className="form-group"><label>Course Code *</label><input name="courseCode" value={form.courseCode} onChange={handleChange} placeholder="CS101" /></div>
          <div className="form-group"><label>Credits *</label><input type="number" name="credits" value={form.credits} onChange={handleChange} min={1} max={6} /></div>
        </div>
        <div className="form-group"><label>Course Name *</label><input name="name" value={form.name} onChange={handleChange} placeholder="Introduction to Computer Science" /></div>
        <div className="form-group"><label>Description</label><input name="description" value={form.description} onChange={handleChange} placeholder="Brief course overview…" /></div>
        <div className="form-row">
          <div className="form-group"><label>Instructor</label><input name="instructor" value={form.instructor} onChange={handleChange} placeholder="Dr. Jane Smith" /></div>
          <div className="form-group"><label>Department</label><input name="department" value={form.department} onChange={handleChange} placeholder="Computer Science" /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Max Students</label><input type="number" name="maxStudents" value={form.maxStudents} onChange={handleChange} min={1} /></div>
          <div className="form-group"><label>Schedule</label><input name="schedule" value={form.schedule} onChange={handleChange} placeholder="Mon/Wed 9:00–10:30 AM" /></div>
        </div>
        <div className="form-group"><label>Status</label>
          <select name="status" value={form.status} onChange={handleChange}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </Modal>

      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Course?"
        footer={<>
          <button className="btn btn-ghost" onClick={() => setDeleteId(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={handleDelete}>Yes, Delete</button>
        </>}
      >
        <div style={{ textAlign: 'center', padding: '10px 0' }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--red-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Trash2 size={26} color="var(--red)" />
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>This will permanently remove the course from the system.</p>
        </div>
      </Modal>
    </div>
  );
}