'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Mail,
  Newspaper,
  Phone,
  Receipt,
  School,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import { SESSION_CHANGED_EVENT, readStoredSession } from '@/lib/authSession';

const TELEBIRR_NUMBER = '0947257165';

const proPlans = [
  {
    id: 'monthly',
    name: 'Monthly',
    amount: 30,
    period: 'month',
    durationMonths: 1,
    description: 'Flexible access for your everyday study routine.',
    note: 'Pay month by month',
  },
  {
    id: 'yearly',
    name: 'Yearly',
    amount: 200,
    period: 'year',
    durationMonths: 12,
    description: 'Best value for the full 2027 academic year.',
    note: 'Save 160 ETB compared with monthly',
    badge: 'Best value',
  },
];

const proBenefits = [
  {
    icon: FileText,
    title: 'Past exam library',
    text: 'Prepare with school and national exam papers arranged by grade and subject.',
    color: '#6366f1',
  },
  {
    icon: BookOpen,
    title: 'Digital textbooks',
    text: 'Open curriculum textbooks and revision materials whenever you need them.',
    color: '#8b5cf6',
  },
  {
    icon: BrainCircuit,
    title: 'AI study tools',
    text: 'Use guided AI tools to understand difficult topics and revise with confidence.',
    color: '#0ea5e9',
  },
  {
    icon: Trophy,
    title: 'Study challenges',
    text: 'Keep your momentum with academic challenges designed for active learners.',
    color: '#f59e0b',
  },
  {
    icon: Newspaper,
    title: 'School updates',
    text: 'Stay informed about important school news and academic announcements.',
    color: '#ec4899',
  },
  {
    icon: ShieldCheck,
    title: 'One trusted account',
    text: 'Your approved Pro account keeps all your learning resources in one place.',
    color: '#10b981',
  },
];

