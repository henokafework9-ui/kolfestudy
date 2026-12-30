'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Loader2,
  Lock,
  Mic,
  Pause,
  Play,
  Send,
  Trash2,
} from 'lucide-react';
import {
  MAX_VOICE_DURATION_SEC,
  WAVEFORM_BAR_COUNT,
  downsampleWaveform,
  formatAudioTime,
} from '@/lib/audioUtils';

export default function VoiceRecorderBar({
  mode = 'recording', // 'recording' | 'paused'
  locked = true,
  gestureCancelProgress = 0, // 0..1 when sliding left to cancel
  gestureLockProgress = 0, // 0..1 when sliding up to lock
  elapsedSeconds = 0,
  liveLevels = [],
  draftUrl = '',
  draftSamples = [],
  canResume = false,
  uploading = false,
  onCancel,
  onPause,
  onResume,
  onSend,
}) {
  const audioRef = useRef(null);
  const waveRef = useRef(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);

  useEffect(() => {
    setIsPreviewPlaying(false);
    setPreviewTime(0);
    setPreviewDuration(0);
  }, [draftUrl, mode]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const liveBars = useMemo(() => {
    const count = 28;
    const recent = liveLevels.slice(-count);
    const padded = Array(Math.max(0, count - recent.length)).fill(0.08).concat(recent);
    return padded.map((v) => Math.min(1, Math.max(0.1, Number(v) || 0.1)));
  }, [liveLevels]);

  const draftBars = useMemo(
    () => downsampleWaveform(draftSamples.length ? draftSamples : [0.2], WAVEFORM_BAR_COUNT),
    [draftSamples],
  );

  const effectiveDuration = previewDuration > 0 && Number.isFinite(previewDuration)
    ? previewDuration
    : elapsedSeconds;

  const previewFraction = effectiveDuration > 0
    ? Math.min(1, Math.max(0, previewTime / effectiveDuration))
    : 0;

  const togglePreview = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !draftUrl) return;
    if (isPreviewPlaying) {
      audio.pause();
      setIsPreviewPlaying(false);
    } else {
      try {
        await audio.play();
        setIsPreviewPlaying(true);
      } catch {
        setIsPreviewPlaying(false);
      }
    }
  }, [draftUrl, isPreviewPlaying]);

  const handleScrub = useCallback((event) => {
    const el = waveRef.current;
    const audio = audioRef.current;
    if (!el || !audio || !effectiveDuration) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const frac = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const target = frac * effectiveDuration;
    audio.currentTime = target;
    setPreviewTime(target);
  }, [effectiveDuration]);

  const nearLimit = MAX_VOICE_DURATION_SEC - elapsedSeconds <= 20;

  return (
    <div
      className={`vr-root ${mode === 'paused' ? 'is-paused' : 'is-recording'} ${gestureCancelProgress > 0.7 ? 'is-cancel-ready' : ''}`}
      role="region"
      aria-label="Voice message recorder"
    >
      {mode === 'paused' && draftUrl && (
        <audio
          ref={audioRef}
          src={draftUrl}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setPreviewDuration(d);
          }}
          onTimeUpdate={(e) => setPreviewTime(e.currentTarget.currentTime)}
          onEnded={() => {
            setIsPreviewPlaying(false);
            setPreviewTime(0);
          }}
          onPause={() => setIsPreviewPlaying(false)}
          onPlay={() => setIsPreviewPlaying(true)}
        />
      )}

      {/* Cancel / Discard */}
      <button
        type="button"
        className="vr-icon-btn is-cancel"
        onClick={onCancel}
        disabled={uploading}
        title="Discard voice message (Esc)"
        aria-label="Discard voice message"
      >
        <Trash2 size={18} />
      </button>

      {mode === 'recording' ? (
        <div className="vr-center">
          <div className="vr-status">
            <span className="vr-rec-dot" aria-hidden="true" />
            <span className={`vr-timer ${nearLimit ? 'is-warning' : ''}`}>
              {formatAudioTime(elapsedSeconds)}
            </span>
          </div>

          {!locked ? (
            <div
              className="vr-slide-hint"
              style={{
                opacity: Math.max(0.25, 1 - gestureCancelProgress * 0.9),
                transform: `translateX(${-gestureCancelProgress * 22}px)`,
              }}
            >
              <ChevronLeft size={15} className="vr-slide-arrow" />
              <span>{gestureCancelProgress > 0.72 ? 'Release to cancel' : 'Slide to cancel'}</span>
            </div>
          ) : (
            <div className="vr-live-wave" aria-hidden="true">
              {liveBars.map((level, idx) => (
                <span
                  key={idx}
                  className="vr-live-bar"
                  style={{ height: `${Math.round(Math.max(14, level * 100))}%` }}
                />
              ))}
            </div>
          )}

          {!locked && (
            <div
              className={`vr-lock-pill ${gestureLockProgress > 0.65 ? 'is-locking' : ''}`}
              style={{ transform: `translateY(${-gestureLockProgress * 18}px)` }}
              aria-hidden="true"
            >
              <Lock size={13} />
            </div>
          )}
        </div>
      ) : (
        <div className="vr-center is-preview">
          <button
            type="button"
            className="vr-preview-play"
            onClick={togglePreview}
            disabled={!draftUrl || uploading}
            aria-label={isPreviewPlaying ? 'Pause preview' : 'Play voice preview'}
            title={isPreviewPlaying ? 'Pause preview' : 'Listen before sending'}
          >
            {isPreviewPlaying ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={15} fill="currentColor" style={{ marginLeft: 1 }} />
            )}
          </button>

          <div
            ref={waveRef}
            className="vr-draft-wave"
            onClick={handleScrub}
            role="slider"
            tabIndex={0}
            aria-label="Preview voice position"
            aria-valuemin={0}
            aria-valuemax={Math.round(effectiveDuration) || 1}
            aria-valuenow={Math.round(previewTime)}
          >
            {draftBars.map((h, idx) => {
              const filled = idx / draftBars.length < previewFraction;
              return (
                <span
                  key={idx}
                  className={`vr-draft-bar ${filled ? 'is-filled' : ''}`}
                  style={{ height: `${Math.round(h * 100)}%` }}
                />
              );
            })}
          </div>

          <span className="vr-timer is-preview-time">
            {isPreviewPlaying || previewTime > 0.05
              ? formatAudioTime(previewTime)
              : formatAudioTime(effectiveDuration)}
          </span>
        </div>
      )}

      {/* Middle Action: Pause (while recording) OR Resume (while paused) */}
      {locked && mode === 'recording' && (
        <button
          type="button"
          className="vr-icon-btn is-pause"
          onClick={onPause}
          disabled={uploading}
          title="Pause & preview"
          aria-label="Pause and preview voice message"
        >
          <Pause size={17} />
        </button>
      )}

      {mode === 'paused' && canResume && (
        <button
          type="button"
          className="vr-icon-btn is-resume"
          onClick={onResume}
          disabled={uploading}
          title="Resume recording"
          aria-label="Resume recording"
        >
          <Mic size={17} />
        </button>
      )}

      {/* Send Button */}
      <button
        type="button"
        className="vr-send-btn"
        onClick={onSend}
        disabled={uploading}
        title="Send voice message"
        aria-label="Send voice message"
      >
        {uploading ? <Loader2 size={18} className="vr-spin" /> : <Send size={17} />}
      </button>

      <style jsx>{`
        .vr-root {
          flex: 1;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: .45rem;
          min-height: 44px;
          padding: 0 .2rem 0 .1rem;
          animation: vrIn .2s cubic-bezier(.22, 1, .36, 1) both;
        }

        .vr-icon-btn {
          flex: 0 0 38px;
          width: 38px;
          height: 38px;
          border: 1px solid transparent;
          border-radius: 12px;
          display: grid;
          place-items: center;
          cursor: pointer;
          transition: transform .15s ease, background .16s ease, color .16s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .vr-icon-btn:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .vr-icon-btn.is-cancel {
          background: #fef2f2;
          border-color: #fecaca;
          color: #dc2626;
        }

        .vr-icon-btn.is-cancel:hover:not(:disabled) {
          background: #fee2e2;
          transform: scale(1.05);
        }

        .vr-icon-btn.is-pause {
          background: #eef2ff;
          border-color: #c7d2fe;
          color: #4f46e5;
        }

        .vr-icon-btn.is-pause:hover:not(:disabled) {
          background: #e0e7ff;
          transform: scale(1.05);
        }

        .vr-icon-btn.is-resume {
          background: #fef2f2;
          border-color: #fecaca;
          color: #dc2626;
        }

        .vr-icon-btn.is-resume:hover:not(:disabled) {
          background: #fee2e2;
          transform: scale(1.05);
        }

        .vr-center {
          position: relative;
          flex: 1;
          min-width: 0;
          height: 44px;
          padding: 0 .75rem;
          border-radius: 13px;
          border: 1.5px solid rgba(239, 68, 68, .32);
          background: linear-gradient(90deg, rgba(254, 242, 242, .92), rgba(255, 255, 255, .96));
          display: flex;
          align-items: center;
          gap: .65rem;
          overflow: hidden;
          transition: border-color .18s ease, background .18s ease;
        }

        .vr-root.is-cancel-ready .vr-center {
          border-color: #ef4444;
          background: #fee2e2;
        }

        .vr-center.is-preview {
          border-color: rgba(99, 102, 241, .35);
          background: linear-gradient(90deg, rgba(238, 242, 255, .94), rgba(248, 250, 252, .98));
          padding: 0 .65rem 0 .42rem;
          gap: .52rem;
        }

        .vr-status {
          display: inline-flex;
          align-items: center;
          gap: .42rem;
          flex-shrink: 0;
        }

        .vr-rec-dot {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          background: #ef4444;
          box-shadow: 0 0 0 3px rgba(239, 68, 68, .22);
          animation: vrBlink 1.1s ease-in-out infinite;
        }

        .vr-timer {
          font-size: .86rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          color: #0f172a;
          white-space: nowrap;
        }

        .vr-timer.is-warning {
          color: #dc2626;
        }

        .vr-timer.is-preview-time {
          font-size: .78rem;
          color: #4f46e5;
          flex-shrink: 0;
        }

        .vr-live-wave {
          flex: 1;
          min-width: 0;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 2.5px;
          overflow: hidden;
        }

        .vr-live-bar {
          flex: 1;
          min-width: 2px;
          max-width: 4px;
          border-radius: 999px;
          background: linear-gradient(180deg, #ef4444, #f97316);
          transition: height .09s ease-out;
        }

        .vr-slide-hint {
          flex: 1;
          min-width: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: .25rem;
          font-size: .78rem;
          font-weight: 700;
          color: #64748b;
          white-space: nowrap;
          pointer-events: none;
        }

        .vr-slide-arrow {
          animation: vrSlideLeft 1.1s ease-in-out infinite;
        }

        .vr-lock-pill {
          position: absolute;
          right: 8px;
          top: 50%;
          margin-top: -13px;
          width: 26px;
          height: 26px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: rgba(99, 102, 241, .14);
          color: #4f46e5;
          transition: background .15s ease, color .15s ease;
        }

        .vr-lock-pill.is-locking {
          background: #4f46e5;
          color: #ffffff;
        }

        .vr-preview-play {
          flex: 0 0 32px;
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #6366f1, #7c3aed);
          color: #ffffff;
          cursor: pointer;
          box-shadow: 0 4px 10px rgba(99, 102, 241, .3);
          transition: transform .14s ease;
        }

        .vr-preview-play:hover:not(:disabled) {
          transform: scale(1.06);
        }

        .vr-preview-play:disabled {
          opacity: .5;
        }

        .vr-draft-wave {
          flex: 1;
          min-width: 0;
          height: 26px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 2px;
          cursor: pointer;
        }

        .vr-draft-bar {
          flex: 1;
          min-width: 2px;
          max-width: 3.5px;
          border-radius: 999px;
          background: rgba(99, 102, 241, .24);
          transition: background .12s ease;
        }

        .vr-draft-bar.is-filled {
          background: linear-gradient(180deg, #6366f1, #7c3aed);
        }

        .vr-send-btn {
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          border: 0;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #6366f1, #7c3aed);
          color: #ffffff;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(99, 102, 241, .38);
          transition: transform .16s ease, box-shadow .18s ease, opacity .16s ease;
        }

        .vr-send-btn:hover:not(:disabled) {
          transform: translateY(-1px) scale(1.03);
          box-shadow: 0 8px 20px rgba(99, 102, 241, .46);
        }

        .vr-send-btn:active:not(:disabled) {
          transform: scale(.95);
        }

        .vr-send-btn:disabled {
          opacity: .7;
          cursor: wait;
        }

        .vr-spin {
          animation: vrSpin .85s linear infinite;
        }

        @keyframes vrIn {
          from {
            opacity: 0;
            transform: translateY(4px) scale(.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes vrBlink {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: .45; transform: scale(.86); }
        }

        @keyframes vrSlideLeft {
          0%, 100% { transform: translateX(0); opacity: .9; }
          50% { transform: translateX(-4px); opacity: .5; }
        }

        @keyframes vrSpin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 480px) {
          .vr-root {
            gap: .35rem;
            min-height: 40px;
          }

          .vr-icon-btn {
            flex: 0 0 36px;
            width: 36px;
            height: 36px;
            border-radius: 10px;
          }

          .vr-center {
            height: 40px;
            padding: 0 .55rem;
            gap: .45rem;
            border-radius: 11px;
          }

          .vr-send-btn {
            flex: 0 0 40px;
            width: 40px;
            height: 40px;
            border-radius: 11px;
          }

          .vr-live-wave {
            gap: 2px;
          }

          .vr-draft-wave {
            gap: 1.5px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .vr-root,
          .vr-rec-dot,
          .vr-slide-arrow {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}
