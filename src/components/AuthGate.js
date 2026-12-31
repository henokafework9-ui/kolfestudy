'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Check,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  SESSION_KEY,
  clearStoredSession,
  readStoredSession,
  saveStoredSession,
  verifySessionWithServer,
} from '@/lib/authSession';

const ALLOWED_ROUTES = ['/pro-login', '/pro-account', '/admin'];
const RECHECK_INTERVAL_MS = 60_000;

function isAllowedRoute(path) {
  return ALLOWED_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
}

export default function AuthGate({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const currentPath = pathname || '/';
  const isAllowed = isAllowedRoute(currentPath);

  const [gateState, setGateState] = useState('checking'); // 'checking' | 'authorized' | 'error'
  const [verifiedPath, setVerifiedPath] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [verifyStep, setVerifyStep] = useState(0);

  const backgroundCheckInFlightRef = useRef(false);
  const activeAbortRef = useRef(null);

  useEffect(() => {
    if (gateState !== 'checking' || isAllowed) {
      setVerifyStep(0);
      return;
    }
    setVerifyStep(1);
    const t1 = window.setTimeout(() => setVerifyStep(2), 380);
    const t2 = window.setTimeout(() => setVerifyStep(3), 900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [gateState, isAllowed, currentPath, retryCount]);

  const redirectToLogin = useCallback(
    (reason) => {
      clearStoredSession();
      setVerifiedPath(null);
      setGateState('checking');
      const query = reason ? `?reason=${encodeURIComponent(reason)}` : '';
      router.replace(`/pro-login${query}`);
    },
    [router]
  );

  // Verify account status with the server BEFORE opening any protected page.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }

    const controller = new AbortController();
    activeAbortRef.current = controller;
    let cancelled = false;

    const session = readStoredSession();

    if (isAllowed) {
      setErrorMessage('');
      setGateState('authorized');
      setVerifiedPath(currentPath);

      // Silently clean up stale/revoked sessions on public auth pages (skip /admin).
      if (!currentPath.startsWith('/admin') && session?.account?.email) {
        verifySessionWithServer(session, { signal: controller.signal }).then((result) => {
          if (cancelled || result.state === 'aborted') return;
          if (result.state === 'invalid') {
            clearStoredSession();
          } else if (result.state === 'active') {
            saveStoredSession({
              account: result.account,
              subscription: result.subscription,
              accessActive: true,
              loggedInAt: session.loggedInAt || new Date().toISOString(),
            });
          }
        });
      }

      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    // Protected route: require stored session with email and accessActive,
    // then ALWAYS verify live with Supabase before rendering the page.
    if (!session || !session.accessActive || !session.account?.email) {
      redirectToLogin('');
      return () => {
        cancelled = true;
        controller.abort();
      };
    }

    setErrorMessage('');
    setGateState('checking');

    verifySessionWithServer(session, { signal: controller.signal }).then((result) => {
      if (cancelled || result.state === 'aborted') return;

      if (result.state === 'active') {
        saveStoredSession({
          account: result.account,
          subscription: result.subscription,
          accessActive: true,
          loggedInAt: session.loggedInAt || new Date().toISOString(),
        });
        setVerifiedPath(currentPath);
        setGateState('authorized');
        return;
      }

      if (result.state === 'invalid') {
        redirectToLogin(result.status || 'inactive');
        return;
      }

      // Fail closed on network/server errors so revoked accounts cannot bypass the gate.
      setErrorMessage(result.message || 'Unable to verify your account right now. Please try again.');
      setGateState('error');
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [currentPath, isAllowed, redirectToLogin, retryCount]);

  // Keep open tabs protected: re-verify silently on focus, visibility change,
  // periodic interval, and cross-tab storage changes.
  useEffect(() => {
    if (typeof window === 'undefined' || isAllowed) return;

    const runBackgroundCheck = async () => {
      if (backgroundCheckInFlightRef.current) return;
      if (document.visibilityState === 'hidden') return;

      const session = readStoredSession();
      if (!session || !session.accessActive || !session.account?.email) {
        redirectToLogin('');
        return;
      }

      backgroundCheckInFlightRef.current = true;
      try {
        const result = await verifySessionWithServer(session);
        if (result.state === 'invalid') {
          redirectToLogin(result.status || 'inactive');
        } else if (result.state === 'active') {
          saveStoredSession({
            account: result.account,
            subscription: result.subscription,
            accessActive: true,
            loggedInAt: session.loggedInAt || new Date().toISOString(),
          });
        }
      } finally {
        backgroundCheckInFlightRef.current = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runBackgroundCheck();
      }
    };

    const handleStorage = (event) => {
      if (event.key === SESSION_KEY || event.key === null) {
        const session = readStoredSession();
        if (!session || !session.accessActive || !session.account?.email) {
          redirectToLogin('');
        }
      }
    };

    const intervalId = window.setInterval(runBackgroundCheck, RECHECK_INTERVAL_MS);
    window.addEventListener('focus', runBackgroundCheck);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', runBackgroundCheck);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, [isAllowed, redirectToLogin]);

  const isCurrentPathAuthorized =
    isAllowed || (gateState === 'authorized' && verifiedPath === currentPath);

  if (!isCurrentPathAuthorized) {
    if (gateState === 'error') {
      return (
        <div className="auth-checking-wrap">
          <div className="auth-checking-orb orb-1" aria-hidden="true" />
          <div className="auth-checking-orb orb-2" aria-hidden="true" />
          <div className="auth-checking-card is-error">
            <div className="auth-verify-error-icon">
              <ShieldAlert size={30} />
            </div>
            <span className="welcome-2027-badge light" style={{ marginBottom: '0.75rem' }}>
              <Lock size={12} /> Security Check Paused
            </span>
            <h2 style={{ margin: '0.2rem 0 0.55rem', fontSize: '1.45rem', color: '#0f172a', fontWeight: 800 }}>
              Unable to verify account
            </h2>
            <p style={{ color: '#64748b', marginBottom: '1.5rem', lineHeight: 1.6, fontSize: '0.93rem' }}>
              {errorMessage}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setRetryCount((count) => count + 1)}
              >
                <RefreshCw size={16} /> Retry Check
              </button>
              <Link href="/pro-login" className="btn-secondary">
                Go to Login
              </Link>
            </div>
          </div>
        </div>
      );
    }

    const steps = [
      { id: 1, label: 'Checking saved session' },
      { id: 2, label: 'Verifying live account status' },
      { id: 3, label: 'Unlocking 2027 learning portal' },
    ];

    return (
      <div className="auth-checking-wrap" role="status" aria-live="polite">
        <div className="auth-checking-orb orb-1" aria-hidden="true" />
        <div className="auth-checking-orb orb-2" aria-hidden="true" />

        <div className="auth-checking-card">
          <div style={{ marginBottom: '1rem' }}>
            <span className="welcome-2027-badge light">
              <Sparkles size={13} /> 2027 Secure Verification
            </span>
          </div>

          <div className="auth-spinner-ring">
            <div className="auth-spinner-halo" aria-hidden="true" />
            <div className="auth-spinner-inner" aria-hidden="true" />
            <img src="/icon.png" alt="Kolfe Study" />
          </div>

          <h2 className="auth-checking-title">
            Checking your account...
          </h2>
          <p className="auth-checking-sub">
            Confirming your account is present and active before opening this page.
          </p>

          <div className="auth-verify-progress" aria-hidden="true">
            <div className="auth-verify-progress-bar" />
          </div>

          <div className="auth-verify-steps">
            {steps.map((step) => {
              const isDone = verifyStep > step.id;
              const isActive = verifyStep === step.id;
              return (
                <div
                  key={step.id}
                  className={`auth-verify-step${isDone ? ' is-done' : isActive ? ' is-active' : ''}`}
                >
                  <span className="auth-verify-step-dot">
                    {isDone ? (
                      <Check size={12} />
                    ) : isActive ? (
                      <Loader2 size={12} className="auth-mini-spin" />
                    ) : (
                      step.id
                    )}
                  </span>
                  <span>{step.label}</span>
                </div>
              );
            })}
          </div>

          <div className="auth-verify-footer">
            <ShieldCheck size={14} /> Protected by Kolfe Study Live Access Guard
          </div>
        </div>
      </div>
    );
  }

  return (
    <div key={currentPath} className="page-fade-shell">
      {children}
    </div>
  );
}
