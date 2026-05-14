import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { ClipboardList, CheckCircle, Save } from 'lucide-react';
import api from '../api/axios';

const STATUS_CONFIG = {
  Present: { badge: 'badge-green',  color: 'var(--green)' },
  Absent:  { badge: 'badge-red',    color: 'var(--red)' },
  Late:    { badge: 'badge-amber',  color: 'var(--accent)' },
  Excused: { badge: 'badge-blue',   color: 'var(--blue)' },
};

export default function Attendance() {
  const [courses, setCourses]               = useState([]);
  const [allStudents, setAllStudents]       = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [records, setRecords]               = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [saving, setSaving]                 = useState(false);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedDate, setSelectedDate]     = useState(new Date().toISOString().split('T')[0]);
  const [markMap, setMarkMap]               = useState({});
  const [viewMode, setViewMode]             = useState('mark');
  const [histFilters, setHistFilters]       = useState({ student: '', course: '', date: '' });

  // Load courses + all students on mount
  useEffect(() => {
    const load = async () => {
      try {
        const [c, s] = await Promise.all([
          api.get('/courses'),
          api.get('/students?limit=500'),
        ]);
        setCourses(c.data);
        setAllStudents(s.data.students || []);
      } catch { toast.error('Failed to load data'); }
    };
    load();
  }, []);

  // When course changes → fetch ONLY students enrolled in that course
  useEffect(() => {
    if (!selectedCourse) {
      setEnrolledStudents([]);
      setMarkMap({});
      return;
    }
    const load = async () => {
      setLoadingStudents(true);
      try {
        const { data } = await api.get('/students', {
          params: { courseId: selectedCourse, limit: 500 }
        });
        const active = (data.students || []).filter(s => s.status === 'Active');
        setEnrolledStudents(active);
        // Default all to Present
        const map = {};
        active.forEach(s => { map[s._id] = 'Present'; });
        setMarkMap(map);
      } catch {
        toast.error('Failed to load students for this course');
      } finally {
        setLoadingStudents(false);
      }
    };
    load();
  }, [selectedCourse]);

  // Load history when switching to history tab
  useEffect(() => {
    if (viewMode !== 'history') return;
    const load = async () => {
      setLoadingHistory(true);
      try {
        const params = {};
        if (histFilters.student) params.student = histFilters.student;
        if (histFilters.course)  params.course  = histFilters.course;
        if (histFilters.date)    params.date    = histFilters.date;
        const { data } = await api.get('/attendance', { params });
        setRecords(data);
      } catch { toast.error('Failed to load history'); }
      finally { setLoadingHistory(false); }
    };
    load();
  }, [viewMode, histFilters]);

  const setStatus = (studentId, status) =>
    setMarkMap(m => ({ ...m, [studentId]: status }));

  const handleBulkSave = async () => {
    if (!selectedCourse) return toast.error('Select a course first');
    if (enrolledStudents.length === 0) return toast.error('No students enrolled in this course');
    const recs = enrolledStudents.map(s => ({
      student: s._id,
      course: selectedCourse,
      date: selectedDate,
      status: markMap[s._id] || 'Present',
    }));
    setSaving(true);
    try {
      await api.post('/attendance/bulk', { records: recs });
      toast.success(`Attendance saved for ${recs.length} students ✅`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally { setSaving(false); }
  };

  const summary = Object.values(markMap).reduce(
    (acc, s) => { acc[s] = (acc[s] || 0) + 1; return acc; }, {}
  );

  const selectedCourseName = courses.find(c => c._id === selectedCourse)?.name || '';

  return (
    <div className="fade-up">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-text">
          <h1>Attendance</h1>
          <p>Mark and track student attendance</p>
        </div>
        <div className="page-header-actions">
          <button
            className={`btn ${viewMode === 'mark' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setViewMode('mark')}
          >
            <CheckCircle size={15} /> Mark Attendance
          </button>
          <button
            className={`btn ${viewMode === 'history' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setViewMode('history')}
          >
            <ClipboardList size={15} /> View History
          </button>
        </div>
      </div>

      {viewMode === 'mark' ? (
        <>
          {/* Course + Date selector */}
          <div className="card" style={{ padding: 20, marginBottom: 22 }}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 280 }}>
                <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)' }}>
                  Select Course *
                </label>
                <select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}>
                  <option value="">— Choose a course —</option>
                  {courses.filter(c => c.status === 'Active').map(c => (
                    <option key={c._id} value={c._id}>{c.name} ({c.courseCode})</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)' }}>
                  Date *
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={e => setSelectedDate(e.target.value)}
                  style={{ width: 170 }}
                />
              </div>

              {/* Summary badges + Save button */}
              {enrolledStudents.length > 0 && (
                <div style={{ display: 'flex', gap: 10, marginLeft: 'auto', alignItems: 'center', flexWrap: 'wrap' }}>
                  {Object.entries(summary).map(([status, count]) => (
                    <div key={status} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 12px' }}>
                      <span className={`badge ${STATUS_CONFIG[status]?.badge}`}>{status}</span>
                      <span style={{ fontWeight: 700, fontSize: 16 }}>{count}</span>
                    </div>
                  ))}
                  <button className="btn btn-primary" onClick={handleBulkSave} disabled={saving}>
                    {saving ? <span className="spinner" /> : <Save size={15} />}
                    {saving ? 'Saving…' : 'Save Attendance'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Student list */}
          {!selectedCourse ? (
            <div className="card">
              <div className="empty-state">
                <ClipboardList size={40} />
                <p>Select a course above to start marking attendance</p>
              </div>
            </div>
          ) : loadingStudents ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
              <span className="spinner spinner-lg" />
            </div>
          ) : enrolledStudents.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <ClipboardList size={40} />
                <p style={{ marginBottom: 8 }}>No active students enrolled in <strong>{selectedCourseName}</strong></p>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Go to <strong>Students</strong> → Edit a student → Enroll them in this course
                </p>
              </div>
            </div>
          ) : (
            <div className="card">
              <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{selectedCourseName}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{enrolledStudents.length} students</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Student</th>
                      <th>Student ID</th>
                      <th style={{ textAlign: 'center' }}>Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrolledStudents.map((s, i) => (
                      <tr key={s._id}>
                        <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: 12 }}>{i + 1}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: 8, background: 'var(--blue-dim)', border: '1px solid var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 12, color: 'var(--blue)', flexShrink: 0 }}>
                              {s.firstName[0]}{s.lastName[0]}
                            </div>
                            <span style={{ fontWeight: 600 }}>{s.firstName} {s.lastName}</span>
                          </div>
                        </td>
                        <td><span style={{ fontFamily: 'monospace', fontSize: 12.5, color: 'var(--accent)' }}>{s.studentId}</span></td>
                        <td>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                            {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
                              const active = markMap[s._id] === status;
                              return (
                                <button
                                  key={status}
                                  onClick={() => setStatus(s._id, status)}
                                  style={{
                                    padding: '6px 14px', borderRadius: 7,
                                    fontSize: 12, fontWeight: 600,
                                    border: `1.5px solid ${active ? cfg.color : 'var(--border)'}`,
                                    background: active ? `${cfg.color}22` : 'var(--bg-elevated)',
                                    color: active ? cfg.color : 'var(--text-secondary)',
                                    cursor: 'pointer', transition: 'all 0.15s',
                                  }}
                                >
                                  {status}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        /* History view */
        <>
          <div className="card" style={{ padding: 18, marginBottom: 22, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <select style={{ width: 200 }} value={histFilters.student} onChange={e => setHistFilters({ ...histFilters, student: e.target.value })}>
              <option value="">All Students</option>
              {allStudents.map(s => <option key={s._id} value={s._id}>{s.firstName} {s.lastName}</option>)}
            </select>
            <select style={{ width: 200 }} value={histFilters.course} onChange={e => setHistFilters({ ...histFilters, course: e.target.value })}>
              <option value="">All Courses</option>
              {courses.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <input type="date" style={{ width: 160 }} value={histFilters.date} onChange={e => setHistFilters({ ...histFilters, date: e.target.value })} />
            {(histFilters.student || histFilters.course || histFilters.date) && (
              <button className="btn btn-ghost btn-sm" onClick={() => setHistFilters({ student: '', course: '', date: '' })}>Clear</button>
            )}
          </div>

          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Student</th><th>Course</th><th>Date</th><th>Status</th><th>Remarks</th></tr>
                </thead>
                <tbody>
                  {loadingHistory ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40 }}>
                      <span className="spinner" style={{ margin: '0 auto' }} />
                    </td></tr>
                  ) : records.length === 0 ? (
                    <tr><td colSpan={5}>
                      <div className="empty-state"><ClipboardList size={40} /><p>No attendance records found</p></div>
                    </td></tr>
                  ) : records.map(r => (
                    <tr key={r._id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.student?.firstName} {r.student?.lastName}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{r.student?.studentId}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{r.course?.name}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--accent)' }}>{r.course?.courseCode}</div>
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                        {new Date(r.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                      <td><span className={`badge ${STATUS_CONFIG[r.status]?.badge || 'badge-muted'}`}>{r.status}</span></td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>{r.remarks || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}