export default function ProAccountPage() {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    schoolName: '',
    password: '',
    transactionNumber: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);
  const [copied, setCopied] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('monthly');

  const selectedPlan = proPlans.find((plan) => plan.id === selectedPlanId) || proPlans[0];

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncSession = () => {
      setSession(readStoredSession());
    };
    syncSession();
    window.addEventListener(SESSION_CHANGED_EVENT, syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener(SESSION_CHANGED_EVENT, syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const choosePlan = (planId) => {
    setSelectedPlanId(planId);
    window.setTimeout(() => {
      document.getElementById('create-account')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 0);
  };

  const copyTelebirrNumber = async () => {
    try {
      await navigator.clipboard.writeText(TELEBIRR_NUMBER);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError('Unable to copy the Telebirr number. Please copy it manually: 0947257165.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (!form.fullName.trim() || !form.email.trim() || !form.password || !form.transactionNumber.trim()) {
        throw new Error('Please fill in your full name, email, password, and Telebirr transaction number.');
      }

      const response = await fetch('/api/pro-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          schoolName: form.schoolName,
          password: form.password,
          transactionNumber: form.transactionNumber,
          plan: selectedPlan.id,
          amount: selectedPlan.amount,
          durationMonths: selectedPlan.durationMonths,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Unable to create account or save payment.');
      }

      setMessage(`Your ${selectedPlan.name.toLowerCase()} account request (${selectedPlan.amount} ETB) was submitted successfully!`);
      setForm({
        fullName: '',
        email: '',
        phone: '',
        schoolName: '',
        password: '',
        transactionNumber: '',
      });
    } catch (err) {
      setError(err.message || 'Unable to create account or save payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container" style={{ paddingTop: '2.5rem', paddingBottom: '4rem' }}>
      <section className="pro-hero anim-fade-up">
        <div className="auth-panel-orb orb-a" aria-hidden="true" />
        <div className="auth-panel-orb orb-b" aria-hidden="true" />
        <div>
          <span className="welcome-2027-badge"><Sparkles size={14} /> Christmas Holiday &amp; 2027 Edition</span>
          <h1>Merry Christmas &amp; Welcome to 2027.</h1>
          <p>Celebrate the holiday and start 2027 smarter! Create one simple account to unlock past exams, digital textbooks, AI study help, weekly challenges, and school updates.</p>
          <div className="pro-hero-points">
            <span><Check size={16} /> Full 2027 learning portal access</span>
            <span><Check size={16} /> Simple plans from 30 ETB</span>
            <span><Check size={16} /> Fast approval within 5 hours</span>
          </div>
        </div>
        <div className="pro-price-card anim-fade-up anim-d1">
          <span>2027 Student Plans</span>
          <strong>30 <small>ETB / month</small></strong>
          <p>Or save 160 ETB with the full-year plan for just 200 ETB.</p>
          <a href="#plans" className="pro-price-action">See plans <ArrowRight size={17} /></a>
        </div>
      </section>

      {/* Simple 3-step guide */}
      <section className="pro-steps-bar" aria-label="How to create your account">
        <div className="pro-step-card anim-fade-up anim-d1">
          <span className="pro-step-num">1</span>
          <div>
            <strong>Choose your plan</strong>
            <span>Monthly (30 ETB) or Yearly (200 ETB)</span>
          </div>
        </div>
        <div className="pro-step-card anim-fade-up anim-d2">
          <span className="pro-step-num">2</span>
          <div>
            <strong>Pay via Telebirr</strong>
            <span>Send to 0947 257 165 and copy the Txn ID</span>
          </div>
        </div>
        <div className="pro-step-card anim-fade-up anim-d3">
          <span className="pro-step-num">3</span>
          <div>
            <strong>Submit &amp; log in</strong>
            <span>Approved in up to 5 hours</span>
          </div>
        </div>
      </section>

      <section id="plans" className="pro-plans-section" aria-labelledby="plans-title">
        <div className="pro-plans-heading">
          <span className="welcome-2027-badge light">Simple 2027 pricing</span>
          <h2 id="plans-title">Choose the plan that fits your goals</h2>
          <p>Tap a plan below to select it and jump straight to the registration form.</p>
        </div>
        <div className="pro-plan-grid">
          {proPlans.map((plan) => {
            const isSelected = selectedPlan.id === plan.id;
            return (
              <button
                type="button"
                key={plan.id}
                className={`pro-plan-card${isSelected ? ' is-selected' : ''}${plan.badge ? ' is-featured' : ''}`}
                onClick={() => choosePlan(plan.id)}
                aria-pressed={isSelected}
              >
                {plan.badge && <span className="pro-plan-badge">{plan.badge}</span>}
                <span className="pro-plan-icon">{plan.badge ? <Sparkles size={21} /> : <CalendarDays size={21} />}</span>
                <span className="pro-plan-name">Professional {plan.name}</span>
                <span className="pro-plan-price"><strong>{plan.amount}</strong> <small>ETB / {plan.period}</small></span>
                <span className="pro-plan-description">{plan.description}</span>
                <span className="pro-plan-note"><Check size={15} /> {plan.note}</span>
                <span className="pro-plan-action">{isSelected ? 'Selected plan' : `Choose ${plan.name}`} <ArrowRight size={16} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="pro-benefits-title" style={{ margin: '2.5rem 0 3rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <span className="badge">What you get inside</span>
          <h2 id="pro-benefits-title" style={{ fontSize: 'clamp(1.65rem, 4vw, 2.25rem)', marginTop: '0.35rem' }}>Everything you need in one place</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: '650px', margin: '0.4rem auto 0' }}>Simple, fast, and organized tools built to help students succeed in 2027.</p>
        </div>
        <div className="pro-benefit-grid">
          {proBenefits.map(({ icon: Icon, title, text, color }) => (
            <article className="pro-benefit" key={title}>
              <span className="pro-benefit-icon" style={{ color, background: `${color}16` }}><Icon size={22} /></span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div id="create-account" className="glass glass-card" style={{ maxWidth: '780px', margin: '0 auto', padding: 'clamp(1.5rem, 4vw, 2.5rem)', background: 'rgba(255,255,255,0.96)' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="welcome-2027-badge light"><Sparkles size={13} /> Step 3 • Registration</span>
          <h2 style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', color: '#0f172a' }}>Create Your Pro Account</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Fill in your details below and enter your Telebirr transaction number.
          </p>

          {session?.accessActive ? (
            <div style={{ marginTop: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', color: '#166534', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '0.75rem 1.1rem', fontWeight: 700, fontSize: '0.9rem' }}>
              <span>Signed in as {session.account?.full_name || session.account?.email || 'Student'}</span>
              <Link href="/" style={{ color: '#14532d', textDecoration: 'underline' }}>Open Portal →</Link>
            </div>
          ) : (
            <div style={{ marginTop: '0.95rem' }}>
              <Link href="/pro-login" className="auth-switch-link" style={{ width: 'auto', display: 'inline-flex', padding: '0.65rem 1.2rem', fontSize: '0.9rem' }}>
                Already have an account? Log in here <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.1rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <label htmlFor="pro-fullname" className="auth-label">Full name</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><User size={17} /></span>
                <input
                  id="pro-fullname"
                  name="fullName"
                  autoComplete="name"
                  value={form.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="auth-input"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="pro-email" className="auth-label">Email address</label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Mail size={17} /></span>
                <input
                  id="pro-email"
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
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
            <div>
              <label htmlFor="pro-phone" className="auth-label">
                <span>Phone number</span>
                <span className="auth-label-hint">Optional</span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><Phone size={17} /></span>
                <input
                  id="pro-phone"
                  name="phone"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="09..."
                  className="auth-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="pro-school" className="auth-label">
                <span>School name</span>
                <span className="auth-label-hint">Optional</span>
              </label>
              <div className="auth-input-wrap">
                <span className="auth-input-icon"><School size={17} /></span>
                <input
                  id="pro-school"
                  name="schoolName"
                  value={form.schoolName}
                  onChange={handleChange}
                  placeholder="Kolfe Secondary School"
                  className="auth-input"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="pro-password" className="auth-label">Create a password</label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon"><Lock size={17} /></span>
              <input
                id="pro-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Choose a password you will remember"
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

          <div className="pro-payment-card">
            <div className="pro-payment-heading">
              <span className="pro-payment-icon"><Smartphone size={22} /></span>
              <div>
                <div className="pro-payment-label">Your selected plan</div>
                <div className="pro-payment-title">Professional {selectedPlan.name}</div>
              </div>
              <div className="pro-payment-price"><strong>{selectedPlan.amount}</strong><span>ETB / {selectedPlan.period}</span></div>
            </div>
            <div className="pro-telebirr-details">
              <div>
                <span className="pro-telebirr-badge">telebirr</span>
                <span className="pro-telebirr-instruction">Send {selectedPlan.amount} ETB to</span>
              </div>
              <div className="pro-telebirr-actions">
                <a href={`tel:${TELEBIRR_NUMBER}`} className="pro-telebirr-number" aria-label="Call Telebirr number 0947 257 165">0947 257 165</a>
                <button type="button" className={`pro-copy-button${copied ? ' is-copied' : ''}`} onClick={copyTelebirrNumber} aria-label="Copy Telebirr number">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
            <p className="pro-payment-note"><Check size={15} /> After paying, paste the transaction number from your Telebirr SMS below.</p>
          </div>

          <div>
            <label htmlFor="pro-txn" className="auth-label">Telebirr transaction number</label>
            <div className="auth-input-wrap">
              <span className="auth-input-icon"><Receipt size={17} /></span>
              <input
                id="pro-txn"
                name="transactionNumber"
                value={form.transactionNumber}
                onChange={handleChange}
                placeholder="e.g. TXN-2027001"
                className="auth-input"
                required
              />
            </div>
          </div>

          {error && (
            <div className="auth-alert error" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="pro-success-next" role="status">
              <strong style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle2 size={18} /> {message}
              </strong>
              <div>
                What happens next? Our admin will review your payment and approve your account within <strong>5 hours</strong>. Need faster help? Call <a href="tel:0947257165" style={{ fontWeight: 800, textDecoration: 'underline' }}>0947 257 165</a>.
              </div>
              <div style={{ marginTop: '0.65rem' }}>
                <Link href="/pro-login" style={{ fontWeight: 800, color: '#15803d', textDecoration: 'underline' }}>
                  Go to Login page →
                </Link>
              </div>
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary auth-submit-btn">
            {loading ? (
              'Submitting your account...'
            ) : (
              <>
                <span>Create Pro Account ({selectedPlan.amount} ETB)</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
