import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';
import { User, Mail, Lock, UserPlus } from 'lucide-react';

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', role: 'teacher' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) return toast.error('Please fill in all fields');
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.role);
      toast.success('Account created!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const iconStyle = { position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">Edu<span>Sync</span></div>
        <p className="auth-subtitle">Create your account to get started</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <div style={{ position: 'relative' }}>
              <User size={15} style={iconStyle} />
              <input name="name" placeholder="John Smith" value={form.name} onChange={handleChange} style={{ paddingLeft: 38 }} />
            </div>
          </div>

          <div className="form-group">
            <label>Email Address</label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} style={iconStyle} />
              <input type="email" name="email" placeholder="you@school.edu" value={form.email} onChange={handleChange} style={{ paddingLeft: 38 }} />
            </div>
          </div>

          <div className="form-group">
            <label>Role</label>
            <select name="role" value={form.role} onChange={handleChange}>
              <option value="teacher">Teacher</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Password</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={iconStyle} />
                <input type="password" name="password" placeholder="••••••••" value={form.password} onChange={handleChange} style={{ paddingLeft: 38 }} />
              </div>
            </div>
            <div className="form-group">
              <label>Confirm</label>
              <div style={{ position: 'relative' }}>
                <Lock size={15} style={iconStyle} />
                <input type="password" name="confirm" placeholder="••••••••" value={form.confirm} onChange={handleChange} style={{ paddingLeft: 38 }} />
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={loading}>
            {loading ? <span className="spinner" /> : <UserPlus size={15} />}
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <hr className="auth-divider" />
        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
