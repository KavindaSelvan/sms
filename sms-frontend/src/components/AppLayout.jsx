import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, BookOpen, BarChart3,
  ClipboardList, LogOut, GraduationCap,
} from 'lucide-react';

const navItems = [
  { to: '/',           icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/students',   icon: Users,           label: 'Students' },
  { to: '/courses',    icon: BookOpen,        label: 'Courses' },
  { to: '/grades',     icon: BarChart3,       label: 'Grades & Results' },
  { to: '/attendance', icon: ClipboardList,   label: 'Attendance' },
];

const pageTitles = {
  '/':           'Dashboard',
  '/students':   'Students',
  '/courses':    'Courses',
  '/grades':     'Grades & Results',
  '/attendance': 'Attendance',
};

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const pageTitle = pageTitles[location.pathname] || 'EduSync';
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div className="app-layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>Edu<span>Sync</span></h2>
          <p>Management System</p>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
            <button
              onClick={logout}
              title="Logout"
              style={{ background: 'none', color: 'var(--text-muted)', padding: 4, borderRadius: 6, transition: 'color 0.15s' }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--red)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GraduationCap size={18} color="var(--accent)" />
            <span className="topbar-title">{pageTitle}</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-date">{today}</span>
          </div>
        </header>

        <main className="content-area">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
