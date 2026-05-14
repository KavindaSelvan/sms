import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Users, X } from 'lucide-react';
import api from '../api/axios';

const EMPTY_FORM = {
  studentId: '', firstName: '', lastName: '', email: '',
  phone: '', dateOfBirth: '', gender: '', address: '', status: 'Active', courses: [],
};

const statusBadge = (status) => {
  const map = { Active: 'badge-green', Inactive: 'badge-muted', Graduated: 'badge-blue' };
  return <span className={`badge ${map[status] || 'badge-muted'}`}>{status}</span>;
};

// Inline portal modal — no external component needed
function PortalModal({ isOpen, onClose, title, children, footer }) {
  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const overlay = {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)',
    zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
  };
  const box = {
    background: '#0f1623', border: '1px solid #263650', borderRadius: 18,
    width: '100%', maxWidth: 560, maxHeight: '85vh',
    display: 'flex', flexDirection: 'column', boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
    overflow: 'hidden',
  };
  const header = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '20px 24px', borderBottom: '1px solid #1e2d45',
    flexShrink: 0, background: '#0f1623',
  };
  const body   = { padding: 24, overflowY: 'auto', flex: 1 };
  const foot   = {
    display: 'flex', gap: 10, justifyContent: 'flex-end',
    padding: '16px 24px', borderTop: '1px solid #1e2d45',
    flexShrink: 0, background: '#0f1623',
  };

  return createPortal(
    <div style={overlay} onClick={onClose}>
      <div style={box} onClick={e => e.stopPropagation()}>
        <div style={header}>
          <h3 style={{ fontFamily: 'Syne,sans-serif', fontSize: 18, fontWeight: 700, color: '#e2eaf8', margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: '#161e2e', border: '1px solid #1e2d45', color: '#7a90b8', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <X size={15} />
          </button>
        </div>
        <div style={body}>{children}</div>
        {footer && <div style={foot}>{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export default function Students() {
  const [students, setStudents]         = useState([]);
  const [allCourses, setAllCourses]     = useState([]);
  const [total, setTotal]               = useState(0);
  const [pages, setPages]               = useState(1);
  const [page, setPage]                 = useState(1);
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading]           = useState(true);
  const [modal, setModal]               = useState(false);
  const [editing, setEditing]           = useState(null);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [saving, setSaving]             = useState(false);
  const [deleteId, setDeleteId]         = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/students', { params });
      setStudents(data.students || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      toast.error('Failed to load students');
      console.error(err);
    } finally { setLoading(false); }
  };

  const fetchCourses = async () => {
    try {
      const { data } = await api.get('/courses');
      setAllCourses(data || []);
    } catch (err) { console.error('Courses load error:', err); }
  };

  useEffect(() => { fetchStudents(); }, [page, search, statusFilter]);
  useEffect(() => { fetchCourses(); }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setModal(true);
  };

  const openEdit = (s) => {
    setEditing(s._id);
    setForm({
      studentId:  s.studentId  || '',
      firstName:  s.firstName  || '',
      lastName:   s.lastName   || '',
      email:      s.email      || '',
      phone:      s.phone      || '',
      dateOfBirth: s.dateOfBirth ? s.dateOfBirth.substring(0, 10) : '',
      gender:     s.gender     || '',
      address:    s.address    || '',
      status:     s.status     || 'Active',
      courses:    s.courses ? s.courses.map(c => typeof c === 'object' ? c._id : c) : [],
    });
    setModal(true);
  };

  const closeModal = () => { setModal(false); setEditing(null); setForm({ ...EMPTY_FORM }); };

  const handleChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const toggleCourse = (courseId) => {
    setForm(prev => ({
      ...prev,
      courses: prev.courses.includes(courseId)
        ? prev.courses.filter(c => c !== courseId)
        : [...prev.courses, courseId],
    }));
  };

  const handleSave = async () => {
    // Validate
    if (!form.firstName.trim()) return toast.error('First name is required');
    if (!form.lastName.trim())  return toast.error('Last name is required');
    if (!form.studentId.trim()) return toast.error('Student ID is required');
    if (!form.email.trim())     return toast.error('Email is required');

    const payload = {
      ...form,
      firstName:  form.firstName.trim(),
      lastName:   form.lastName.trim(),
      studentId:  form.studentId.trim(),
      email:      form.email.trim(),
      courses:    form.courses.filter(id => id && id.length === 24),
    };

    console.log('Saving student payload:', payload);
    setSaving(true);

    try {
      if (editing) {
        const { data } = await api.put(`/students/${editing}`, payload);
        setStudents(prev => prev.map(s => s._id === editing ? data : s));
        toast.success('Student updated!');
      } else {
        const { data } = await api.post('/students', payload);
        toast.success('Student added!');
        fetchStudents();
      }
      closeModal();
    } catch (err) {
      console.error('Save error:', err.response || err);
      toast.error(err.response?.data?.message || err.message || 'Failed to save student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/students/${deleteId}`);
      toast.success('Student deleted');
      setDeleteId(null);
      fetchStudents();
    } catch (err) {
      toast.error('Delete failed');
      console.error(err);
    }
  };

  return (
    <div className="fade-up">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Students</h1>
          <p>{total} total students enrolled</p>
        </div>
        <div className="page-header-actions">
          <div className="search-wrap">
            <Search size={15} />
            <input
              placeholder="Search students…"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              style={{ paddingLeft: 40, width: 220 }}
            />
          </div>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} style={{ width: 140 }}>
            <option value="">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Graduated">Graduated</option>
          </select>
          <button className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add Student
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th><th>ID</th><th>Email</th><th>Courses</th>
                <th>Status</th><th>Enrolled</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: 40 }}>
                  <span className="spinner" style={{ margin: '0 auto' }} />
                </td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={7}>
                  <div className="empty-state"><Users size={40} /><p>No students found</p></div>
                </td></tr>
              ) : students.map((s) => (
                <tr key={s._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--blue-dim)', border: '1px solid var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, color: 'var(--blue)', flexShrink: 0 }}>
                        {s.firstName[0]}{s.lastName[0]}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{s.firstName} {s.lastName}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{s.gender || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td><span style={{ fontFamily: 'monospace', fontSize: 12.5, color: 'var(--accent)' }}>{s.studentId}</span></td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{s.email}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {s.courses && s.courses.length > 0
                        ? s.courses.map(c => (
                            <span key={c._id || c} className="badge badge-blue" style={{ fontSize: 10 }}>
                              {c.courseCode || c}
                            </span>
                          ))
                        : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>None</span>
                      }
                    </div>
                  </td>
                  <td>{statusBadge(s.status)}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>
                    {new Date(s.enrollmentDate || s.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(s)}><Pencil size={13} /></button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDeleteId(s._id)}><Trash2 size={13} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="pagination" style={{ padding: '14px 18px' }}>
            <button className="page-btn" onClick={() => setPage(p => p - 1)} disabled={page === 1}>← Prev</button>
            {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
              <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" onClick={() => setPage(p => p + 1)} disabled={page === pages}>Next →</button>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <PortalModal
        isOpen={modal}
        onClose={closeModal}
        title={editing ? 'Edit Student' : 'Add New Student'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={closeModal}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner" /> Saving…</> : editing ? 'Save Changes' : 'Add Student'}
            </button>
          </>
        }
      >
        <div className="form-row">
          <div className="form-group"><label>First Name *</label><input name="firstName" value={form.firstName} onChange={handleChange} placeholder="John" /></div>
          <div className="form-group"><label>Last Name *</label><input name="lastName" value={form.lastName} onChange={handleChange} placeholder="Doe" /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Student ID *</label><input name="studentId" value={form.studentId} onChange={handleChange} placeholder="STU-2024-001" /></div>
          <div className="form-group"><label>Email *</label><input type="email" name="email" value={form.email} onChange={handleChange} placeholder="john@school.edu" /></div>
        </div>
        <div className="form-row">
          <div className="form-group"><label>Phone</label><input name="phone" value={form.phone} onChange={handleChange} placeholder="+94 77 123 4567" /></div>
          <div className="form-group"><label>Date of Birth</label><input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} /></div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Gender</label>
            <select name="gender" value={form.gender} onChange={handleChange}>
              <option value="">Select gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="form-group">
            <label>Status</label>
            <select name="status" value={form.status} onChange={handleChange}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Address</label>
          <input name="address" value={form.address} onChange={handleChange} placeholder="123 Main St, City" />
        </div>

        {/* Course Enrollment */}
        <div className="form-group">
          <label>Enroll in Courses</label>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Click to enroll / unenroll</p>
          {allCourses.length === 0 ? (
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>No courses found. Add courses first.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {allCourses.map(c => {
                const enrolled = form.courses.includes(c._id);
                return (
                  <button key={c._id} type="button" onClick={() => toggleCourse(c._id)}
                    style={{
                      padding: '7px 14px', borderRadius: 8, fontSize: 12.5, fontWeight: 600,
                      border: `1.5px solid ${enrolled ? 'var(--accent)' : 'var(--border)'}`,
                      background: enrolled ? 'var(--accent-dim)' : 'var(--bg-elevated)',
                      color: enrolled ? 'var(--accent)' : 'var(--text-secondary)',
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                  >
                    {enrolled ? '✓ ' : ''}{c.courseCode} — {c.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PortalModal>

      {/* Delete Confirm */}
      <PortalModal
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Student?"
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
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>This action cannot be undone.</p>
        </div>
      </PortalModal>
    </div>
  );
}