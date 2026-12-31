'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Snowflake, Sparkles, X } from 'lucide-react';

const SNOWFLAKES = [
  { left: '4%', delay: '0s', duration: '11s', size: 12, opacity: 0.45 },
  { left: '12%', delay: '2.5s', duration: '13s', size: 10, opacity: 0.35 },
  { left: '21%', delay: '1.2s', duration: '10s', size: 14, opacity: 0.5 },
  { left: '30%', delay: '4.1s', duration: '14s', size: 11, opacity: 0.35 },
  { left: '41%', delay: '0.8s', duration: '12s', size: 13, opacity: 0.42 },
  { left: '53%', delay: '3.4s', duration: '11s', size: 10, opacity: 0.38 },
  { left: '64%', delay: '1.9s', duration: '13.5s', size: 14, opacity: 0.46 },
  { left: '75%', delay: '4.7s', duration: '10.5s', size: 11, opacity: 0.36 },
  { left: '84%', delay: '0.5s', duration: '12.5s', size: 13, opacity: 0.45 },
  { left: '93%', delay: '2.9s', duration: '11.5s', size: 12, opacity: 0.4 },
];

export default function HolidayBanner() {
  const pathname = usePathname();
  const [dismissed, setDismissed] = useState(false);
  const [snowOn, setSnowOn] = useState(true);
  const [isEmbeddedApp, setIsEmbeddedApp] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ua = navigator.userAgent || '';
    const params = new URLSearchParams(window.location.search);
    if (
      Boolean(window.ReactNativeWebView) ||
      /ReactNative|Expo|;\s*wv\)/i.test(ua) ||
      params.get('app') === '1' ||
      params.get('embed') === '1'
    ) {
      setIsEmbeddedApp(true);
    }
    try {
      if (sessionStorage.getItem('kolfe_holiday_banner_dismissed') === '1') {
        setDismissed(true);
      }
      const savedSnow = localStorage.getItem('kolfe_holiday_snow');
      if (savedSnow === 'off') {
        setSnowOn(false);
      }
    } catch {
      // Ignore storage access errors.
    }
  }, []);

  // Keep /community full-viewport, /admin uncluttered, and React Native WebView clean.
  if (isEmbeddedApp || pathname?.startsWith('/community') || pathname?.startsWith('/admin')) {
    return null;
  }

  const toggleSnow = () => {
    setSnowOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('kolfe_holiday_snow', next ? 'on' : 'off');
      } catch {}
      return next;
    });
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('kolfe_holiday_banner_dismissed', '1');
    } catch {}
  };

  return (
    <>
      {snowOn && (
        <div className="holiday-snow-layer" aria-hidden="true">
          {SNOWFLAKES.map((flake, idx) => (
            <span
              key={idx}
              className="holiday-snowflake"
              style={{
                left: flake.left,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
                fontSize: `${flake.size}px`,
                opacity: flake.opacity,
              }}
            >
              ❄
            </span>
          ))}
        </div>
      )}

      {!dismissed && (
        <div className="holiday-ribbon" role="region" aria-label="2027 and Christmas Holiday Celebration">
          <div className="container holiday-ribbon-inner">
            <div className="holiday-ribbon-text">
              <span className="holiday-chip">
                <Sparkles size={13} /> 2027 &amp; Christmas Holiday
              </span>
              <span className="holiday-message">
                🎄 Merry Christmas &amp; Happy New Year 2027! Keep shining and studying smart.
              </span>
            </div>

            <div className="holiday-ribbon-actions">
              <button
                type="button"
                onClick={toggleSnow}
                className={`holiday-snow-btn${snowOn ? ' is-active' : ''}`}
                title={snowOn ? 'Turn off snowfall effect' : 'Turn on snowfall effect'}
              >
                <Snowflake size={13} />
                <span>{snowOn ? 'Snow On' : 'Snow Off'}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="holiday-close-btn"
                aria-label="Dismiss holiday banner"
                title="Hide banner"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
