'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldAlert,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { clearStoredSession, saveStoredSession } from '@/lib/authSession';

const REASON_MESSAGES = {
  revoked: {
    type: 'error',
    text: 'Your account access has been revoked by the administrator. Please call 0947257165 for help.',
  },
  deleted: {
    type: 'error',
    text: 'Your account could not be found or has been removed. Please log in with another account or create a new one.',
  },
  inactive: {
    type: 'warning',
    text: 'Your account is currently inactive or pending approval. Please wait up to 5 hours or call 0947257165.',
  },
  expired: {
    type: 'warning',
    text: 'Your subscription has expired. Please renew your plan or call 0947257165.',
  },
};

export default function ProLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null); // { type: 'error' | 'warning', text: string }

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const reason = params.get('reason');
    if (reason && REASON_MESSAGES[reason]) {
      setAlert(REASON_MESSAGES[reason]);
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (!form.email.trim() || !form.password) {
      setAlert({ type: 'error', text: 'Please enter both your email address and password.' });
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/pro-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ action: 'login', email: form.email, password: form.password }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to sign in. Please check your email and password.');
      }

      if (!data.accessActive) {
        clearStoredSession();
        const type = data.status === 'revoked' || data.status === 'deleted' ? 'error' : 'warning';
        setAlert({
          type,
          text: data.message || 'Your account is pending approval. Please wait up to 5 hours or call 0947257165.',
        });
        return;
      }

      saveStoredSession({
        account: data.account,
        subscription: data.subscription,
        accessActive: data.accessActive,
        loggedInAt: new Date().toISOString(),
      });

      router.push('/');
    } catch (err) {
      setAlert({ type: 'error', text: err.message || 'Login failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container auth-page">
      <div className="auth-split-card auth-card-enter">
        {/* Left Welcome Panel */}
        <section className="auth-welcome-panel" aria-label="Welcome to Kolfe Study 2027">
          <div className="auth-panel-orb orb-a" aria-hidden="true" />
          <div className="auth-panel-orb orb-b" aria-hidden="true" />
          <div className="auth-panel-sparkles" aria-hidden="true">
            <span>✦</span>
            <span>❄</span>
            <span>✦</span>
          </div>

          <div className="anim-fade-up">
            <div className="auth-brand-row">
              <img src="/icon.png" alt="Kolfe Study Logo" />
              <div>
                <strong>Kolfe Study</strong>
                <span>Official Learning Portal</span>
              </div>
            </div>

            <span className="welcome-2027-badge">
              <Sparkles size={14} /> Merry Christmas &amp; Happy 2027
            </span>

            <h1>Celebrate the holiday &amp; start 2027 strong.</h1>
            <p>
              Wishing you a joyful Christmas Holiday and a bright New Year 2027! Log in to access past exams, textbooks, AI tools, and our student community.
            </p>
          </div>

          <div className="auth-features">
            <div className="auth-feature-item anim-fade-up anim-d1">
              <span className="auth-feature-icon"><FileText size={17} /></span>
              <span>School &amp; National Past Exam Papers</span>
            </div>
            <div className="auth-feature-item anim-fade-up anim-d2">
              <span className="auth-feature-icon"><BookOpen size={17} /></span>
              <span>Grade-wise Textbooks &amp; Short Notes</span>
            </div>
            <div className="auth-feature-item anim-fade-up anim-d3">
              <span className="auth-feature-icon"><MessageCircle size={17} /></span>
              <span>Ask AI, Challenges &amp; Community Chat</span>
            </div>
          </div>

          <div className="auth-support-strip anim-fade-up anim-d4">
            <span>Need approval or help?</span>
            <a href="tel:0947257165">
              <Phone size={14} /> Call 0947 257 165
            </a>
          </div>
        </section>

        {/* Right Login Form Panel */}
        <section className="auth-form-panel">
          <div className="auth-form-header anim-fade-up anim-d1">
            <span className="welcome-2027-badge light">Student Login</span>
            <h2>Welcome back</h2>
            <p>Enter your email and password to continue studying.</p>
          </div>

          <form onSubmit={handleSubmit} className="anim-fade-up anim-d2" style={{ display: 'grid', gap: '1.05rem' }}>
            <div>
              <label htmlFor="login-email" className="auth-label">Email address</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Mail size={17} /></span>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="student@email.com"
                  className="auth-input"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="auth-label">Password</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Lock size={17} /></span>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className="auth-input has-toggle"
                  required
                />
                <button
                  type="button"
                  className="auth-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {alert && (
              <div className={`auth-alert ${alert.type} auth-alert-anim`} role="alert">
                {alert.type === 'warning' ? <ShieldAlert size={18} /> : <AlertCircle size={18} />}
                <span>{alert.text}</span>
              </div>
            )}

            <button type="submit" disabled={loading} className={`btn-primary auth-submit-btn${loading ? ' is-loading' : ''}`}>
              {loading ? (
                'Checking account...'
              ) : (
                <>
                  <span>Log in to Kolfe Study</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="auth-divider anim-fade-up anim-d3">New student?</div>

          <Link href="/pro-account" className="auth-switch-link anim-fade-up anim-d3">
            <UserPlus size={17} />
            <span>Create a New Pro Account</span>
          </Link>

          <div className="auth-steps-mini anim-fade-up anim-d4" aria-label="How it works">
            <div className="auth-step-mini">
              <strong>1</strong>
              <div>Create account &amp; choose plan</div>
            </div>
            <div className="auth-step-mini">
              <strong>2</strong>
              <div>Pay via Telebirr &amp; add Txn</div>
            </div>
            <div className="auth-step-mini">
              <strong>3</strong>
              <div>Get approved &amp; start learning</div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
