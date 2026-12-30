export const PLAYBACK_SPEEDS = [1, 1.5, 2, 0.75];
export const WAVEFORM_BAR_COUNT = 40;
export const MAX_VOICE_DURATION_SEC = 300; // 5 minutes cap (stays well under 4 MB at 48kbps)
export const MAX_VOICE_FILE_BYTES = 4 * 1024 * 1024;

export function formatAudioTime(rawSeconds) {
  const safe = Number.isFinite(rawSeconds) && rawSeconds > 0 ? Math.floor(rawSeconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function getNextPlaybackSpeed(current) {
  const idx = PLAYBACK_SPEEDS.findIndex((s) => Math.abs(s - current) < 0.01);
  if (idx === -1) return 1.5;
  return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
}

export function formatSpeedLabel(speed) {
  if (Math.abs(speed - 1) < 0.01) return '1×';
  if (Math.abs(speed - 1.5) < 0.01) return '1.5×';
  if (Math.abs(speed - 2) < 0.01) return '2×';
  if (Math.abs(speed - 0.75) < 0.01) return '0.75×';
  return `${speed}×`;
}

export function generateFallbackWaveform(seed = '', count = WAVEFORM_BAR_COUNT) {
  let hash = 2166136261;
  const str = String(seed || 'kolfe-voice');
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const rand = (Math.abs(hash) % 1000) / 1000;
    const envelope = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    const height = 0.18 + (0.28 + 0.54 * rand) * (0.45 + 0.55 * envelope);
    bars.push(Math.round(Math.min(1, Math.max(0.12, height)) * 100) / 100);
  }
  return bars;
}

export function downsampleWaveform(samples, count = WAVEFORM_BAR_COUNT) {
  if (!Array.isArray(samples) || samples.length === 0) {
    return generateFallbackWaveform('', count);
  }

  const bars = [];
  if (samples.length <= count) {
    const maxVal = Math.max(...samples, 0.08);
    for (let i = 0; i < count; i += 1) {
      const srcIdx = Math.min(
        samples.length - 1,
        Math.floor((i / count) * samples.length),
      );
      const norm = samples[srcIdx] / maxVal;
      bars.push(Math.round(Math.min(1, Math.max(0.12, norm)) * 100) / 100);
    }
    return bars;
  }

  const bucketSize = samples.length / count;
  for (let i = 0; i < count; i += 1) {
    const start = Math.floor(i * bucketSize);
    const end = Math.min(samples.length, Math.max(start + 1, Math.floor((i + 1) * bucketSize)));
    let peak = 0;
    let sum = 0;
    for (let j = start; j < end; j += 1) {
      const v = Math.max(0, Number(samples[j]) || 0);
      if (v > peak) peak = v;
      sum += v;
    }
    const avg = sum / Math.max(1, end - start);
    bars.push(peak * 0.65 + avg * 0.35);
  }

  const maxBar = Math.max(...bars, 0.08);
  return bars.map((v) => {
    const norm = Math.pow(Math.min(1, v / maxBar), 0.85);
    return Math.round(Math.min(1, Math.max(0.12, norm)) * 100) / 100;
  });
}

export function normalizeWaveformBars(waveform, count = WAVEFORM_BAR_COUNT, seed = '') {
  if (!Array.isArray(waveform) || waveform.length < 4) {
    return generateFallbackWaveform(seed, count);
  }
  return downsampleWaveform(waveform, count);
}

export function pickRecordingMimeType() {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return { mimeType: '', baseMime: 'audio/webm', ext: 'webm' };
  }

  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', baseMime: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/webm', baseMime: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/mp4;codecs=mp4a.40.2', baseMime: 'audio/mp4', ext: 'm4a' },
    { mimeType: 'audio/mp4', baseMime: 'audio/mp4', ext: 'm4a' },
    { mimeType: 'audio/ogg;codecs=opus', baseMime: 'audio/ogg', ext: 'ogg' },
    { mimeType: 'audio/ogg', baseMime: 'audio/ogg', ext: 'ogg' },
  ];

  for (const candidate of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mimeType)) {
        return candidate;
      }
    } catch {
      // Ignore browser quirks
    }
  }

  return { mimeType: '', baseMime: 'audio/webm', ext: 'webm' };
}

export function getAudioDownloadFilename(url, senderName = 'student') {
  const safeSender = String(senderName || 'student')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24) || 'student';
  const extMatch = String(url || '').split('?')[0].match(/\.(webm|ogg|m4a|mp4|mp3|wav|aac|flac)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'webm';
  return `kolfe-voice-${safeSender}.${ext}`;
}
