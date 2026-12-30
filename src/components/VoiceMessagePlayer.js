'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Pause, Play } from 'lucide-react';
import {
  WAVEFORM_BAR_COUNT,
  formatAudioTime,
  formatSpeedLabel,
  getAudioDownloadFilename,
  normalizeWaveformBars,
} from '@/lib/audioUtils';

export default function VoiceMessagePlayer({
  message,
  isMine = false,
  isActive = false,
  isPlaying = false,
  isBuffering = false,
  currentTime = 0,
  duration = 0,
  playbackRate = 1,
  isHeard = true,
  onTogglePlay,
  onSeek,
  onCycleSpeed,
}) {
  const waveformRef = useRef(null);
  const draggingRef = useRef(false);
  const [hoverFraction, setHoverFraction] = useState(null);
  const [scrubFraction, setScrubFraction] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const bars = useMemo(
    () => normalizeWaveformBars(message?.audio_waveform, WAVEFORM_BAR_COUNT, message?.id || message?.audio_url),
    [message?.audio_waveform, message?.id, message?.audio_url],
  );

  const totalDuration = useMemo(() => {
    if (isActive && Number.isFinite(duration) && duration > 0) return duration;
    const stored = Number(message?.audio_duration || 0);
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  }, [isActive, duration, message?.audio_duration]);

  const progressFraction = useMemo(() => {
    if (scrubFraction !== null) return scrubFraction;
    if (!isActive || totalDuration <= 0) return 0;
    return Math.min(1, Math.max(0, currentTime / totalDuration));
  }, [scrubFraction, isActive, currentTime, totalDuration]);

  const displayTime = useMemo(() => {
    if (scrubFraction !== null && totalDuration > 0) {
      return `${formatAudioTime(scrubFraction * totalDuration)} / ${formatAudioTime(totalDuration)}`;
    }
    if (isActive && (isPlaying || currentTime > 0.1) && totalDuration > 0) {
      return `${formatAudioTime(currentTime)} / ${formatAudioTime(totalDuration)}`;
    }
    return formatAudioTime(totalDuration);
  }, [scrubFraction, isActive, isPlaying, currentTime, totalDuration]);

  const fractionFromEvent = useCallback((clientX) => {
    const el = waveformRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  }, []);

  const handlePointerDown = useCallback((event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.stopPropagation();
    draggingRef.current = true;
    const fraction = fractionFromEvent(event.clientX);
    setScrubFraction(fraction);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
  }, [fractionFromEvent]);

  const handlePointerMove = useCallback((event) => {
    const fraction = fractionFromEvent(event.clientX);
    setHoverFraction(fraction);
    if (draggingRef.current) {
      setScrubFraction(fraction);
    }
  }, [fractionFromEvent]);

  const handlePointerUp = useCallback((event) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const fraction = fractionFromEvent(event.clientX);
    setScrubFraction(null);
    onSeek?.(message, fraction);
  }, [fractionFromEvent, message, onSeek]);

  const handlePointerLeave = useCallback(() => {
    if (!draggingRef.current) {
      setHoverFraction(null);
    }
  }, []);

  const handleKeyDown = useCallback((event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onTogglePlay?.(message);
    } else if (event.key === 'ArrowRight' && totalDuration > 0) {
      event.preventDefault();
      const next = Math.min(1, progressFraction + 0.08);
      onSeek?.(message, next);
    } else if (event.key === 'ArrowLeft' && totalDuration > 0) {
      event.preventDefault();
      const next = Math.max(0, progressFraction - 0.08);
      onSeek?.(message, next);
    }
  }, [message, onSeek, onTogglePlay, progressFraction, totalDuration]);

  const handleDownload = useCallback(async (event) => {
    event.stopPropagation();
    const url = message?.audio_url;
    if (!url || downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = getAudioDownloadFilename(url, message?.name);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  }, [message?.audio_url, message?.name, downloading]);

  const activeBarIndex = Math.round(progressFraction * bars.length);
  const showUnreadDot = !isMine && !isHeard && !isActive;

  return (
    <div className={`vp-root ${isMine ? 'is-mine' : 'is-other'} ${isActive && isPlaying ? 'is-playing' : ''}`}>
      <button
        type="button"
        className="vp-play-btn"
        onClick={(e) => {
          e.stopPropagation();
          onTogglePlay?.(message);
        }}
        aria-label={isActive && isPlaying ? 'Pause voice message' : 'Play voice message'}
        title={isActive && isPlaying ? 'Pause' : 'Play'}
      >
        {isActive && isBuffering ? (
          <Loader2 size={18} className="vp-spin" />
        ) : isActive && isPlaying ? (
          <Pause size={18} fill="currentColor" />
        ) : (
          <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />
        )}
      </button>

      <div className="vp-body">
        <div
          ref={waveformRef}
          className="vp-wave-wrap"
          role="slider"
          tabIndex={0}
          aria-label="Voice message progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(totalDuration) || 100}
          aria-valuenow={Math.round(progressFraction * (totalDuration || 100))}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onKeyDown={handleKeyDown}
        >
          {hoverFraction !== null && totalDuration > 0 && (
            <div
              className="vp-hover-tip"
              style={{ left: `${Math.min(92, Math.max(8, hoverFraction * 100))}%` }}
              aria-hidden="true"
            >
              {formatAudioTime(hoverFraction * totalDuration)}
            </div>
          )}

          <div className="vp-bars" aria-hidden="true">
            {bars.map((height, idx) => {
              const isFilled = idx < activeBarIndex;
              const isHead = isActive && isPlaying && idx === Math.max(0, activeBarIndex - 1);
              return (
                <span
                  key={idx}
                  className={`vp-bar ${isFilled ? 'is-filled' : ''} ${isHead ? 'is-head' : ''}`}
                  style={{ height: `${Math.round(height * 100)}%` }}
                />
              );
            })}
          </div>

          {(isActive || scrubFraction !== null) && (
            <span
              className="vp-thumb"
              style={{ left: `${progressFraction * 100}%` }}
              aria-hidden="true"
            />
          )}
        </div>

        <div className="vp-meta">
          <div className="vp-time-wrap">
            {showUnreadDot && <span className="vp-unread-dot" title="Unplayed voice message" />}
            <span className="vp-time">{displayTime}</span>
          </div>

          <div className="vp-tools">
            {(isActive || playbackRate !== 1) && (
              <button
                type="button"
                className="vp-speed-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onCycleSpeed?.();
                }}
                title="Change playback speed"
                aria-label={`Playback speed ${formatSpeedLabel(playbackRate)}`}
              >
                {formatSpeedLabel(playbackRate)}
              </button>
            )}
            <button
              type="button"
              className="vp-dl-btn"
              onClick={handleDownload}
              disabled={downloading}
              title="Download voice message"
              aria-label="Download voice message"
            >
              {downloading ? <Loader2 size={12} className="vp-spin" /> : <Download size={12} />}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .vp-root {
          display: flex;
          align-items: center;
          gap: .68rem;
          width: min(296px, 68vw);
          max-width: 100%;
          min-width: 215px;
          padding: .12rem 0;
          user-select: none;
        }

        .vp-play-btn {
          position: relative;
          flex: 0 0 42px;
          width: 42px;
          height: 42px;
          border: 0;
          border-radius: 50%;
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: transform .16s cubic-bezier(.22, 1, .36, 1), background .18s ease, box-shadow .2s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .vp-root.is-mine .vp-play-btn {
          background: rgba(255, 255, 255, .95);
          color: #5b46e8;
          box-shadow: 0 4px 12px rgba(15, 23, 42, .16);
        }

        .vp-root.is-mine .vp-play-btn:hover {
          background: #ffffff;
          transform: scale(1.06);
        }

        .vp-root.is-other .vp-play-btn {
          background: linear-gradient(135deg, #6366f1, #7c3aed);
          color: #ffffff;
          box-shadow: 0 5px 14px rgba(99, 102, 241, .34);
        }

        .vp-root.is-other .vp-play-btn:hover {
          transform: scale(1.06);
          box-shadow: 0 7px 18px rgba(99, 102, 241, .42);
        }

        .vp-play-btn:active {
          transform: scale(.94);
        }

        .vp-root.is-playing .vp-play-btn::after {
          content: '';
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 2px solid currentColor;
          opacity: .28;
          animation: vpPulse 1.5s ease-out infinite;
          pointer-events: none;
        }

        .vp-body {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: .28rem;
        }

        .vp-wave-wrap {
          position: relative;
          height: 30px;
          display: flex;
          align-items: center;
          cursor: pointer;
          touch-action: none;
          outline: none;
        }

        .vp-wave-wrap:focus-visible {
          box-shadow: 0 0 0 2px rgba(129, 140, 248, .6);
          border-radius: 6px;
        }

        .vp-hover-tip {
          position: absolute;
          top: -20px;
          transform: translateX(-50%);
          padding: 1px 5px;
          border-radius: 5px;
          background: rgba(15, 23, 42, .86);
          color: #ffffff;
          font-size: .62rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          pointer-events: none;
          opacity: 0;
          transition: opacity .14s ease;
          white-space: nowrap;
        }

        .vp-wave-wrap:hover .vp-hover-tip,
        .vp-wave-wrap:active .vp-hover-tip {
          opacity: 1;
        }

        .vp-bars {
          width: 100%;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 2px;
        }

        .vp-bar {
          flex: 1;
          min-width: 2px;
          max-width: 3.5px;
          border-radius: 999px;
          transition: background-color .14s ease, transform .18s ease;
        }

        .vp-root.is-mine .vp-bar {
          background: rgba(255, 255, 255, .36);
        }

        .vp-root.is-mine .vp-bar.is-filled {
          background: rgba(255, 255, 255, .96);
        }

        .vp-root.is-other .vp-bar {
          background: rgba(99, 102, 241, .22);
        }

        .vp-root.is-other .vp-bar.is-filled {
          background: linear-gradient(180deg, #6366f1, #7c3aed);
        }

        .vp-bar.is-head {
          transform: scaleY(1.16);
        }

        .vp-thumb {
          position: absolute;
          top: 50%;
          width: 10px;
          height: 10px;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          pointer-events: none;
          transition: transform .12s ease;
        }

        .vp-root.is-mine .vp-thumb {
          background: #ffffff;
          box-shadow: 0 0 0 2px rgba(99, 102, 241, .5), 0 2px 6px rgba(15, 23, 42, .24);
        }

        .vp-root.is-other .vp-thumb {
          background: #5b46e8;
          box-shadow: 0 0 0 2px #ffffff, 0 2px 6px rgba(99, 102, 241, .35);
        }

        .vp-wave-wrap:hover .vp-thumb {
          transform: translate(-50%, -50%) scale(1.2);
        }

        .vp-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: .4rem;
          min-height: 18px;
        }

        .vp-time-wrap {
          display: inline-flex;
          align-items: center;
          gap: .3rem;
        }

        .vp-unread-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #6366f1;
          box-shadow: 0 0 0 2px rgba(99, 102, 241, .18);
          flex-shrink: 0;
        }

        .vp-time {
          font-size: .7rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          letter-spacing: .01em;
        }

        .vp-root.is-mine .vp-time {
          color: rgba(255, 255, 255, .9);
        }

        .vp-root.is-other .vp-time {
          color: #64748b;
        }

        .vp-tools {
          display: inline-flex;
          align-items: center;
          gap: .28rem;
        }

        .vp-speed-btn {
          height: 18px;
          padding: 0 .42rem;
          border: 0;
          border-radius: 999px;
          font-size: .64rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
          transition: transform .12s ease, background .15s ease;
        }

        .vp-root.is-mine .vp-speed-btn {
          background: rgba(255, 255, 255, .24);
          color: #ffffff;
        }

        .vp-root.is-mine .vp-speed-btn:hover {
          background: rgba(255, 255, 255, .36);
          transform: scale(1.05);
        }

        .vp-root.is-other .vp-speed-btn {
          background: #eef2ff;
          color: #4f46e5;
        }

        .vp-root.is-other .vp-speed-btn:hover {
          background: #e0e7ff;
          transform: scale(1.05);
        }

        .vp-dl-btn {
          width: 20px;
          height: 18px;
          border: 0;
          border-radius: 999px;
          display: grid;
          place-items: center;
          cursor: pointer;
          background: transparent;
          opacity: .72;
          transition: opacity .15s ease, background .15s ease, transform .12s ease;
        }

        .vp-root.is-mine .vp-dl-btn {
          color: #ffffff;
        }

        .vp-root.is-mine .vp-dl-btn:hover {
          opacity: 1;
          background: rgba(255, 255, 255, .2);
        }

        .vp-root.is-other .vp-dl-btn {
          color: #64748b;
        }

        .vp-root.is-other .vp-dl-btn:hover {
          opacity: 1;
          color: #4f46e5;
          background: #eef2ff;
        }

        .vp-spin {
          animation: vpSpin .85s linear infinite;
        }

        @keyframes vpSpin {
          to { transform: rotate(360deg); }
        }

        @keyframes vpPulse {
          0% {
            transform: scale(1);
            opacity: .35;
          }
          100% {
            transform: scale(1.3);
            opacity: 0;
          }
        }

        @media (max-width: 480px) {
          .vp-root {
            width: min(255px, 65vw);
            min-width: 192px;
            gap: .54rem;
          }

          .vp-play-btn {
            flex: 0 0 38px;
            width: 38px;
            height: 38px;
          }

          .vp-bars {
            gap: 1.5px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .vp-root.is-playing .vp-play-btn::after {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
