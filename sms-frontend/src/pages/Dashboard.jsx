import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, BookOpen, BarChart3, ClipboardList, TrendingUp, ArrowRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import api from '../api/axios';

const GRADE_COLORS = {
  'A+': '#10b981', 'A': '#34d399', 'B': '#38bdf8',
  'C': '#f59e0b', 'D': '#f97316', 'F': '#f43f5e',
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 8, padding: '10px 14px' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 4 }}>{label}</p>
        <p style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 16 }}>{payload[0].value} students</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, graduated: 0 });
  const [courses, setCourses] = useState([]);
  const [gradeDist, setGradeDist] = useState([]);
  const [recentStudents, setRecentStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c, g, r] = await Promise.all([
          api.get('/students/stats/overview'),
          api.get('/courses'),
          api.get('/grades/stats/distribution'),
          api.get('/students?limit=5'),
        ]);
        setStats(s.data);
        setCourses(c.data);
        setGradeDist(g.data.map(d => ({ grade: d._id, count: d.count })));
        setRecentStudents(r.data.students || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statCards = [
    { label: 'Total Students', value: stats.total,     icon: Users,         color: 'var(--blue)',   bg: 'var(--blue-dim)' },
    { label: 'Active',         value: stats.active,    icon: TrendingUp,    color: 'var(--green)',  bg: 'var(--green-dim)' },
    { label: 'Courses',        value: courses.length,  icon: BookOpen,      color: 'var(--accent)', bg: 'var(--accent-dim)' },
    { label: 'Graduated',      value: stats.graduated, icon: BarChart3,     color: 'var(--purple)', bg: 'var(--purple-dim)' },
  ];

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 14 }}>
      <span className="spinner spinner-lg" />
      <span style={{ color: 'var(--text-secondary)' }}>Loading dashboard…</span>
    </div>
  );

  return (
    <div className="fade-up">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Dashboard</h1>
          <p>Overview of your institution's data</p>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="stats-grid">
        {statCards.map(({ label, value, icon: Icon, color, bg }) => (
          <div className="stat-card" key={label}>
            <div className="stat-icon" style={{ background: bg }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <h3 style={{ color }}>{value}</h3>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts + Recent ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22 }}>

        {/* Grade Distribution Chart */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h3 style={{ fontSize: 16 }}>Grade Distribution</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 2 }}>All exams combined</p>
            </div>
            <Link to="/grades" style={{ color: 'var(--accent)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {gradeDist.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={gradeDist} barSize={36}>
                <XAxis dataKey="grade" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {gradeDist.map((entry) => (
                    <Cell key={entry.grade} fill={GRADE_COLORS[entry.grade] || 'var(--blue)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <BarChart3 size={36} />
              <p>No grade data yet</p>
            </div>
          )}
        </div>

        {/* Recent Students */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h3 style={{ fontSize: 16 }}>Recent Students</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 2 }}>Last enrolled</p>
            </div>
            <Link to="/students" style={{ color: 'var(--accent)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {recentStudents.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {recentStudents.map((s) => (
                <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 9, transition: 'background 0.15s', cursor: 'default' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--blue-dim)', border: '1px solid var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13, color: 'var(--blue)', flexShrink: 0 }}>
                    {s.firstName.charAt(0)}{s.lastName.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.firstName} {s.lastName}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{s.studentId}</div>
                  </div>
                  <span className={`badge ${s.status === 'Active' ? 'badge-green' : s.status === 'Graduated' ? 'badge-blue' : 'badge-muted'}`}>
                    {s.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px 0' }}>
              <Users size={36} />
              <p>No students yet</p>
            </div>
          )}
        </div>

        {/* Course Overview */}
        <div className="card" style={{ padding: 24, gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h3 style={{ fontSize: 16 }}>Active Courses</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 12, marginTop: 2 }}>{courses.filter(c => c.status === 'Active').length} courses running</p>
            </div>
            <Link to="/courses" style={{ color: 'var(--accent)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
              Manage <ArrowRight size={13} />
            </Link>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
            {courses.slice(0, 6).map((c) => (
              <div key={c._id} style={{ background: 'var(--bg-elevated)', borderRadius: 10, padding: '14px 16px', border: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--accent)', background: 'var(--accent-dim)', padding: '3px 8px', borderRadius: 5 }}>
                    {c.courseCode}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.credits} cr</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.name}</div>
                {c.instructor && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>{c.instructor}</div>}
              </div>
            ))}
            {courses.length === 0 && (
              <div style={{ color: 'var(--text-muted)', fontSize: 13, padding: '20px 0' }}>No courses added yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
