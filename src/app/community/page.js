'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Maximize2,
  Mic,
  Pause,
  Play,
  Reply,
  RotateCw,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  Users,
  Wifi,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import VoiceMessagePlayer from '@/components/VoiceMessagePlayer';
import VoiceRecorderBar from '@/components/VoiceRecorderBar';
import {
  MAX_VOICE_DURATION_SEC,
  MAX_VOICE_FILE_BYTES,
  WAVEFORM_BAR_COUNT,
  downsampleWaveform,
  formatAudioTime,
  formatSpeedLabel,
  getNextPlaybackSpeed,
  pickRecordingMimeType,
} from '@/lib/audioUtils';

export default function CommunityPage() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [sending, setSending] = useState(false);
  const [identity, setIdentity] = useState({ name: 'Student', email: '' });
  const [error, setError] = useState('');
  const [isScrolledFromTop, setIsScrolledFromTop] = useState(false);
  const [showJumpButton, setShowJumpButton] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [highlightedId, setHighlightedId] = useState(null);
  const [animatedIds, setAnimatedIds] = useState(() => new Set());
  const [replyingTo, setReplyingTo] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [exitingIds, setExitingIds] = useState(() => new Set());
  const [replyToast, setReplyToast] = useState('');
  const [lightboxId, setLightboxId] = useState(null);
  const [viewerZoom, setViewerZoom] = useState(1);
  const [viewerRotation, setViewerRotation] = useState(0);
  const [viewerOffset, setViewerOffset] = useState({ x: 0, y: 0 });
  const [viewerDragY, setViewerDragY] = useState(0);
  const [viewerIsDragging, setViewerIsDragging] = useState(false);
  const [viewerDownloading, setViewerDownloading] = useState(false);
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [chatFilter, setChatFilter] = useState('all'); // 'all' | 'photos' | 'voice'
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiTab, setEmojiTab] = useState('holiday');

  // Voice recording state
  const [voiceMode, setVoiceMode] = useState('idle'); // 'idle' | 'recording' | 'paused'
  const [voiceLocked, setVoiceLocked] = useState(false);
  const [voiceElapsed, setVoiceElapsed] = useState(0);
  const [voiceLiveLevels, setVoiceLiveLevels] = useState([]);
  const [voiceDraftUrl, setVoiceDraftUrl] = useState('');
  const [voiceDraftSamples, setVoiceDraftSamples] = useState([]);
  const [voiceUploading, setVoiceUploading] = useState(false);
  const [voiceCancelProgress, setVoiceCancelProgress] = useState(0);
  const [voiceLockProgress, setVoiceLockProgress] = useState(0);

  // Global voice playback state (single active player + mini player + auto-play next)
  const [activeAudioId, setActiveAudioId] = useState(null);
  const [audioIsPlaying, setAudioIsPlaying] = useState(false);
  const [audioBuffering, setAudioBuffering] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [heardVoiceIds, setHeardVoiceIds] = useState(() => new Set());

  const mainRef = useRef(null);
  const messagesRef = useRef(null);
  const contentRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const messageNodesRef = useRef(new Map());
  const viewerPointerRef = useRef(null);
  const viewerMovedRef = useRef(false);
  const viewerLastTapRef = useRef(0);
  const lightboxStageRef = useRef(null);
  const scrollAnimRef = useRef(0);
  const pendingScrollRef = useRef(0);
  const highlightTimerRef = useRef(null);
  const replyToastTimerRef = useRef(null);
  const deleteAnimTimersRef = useRef(new Map());
  const hasLoadedRef = useRef(false);
  const prevLastIdRef = useRef(null);
  const prevCountRef = useRef(0);
  const isNearBottomRef = useRef(true);
  const autoStickRef = useRef(true);
  const knownIdsRef = useRef(new Set());
  const forceScrollRef = useRef(false);

  // Voice recording refs
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recorderMimeRef = useRef({ mimeType: '', baseMime: 'audio/webm', ext: 'webm' });
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const levelRafRef = useRef(0);
  const voiceTimerRef = useRef(null);
  const voiceSamplesRef = useRef([]);
  const lastSampleTimeRef = useRef(0);
  const voiceElapsedRef = useRef(0);
  const voiceDraftUrlRef = useRef('');
  const voiceActionRef = useRef(null); // 'send' | 'cancel' | null
  const micPointerRef = useRef(null);
  const voiceStartingRef = useRef(false);
  const voiceModeRef = useRef('idle');
  const voiceLockedRef = useRef(false);
  const voiceCapHitRef = useRef(false);
  const audioPlayerRef = useRef(null);
  const miniProgressRef = useRef(null);
  const activeAudioIdRef = useRef(null);
  const messagesStateRef = useRef([]);
  const playbackRateRef = useRef(1);

  const cancelScrollAnimation = useCallback(() => {
    if (pendingScrollRef.current) {
      cancelAnimationFrame(pendingScrollRef.current);
      pendingScrollRef.current = 0;
    }
    if (scrollAnimRef.current) {
      cancelAnimationFrame(scrollAnimRef.current);
      scrollAnimRef.current = 0;
    }
  }, []);

  const handleUserScrollIntent = useCallback(() => {
    autoStickRef.current = false;
    cancelScrollAnimation();
  }, [cancelScrollAnimation]);

  const smoothScrollToBottom = useCallback((duration = 680) => {
    const container = messagesRef.current;
    if (!container) return;

    cancelScrollAnimation();
    autoStickRef.current = true;
    isNearBottomRef.current = true;
    setUnreadCount(0);
    setShowJumpButton(false);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const getTargetTop = () => Math.max(0, container.scrollHeight - container.clientHeight);
    const startTop = container.scrollTop;
    const distance = getTargetTop() - startTop;

    if (distance <= 2 || prefersReduced) {
      container.scrollTop = getTargetTop();
      setIsScrolledFromTop(container.scrollTop > 8);
      setScrollProgress(1);
      return;
    }

    const adaptiveDuration = Math.min(duration, Math.max(360, distance * 0.65));
    const startTime = performance.now();

    const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / adaptiveDuration);
      const targetTop = getTargetTop();
      container.scrollTop = startTop + (targetTop - startTop) * easeOutQuint(progress);

      if (progress < 1) {
        scrollAnimRef.current = requestAnimationFrame(step);
      } else {
        scrollAnimRef.current = 0;
        const finalTop = getTargetTop();
        container.scrollTop = finalTop;
        setIsScrolledFromTop(finalTop > 8);
        setScrollProgress(1);
        isNearBottomRef.current = true;
        setUnreadCount(0);
        setShowJumpButton(false);
      }
    };

    scrollAnimRef.current = requestAnimationFrame(step);
  }, [cancelScrollAnimation]);

  const updateScrollState = useCallback(() => {
    const container = messagesRef.current;
    if (!container) return;

    const maxScroll = Math.max(0, container.scrollHeight - container.clientHeight);
    const top = container.scrollTop;
    const distanceFromBottom = maxScroll - top;

    setIsScrolledFromTop(top > 8);
    setScrollProgress(maxScroll > 0 ? Math.min(1, Math.max(0, top / maxScroll)) : 1);

    if (scrollAnimRef.current || pendingScrollRef.current) {
      return;
    }

    const nearBottom = distanceFromBottom < 120;
    isNearBottomRef.current = nearBottom;
    autoStickRef.current = nearBottom;
    if (nearBottom) {
      setUnreadCount(0);
    }
    setShowJumpButton(!nearBottom && maxScroll > 80);
  }, []);

  const flashLatestMessage = useCallback((id) => {
    if (!id) return;
    setHighlightedId(id);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedId(null);
    }, 1800);
  }, []);

  const updateLayoutMetricsRef = useRef(() => {});

  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;

    const updateLayoutMetrics = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = mainRef.current;
        if (!el) return;

        const navbar = document.querySelector('.navbar-sticky');
        const navbarRect = navbar?.getBoundingClientRect();
        const isNavbarVisible = Boolean(navbarRect && navbarRect.height > 0);
        const navbarHeight = isNavbarVisible ? navbarRect.height : 0;
        const viewportHeight = viewport?.height || window.innerHeight;
        const viewportTop = viewport?.offsetTop || 0;
        const navbarBottom = isNavbarVisible ? Math.max(0, navbarRect.bottom) : 0;
        const isMobile = window.matchMedia('(max-width: 760px), (max-height: 520px)').matches;

        el.style.setProperty('--community-navbar-height', `${navbarHeight}px`);

        if (isMobile) {
          const topOffset = Math.max(viewportTop, navbarBottom);
          const availableHeight = Math.max(180, viewportTop + viewportHeight - topOffset);
          el.style.setProperty('--community-top-offset', `${topOffset}px`);
          el.style.setProperty('--community-available-height', `${availableHeight}px`);
        } else {
          el.style.setProperty('--community-top-offset', `${navbarHeight}px`);
          el.style.setProperty(
            '--community-available-height',
            `${Math.max(320, viewportHeight - navbarHeight)}px`,
          );
        }
      });
    };

    updateLayoutMetricsRef.current = updateLayoutMetrics;
    updateLayoutMetrics();

    const navbarEl = document.querySelector('.navbar-sticky');
    const navbarObserver =
      navbarEl && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateLayoutMetrics)
        : null;
    if (navbarEl && navbarObserver) navbarObserver.observe(navbarEl);

    viewport?.addEventListener('resize', updateLayoutMetrics);
    viewport?.addEventListener('scroll', updateLayoutMetrics);
    window.addEventListener('resize', updateLayoutMetrics);
    window.addEventListener('scroll', updateLayoutMetrics, { passive: true });
    window.addEventListener('orientationchange', updateLayoutMetrics);

    return () => {
      cancelAnimationFrame(frame);
      navbarObserver?.disconnect();
      viewport?.removeEventListener('resize', updateLayoutMetrics);
      viewport?.removeEventListener('scroll', updateLayoutMetrics);
      window.removeEventListener('resize', updateLayoutMetrics);
      window.removeEventListener('scroll', updateLayoutMetrics);
      window.removeEventListener('orientationchange', updateLayoutMetrics);
    };
  }, []);

  useEffect(() => {
    try {
      const session = JSON.parse(localStorage.getItem('kolfe_pro_student_session') || 'null');
      setIdentity({
        name: session?.account?.full_name || 'Student',
        email: session?.account?.email || '',
      });
      const savedSpeed = Number(localStorage.getItem('kolfe_voice_speed') || '1');
      if ([0.75, 1, 1.5, 2].includes(savedSpeed)) {
        setPlaybackRate(savedSpeed);
        playbackRateRef.current = savedSpeed;
      }
      const savedHeard = JSON.parse(localStorage.getItem('kolfe_voice_heard_ids') || '[]');
      if (Array.isArray(savedHeard)) {
        setHeardVoiceIds(new Set(savedHeard.slice(-200).map(String)));
      }
    } catch {}

    const load = async () => {
      try {
        const response = await fetch('/api/community', { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load chat');
        setMessages((current) => {
          if (
            current.length === data.length &&
            current.every(
              (item, idx) =>
                item.id === data[idx]?.id &&
                item.text === data[idx]?.text &&
                item.image_url === data[idx]?.image_url &&
                item.audio_url === data[idx]?.audio_url,
            )
          ) {
            return current;
          }
          return data;
        });
        setError('');
      } catch (err) {
        setError(err.message);
      }
    };

    load();
    const timer = setInterval(load, 4000);
    return () => {
      clearInterval(timer);
      cancelScrollAnimation();
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (replyToastTimerRef.current) clearTimeout(replyToastTimerRef.current);
      deleteAnimTimersRef.current.forEach((t) => clearTimeout(t));
      deleteAnimTimersRef.current.clear();
    };
  }, [cancelScrollAnimation]);

  const scheduleScrollToLatest = useCallback((duration = 680, highlightId = null) => {
    if (pendingScrollRef.current) {
      cancelAnimationFrame(pendingScrollRef.current);
      pendingScrollRef.current = 0;
    }
    pendingScrollRef.current = requestAnimationFrame(() => {
      pendingScrollRef.current = requestAnimationFrame(() => {
        pendingScrollRef.current = 0;
        smoothScrollToBottom(duration);
        if (highlightId) flashLatestMessage(highlightId);
      });
    });
  }, [smoothScrollToBottom, flashLatestMessage]);

  useEffect(() => {
    const contentEl = contentRef.current;
    const containerEl = messagesRef.current;
    if ((!contentEl && !containerEl) || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      if (autoStickRef.current && !scrollAnimRef.current && !pendingScrollRef.current) {
        const container = messagesRef.current;
        if (container) {
          const targetTop = Math.max(0, container.scrollHeight - container.clientHeight);
          if (Math.abs(targetTop - container.scrollTop) > 2) {
            smoothScrollToBottom(360);
          }
        }
      } else {
        updateScrollState();
      }
    });

    if (contentEl) observer.observe(contentEl);
    if (containerEl) observer.observe(containerEl);
    return () => observer.disconnect();
  }, [smoothScrollToBottom, updateScrollState]);

  useEffect(() => {
    if (messages.length === 0) return;

    const latest = messages[messages.length - 1];
    const latestId = latest?.id;
    const isInitialLoad = !hasLoadedRef.current;

    if (isInitialLoad) {
      hasLoadedRef.current = true;
      forceScrollRef.current = false;
      prevLastIdRef.current = latestId;
      prevCountRef.current = messages.length;
      knownIdsRef.current = new Set(messages.map((m) => m.id));

      const recentIds = new Set(messages.slice(-8).map((m) => m.id));
      setAnimatedIds(recentIds);
      scheduleScrollToLatest(820, latestId);
      return;
    }

    const newlyAdded = messages.filter((m) => !knownIdsRef.current.has(m.id));
    if (newlyAdded.length === 0 && !forceScrollRef.current) {
      return;
    }

    messages.forEach((m) => knownIdsRef.current.add(m.id));
    if (newlyAdded.length > 0) {
      setAnimatedIds((prev) => {
        const next = new Set(prev);
        newlyAdded.forEach((m) => next.add(m.id));
        return next;
      });
    }

    forceScrollRef.current = false;
    prevLastIdRef.current = latestId;
    prevCountRef.current = messages.length;

    // Always smoothly scroll to show the latest / newly arrived message
    scheduleScrollToLatest(640, latestId);
  }, [messages, scheduleScrollToLatest]);

  const handleImageLoad = () => {
    if (autoStickRef.current || isNearBottomRef.current) {
      smoothScrollToBottom(380);
    } else {
      updateScrollState();
    }
  };

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be smaller than 4 MB.');
      return;
    }
    setError('');
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  const removeImage = () => {
    if (preview) URL.revokeObjectURL(preview);
    setImage(null);
    setPreview('');
  };

  const showReplyToast = useCallback((msg) => {
    setReplyToast(msg);
    if (replyToastTimerRef.current) clearTimeout(replyToastTimerRef.current);
    replyToastTimerRef.current = setTimeout(() => {
      setReplyToast('');
    }, 2400);
  }, []);

  const startReply = useCallback((message) => {
    setError('');
    setReplyingTo({
      id: String(message.id),
      name: message.name || 'Student',
      text: String(message.text || '').trim().slice(0, 200),
      has_image: Boolean(message.image_url),
      has_audio: Boolean(message.audio_url),
      audio_duration: Number(message.audio_duration || 0),
    });
    requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const cancelReply = useCallback(() => {
    setReplyingTo(null);
  }, []);

  const jumpToMessage = useCallback((targetId) => {
    const id = String(targetId || '');
    const node = messageNodesRef.current.get(id);
    if (!node) {
      showReplyToast('Original message is no longer available.');
      return;
    }

    handleUserScrollIntent();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    node.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
    flashLatestMessage(id);
  }, [flashLatestMessage, handleUserScrollIntent, showReplyToast]);

  const openDeleteModal = useCallback((message) => {
    setDeleteError('');
    setDeleteTarget(message);
  }, []);

  const closeDeleteModal = useCallback(() => {
    if (deletingId) return;
    setDeleteTarget(null);
    setDeleteError('');
  }, [deletingId]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || deletingId) return;

    const targetId = String(deleteTarget.id);
    setDeletingId(targetId);
    setDeleteError('');

    try {
      const params = new URLSearchParams({
        id: targetId,
        email: identity.email || '',
      });
      const response = await fetch(`/api/community?${params.toString()}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not delete message.');

      setDeleteTarget(null);
      setExitingIds((prev) => {
        const next = new Set(prev);
        next.add(targetId);
        return next;
      });

      if (replyingTo?.id === targetId) {
        setReplyingTo(null);
      }
      if (activeAudioIdRef.current === targetId) {
        if (audioPlayerRef.current) {
          audioPlayerRef.current.pause();
          audioPlayerRef.current.src = '';
        }
        setActiveAudioId(null);
        setAudioIsPlaying(false);
        setAudioBuffering(false);
        setAudioCurrentTime(0);
        setAudioDuration(0);
      }

      const timer = setTimeout(() => {
        deleteAnimTimersRef.current.delete(targetId);
        knownIdsRef.current.delete(targetId);
        messageNodesRef.current.delete(targetId);
        setMessages((current) => current.filter((m) => String(m.id) !== targetId));
        setExitingIds((prev) => {
          const next = new Set(prev);
          next.delete(targetId);
          return next;
        });
        setAnimatedIds((prev) => {
          const next = new Set(prev);
          next.delete(targetId);
          return next;
        });
      }, 220);

      deleteAnimTimersRef.current.set(targetId, timer);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingId(null);
    }
  }, [deleteTarget, deletingId, identity.email, replyingTo]);

  const imageMessages = useMemo(
    () => messages.filter((m) => Boolean(m.image_url)),
    [messages],
  );

  const activeImageIndex = useMemo(() => {
    if (!lightboxId) return -1;
    return imageMessages.findIndex((m) => String(m.id) === lightboxId);
  }, [imageMessages, lightboxId]);

  const activeImageMessage = activeImageIndex >= 0 ? imageMessages[activeImageIndex] : null;

  const resetViewerTransform = useCallback(() => {
    setViewerZoom(1);
    setViewerRotation(0);
    setViewerOffset({ x: 0, y: 0 });
    setViewerDragY(0);
    setViewerIsDragging(false);
    viewerPointerRef.current = null;
  }, []);

  const openLightbox = useCallback((message) => {
    if (!message?.image_url) return;
    resetViewerTransform();
    setLightboxId(String(message.id));
  }, [resetViewerTransform]);

  const closeLightbox = useCallback(() => {
    setLightboxId(null);
    resetViewerTransform();
  }, [resetViewerTransform]);

  const goToPrevImage = useCallback(() => {
    if (imageMessages.length <= 1 || activeImageIndex < 0) return;
    const prevIdx = (activeImageIndex - 1 + imageMessages.length) % imageMessages.length;
    resetViewerTransform();
    setLightboxId(String(imageMessages[prevIdx].id));
  }, [activeImageIndex, imageMessages, resetViewerTransform]);

  const goToNextImage = useCallback(() => {
    if (imageMessages.length <= 1 || activeImageIndex < 0) return;
    const nextIdx = (activeImageIndex + 1) % imageMessages.length;
    resetViewerTransform();
    setLightboxId(String(imageMessages[nextIdx].id));
  }, [activeImageIndex, imageMessages, resetViewerTransform]);

  const applyViewerZoom = useCallback((nextZoom) => {
    const clamped = Math.min(4, Math.max(1, Number(nextZoom.toFixed(2))));
    setViewerZoom(clamped);
    if (clamped <= 1) {
      setViewerOffset({ x: 0, y: 0 });
    }
  }, []);

  const toggleViewerZoom = useCallback(() => {
    if (viewerZoom > 1.05) {
      setViewerZoom(1);
      setViewerOffset({ x: 0, y: 0 });
    } else {
      setViewerZoom(2);
    }
  }, [viewerZoom]);

  const rotateViewerImage = useCallback(() => {
    setViewerRotation((prev) => (prev + 90) % 360);
  }, []);

  const downloadViewerImage = useCallback(async () => {
    const url = activeImageMessage?.image_url;
    if (!url || viewerDownloading) return;

    setViewerDownloading(true);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const rawName = url.split('?')[0].split('/').pop() || 'community-image.jpg';
      const safeName = rawName.replace(/[^a-zA-Z0-9._-]/g, '_');

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    } finally {
      setViewerDownloading(false);
    }
  }, [activeImageMessage, viewerDownloading]);

  useEffect(() => {
    const stage = lightboxStageRef.current;
    if (!activeImageMessage || !stage) return;
    const onWheel = (event) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.3 : -0.3;
      setViewerZoom((prev) => {
        const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
        if (next <= 1) setViewerOffset({ x: 0, y: 0 });
        return next;
      });
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [activeImageMessage]);

  const handleViewerPointerDown = useCallback((event) => {
    if (event.button !== undefined && event.button !== 0) return;
    viewerMovedRef.current = false;
    viewerPointerRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: viewerOffset.x,
      originY: viewerOffset.y,
    };
    setViewerIsDragging(true);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
  }, [viewerOffset.x, viewerOffset.y]);

  const handleViewerPointerMove = useCallback((event) => {
    const start = viewerPointerRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    const dx = event.clientX - start.startX;
    const dy = event.clientY - start.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      viewerMovedRef.current = true;
    }

    if (viewerZoom > 1.01) {
      const maxPan = 280 * viewerZoom;
      setViewerOffset({
        x: Math.max(-maxPan, Math.min(maxPan, start.originX + dx)),
        y: Math.max(-maxPan, Math.min(maxPan, start.originY + dy)),
      });
    } else if (dy > 0 && Math.abs(dy) > Math.abs(dx)) {
      setViewerDragY(Math.min(220, dy));
    }
  }, [viewerZoom]);

  const handleViewerPointerUp = useCallback((event) => {
    const start = viewerPointerRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    const dx = event.clientX - start.startX;
    const dy = event.clientY - start.startY;
    viewerPointerRef.current = null;
    setViewerIsDragging(false);

    if (viewerZoom <= 1.01) {
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)) {
        closeLightbox();
        return;
      }
      setViewerDragY(0);

      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.25 && imageMessages.length > 1) {
        if (dx < 0) goToNextImage();
        else goToPrevImage();
        return;
      }
    }

    if (!viewerMovedRef.current && event.pointerType === 'touch') {
      const now = Date.now();
      if (now - viewerLastTapRef.current < 290) {
        toggleViewerZoom();
        viewerLastTapRef.current = 0;
      } else {
        viewerLastTapRef.current = now;
      }
    }
  }, [closeLightbox, goToNextImage, goToPrevImage, imageMessages.length, toggleViewerZoom, viewerZoom]);

  const replyFromLightbox = useCallback(() => {
    if (!activeImageMessage) return;
    const msg = activeImageMessage;
    closeLightbox();
    setTimeout(() => startReply(msg), 60);
  }, [activeImageMessage, closeLightbox, startReply]);

  const formatViewerTime = useCallback((iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) return `Today, ${timeStr}`;
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${timeStr}`;
    const dayStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${dayStr}, ${timeStr}`;
  }, []);

  // Close viewer if the currently displayed image message was deleted
  useEffect(() => {
    if (lightboxId && !activeImageMessage) {
      closeLightbox();
    }
  }, [lightboxId, activeImageMessage, closeLightbox]);

  // Lock background scroll while lightbox is open
  useEffect(() => {
    if (!activeImageMessage) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeImageMessage]);

  useEffect(() => {
    if (!activeImageMessage && !deleteTarget && !replyingTo) return;
    const onKeyDown = (event) => {
      if (activeImageMessage) {
        if (event.key === 'Escape') {
          closeLightbox();
        } else if (event.key === 'ArrowLeft') {
          goToPrevImage();
        } else if (event.key === 'ArrowRight') {
          goToNextImage();
        } else if (event.key === '+' || event.key === '=') {
          applyViewerZoom(viewerZoom + 0.5);
        } else if (event.key === '-') {
          applyViewerZoom(viewerZoom - 0.5);
        } else if (event.key === '0') {
          resetViewerTransform();
        } else if (event.key === 'r' || event.key === 'R') {
          rotateViewerImage();
        }
        return;
      }

      if (event.key !== 'Escape') return;
      if (deleteTarget) {
        closeDeleteModal();
      } else if (replyingTo) {
        cancelReply();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeImageMessage,
    applyViewerZoom,
    cancelReply,
    closeDeleteModal,
    closeLightbox,
    deleteTarget,
    goToNextImage,
    goToPrevImage,
    replyingTo,
    resetViewerTransform,
    rotateViewerImage,
    viewerZoom,
  ]);

  // Keep refs synced for event listeners & async callbacks
  useEffect(() => {
    messagesStateRef.current = messages;
  }, [messages]);

  useEffect(() => {
    activeAudioIdRef.current = activeAudioId;
  }, [activeAudioId]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
    if (audioPlayerRef.current) {
      audioPlayerRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    voiceModeRef.current = voiceMode;
  }, [voiceMode]);

  useEffect(() => {
    voiceLockedRef.current = voiceLocked;
  }, [voiceLocked]);

  const markVoiceHeard = useCallback((id) => {
    const strId = String(id || '');
    if (!strId) return;
    setHeardVoiceIds((prev) => {
      if (prev.has(strId)) return prev;
      const next = new Set(prev);
      next.add(strId);
      try {
        localStorage.setItem('kolfe_voice_heard_ids', JSON.stringify(Array.from(next).slice(-200)));
      } catch {}
      return next;
    });
  }, []);

  const activeAudioMessage = useMemo(
    () => (activeAudioId ? messages.find((m) => String(m.id) === activeAudioId) || null : null),
    [activeAudioId, messages],
  );

  const stopGlobalAudio = useCallback(() => {
    const audio = audioPlayerRef.current;
    if (audio) {
      audio.pause();
      audio.src = '';
    }
    setActiveAudioId(null);
    setAudioIsPlaying(false);
    setAudioBuffering(false);
    setAudioCurrentTime(0);
    setAudioDuration(0);
  }, []);

  const playVoiceMessage = useCallback(async (message) => {
    const audio = audioPlayerRef.current;
    const msgId = String(message?.id || '');
    if (!audio || !msgId || !message?.audio_url) return;

    const sameTrack = activeAudioIdRef.current === msgId && audio.src;
    if (sameTrack) {
      if (!audio.paused) {
        audio.pause();
        setAudioIsPlaying(false);
      } else {
        try {
          audio.playbackRate = playbackRateRef.current;
          await audio.play();
          setAudioIsPlaying(true);
        } catch {
          setError('Unable to play this voice message.');
        }
      }
      return;
    }

    setError('');
    markVoiceHeard(msgId);
    setActiveAudioId(msgId);
    setAudioCurrentTime(0);
    setAudioDuration(Number(message.audio_duration || 0));
    setAudioBuffering(true);
    setAudioIsPlaying(false);

    audio.src = message.audio_url;
    audio.playbackRate = playbackRateRef.current;
    audio.load();

    try {
      await audio.play();
      setAudioIsPlaying(true);
    } catch {
      setAudioBuffering(false);
      setAudioIsPlaying(false);
      setError('Could not play this voice message. Try again or download it.');
    }
  }, [markVoiceHeard]);

  const seekVoiceMessage = useCallback(async (message, fraction) => {
    const audio = audioPlayerRef.current;
    const msgId = String(message?.id || '');
    if (!audio || !msgId || !message?.audio_url) return;

    const clamped = Math.min(1, Math.max(0, Number(fraction) || 0));
    if (activeAudioIdRef.current !== msgId || !audio.src) {
      markVoiceHeard(msgId);
      setActiveAudioId(msgId);
      setAudioBuffering(true);
      audio.src = message.audio_url;
      audio.playbackRate = playbackRateRef.current;
      audio.load();

      const applySeekOnReady = () => {
        const dur = Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : Number(message.audio_duration || 0);
        if (dur > 0) {
          audio.currentTime = clamped * dur;
          setAudioCurrentTime(clamped * dur);
          setAudioDuration(dur);
        }
        audio.play().then(() => setAudioIsPlaying(true)).catch(() => {});
      };

      if (audio.readyState >= 1) {
        applySeekOnReady();
      } else {
        audio.addEventListener('loadedmetadata', applySeekOnReady, { once: true });
      }
      return;
    }

    const dur = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : Number(message.audio_duration || 0);
    if (dur > 0) {
      const target = clamped * dur;
      audio.currentTime = target;
      setAudioCurrentTime(target);
      setAudioDuration(dur);
    }
  }, [markVoiceHeard]);

  const cyclePlaybackSpeed = useCallback(() => {
    setPlaybackRate((prev) => {
      const next = getNextPlaybackSpeed(prev);
      playbackRateRef.current = next;
      if (audioPlayerRef.current) {
        audioPlayerRef.current.playbackRate = next;
      }
      try {
        localStorage.setItem('kolfe_voice_speed', String(next));
      } catch {}
      showReplyToast(`Playback speed: ${formatSpeedLabel(next)}`);
      return next;
    });
  }, [showReplyToast]);

  const handleGlobalAudioEnded = useCallback(() => {
    const finishedId = activeAudioIdRef.current;
    setAudioIsPlaying(false);
    setAudioBuffering(false);
    setAudioCurrentTime(0);

    // Telegram-style auto-play next voice message in chat
    const list = messagesStateRef.current;
    const finishedIdx = list.findIndex((m) => String(m.id) === finishedId);
    if (finishedIdx >= 0) {
      const nextVoice = list.slice(finishedIdx + 1).find((m) => Boolean(m.audio_url));
      if (nextVoice) {
        playVoiceMessage(nextVoice);
        const node = messageNodesRef.current.get(String(nextVoice.id));
        if (node) {
          node.scrollIntoView({ behavior: 'smooth', block: 'center' });
          flashLatestMessage(String(nextVoice.id));
        }
        return;
      }
    }
    setActiveAudioId(null);
  }, [flashLatestMessage, playVoiceMessage]);

  const handleMiniScrub = useCallback((event) => {
    if (!activeAudioMessage || !miniProgressRef.current) return;
    const rect = miniProgressRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const frac = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    seekVoiceMessage(activeAudioMessage, frac);
  }, [activeAudioMessage, seekVoiceMessage]);

  // --- Voice Recording Helpers ---
  const triggerHaptic = useCallback((ms = 12) => {
    try {
      navigator.vibrate?.(ms);
    } catch {}
  }, []);

  const stopLevelMonitor = useCallback(() => {
    if (levelRafRef.current) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = 0;
    }
  }, []);

  const clearVoiceTimer = useCallback(() => {
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
  }, []);

  const revokeDraftUrl = useCallback(() => {
    if (voiceDraftUrlRef.current) {
      URL.revokeObjectURL(voiceDraftUrlRef.current);
      voiceDraftUrlRef.current = '';
    }
    setVoiceDraftUrl('');
  }, []);

  const releaseMediaResources = useCallback(() => {
    stopLevelMonitor();
    clearVoiceTimer();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }, [clearVoiceTimer, stopLevelMonitor]);

  const resetVoiceUI = useCallback(() => {
    revokeDraftUrl();
    audioChunksRef.current = [];
    voiceSamplesRef.current = [];
    voiceElapsedRef.current = 0;
    voiceActionRef.current = null;
    voiceCapHitRef.current = false;
    mediaRecorderRef.current = null;
    setVoiceMode('idle');
    setVoiceLocked(false);
    setVoiceElapsed(0);
    setVoiceLiveLevels([]);
    setVoiceDraftSamples([]);
    setVoiceCancelProgress(0);
    setVoiceLockProgress(0);
  }, [revokeDraftUrl]);

  const startLevelMonitor = useCallback(() => {
    stopLevelMonitor();
    const analyser = analyserRef.current;
    if (!analyser) return;
    const buffer = new Uint8Array(analyser.fftSize);
    lastSampleTimeRef.current = 0;

    const tick = (now) => {
      if (voiceModeRef.current !== 'recording') return;
      if (now - lastSampleTimeRef.current >= 70) {
        lastSampleTimeRef.current = now;
        analyser.getByteTimeDomainData(buffer);
        let sumSq = 0;
        for (let i = 0; i < buffer.length; i += 1) {
          const norm = (buffer[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / buffer.length);
        const level = Math.min(1, Math.max(0.08, rms * 3.8));
        voiceSamplesRef.current.push(level);
        setVoiceLiveLevels((prev) => {
          const next = prev.length >= 30 ? prev.slice(prev.length - 29) : prev.slice();
          next.push(level);
          return next;
        });
      }
      levelRafRef.current = requestAnimationFrame(tick);
    };

    levelRafRef.current = requestAnimationFrame(tick);
  }, [stopLevelMonitor]);

  const startVoiceTimer = useCallback(() => {
    clearVoiceTimer();
    const startTs = Date.now() - voiceElapsedRef.current * 1000;
    voiceTimerRef.current = setInterval(() => {
      if (voiceModeRef.current !== 'recording') return;
      const secs = (Date.now() - startTs) / 1000;
      voiceElapsedRef.current = secs;
      setVoiceElapsed(secs);

      if (secs >= MAX_VOICE_DURATION_SEC && !voiceCapHitRef.current) {
        voiceCapHitRef.current = true;
        const recorder = mediaRecorderRef.current;
        if (recorder && recorder.state === 'recording') {
          try {
            recorder.requestData();
            recorder.pause();
          } catch {}
          stopLevelMonitor();
          clearVoiceTimer();
          const mime = recorderMimeRef.current.baseMime || 'audio/webm';
          const previewBlob = new Blob(audioChunksRef.current, { type: mime });
          revokeDraftUrl();
          const url = URL.createObjectURL(previewBlob);
          voiceDraftUrlRef.current = url;
          setVoiceDraftUrl(url);
          setVoiceDraftSamples([...voiceSamplesRef.current]);
          setVoiceMode('paused');
          setVoiceLocked(true);
          showReplyToast('Max 5:00 reached — ready to review & send!');
        }
      }
    }, 100);
  }, [clearVoiceTimer, revokeDraftUrl, showReplyToast, stopLevelMonitor]);

  const uploadAndSendVoiceBlob = useCallback(async (blob, durationSec, samples) => {
    if (!blob || blob.size < 250 || durationSec < 0.5) {
      showReplyToast('Hold longer to record a voice message.');
      return;
    }
    if (blob.size > MAX_VOICE_FILE_BYTES) {
      setError('Voice message exceeded 4 MB limit. Try recording a shorter note.');
      return;
    }

    setVoiceUploading(true);
    setError('');

    try {
      const { baseMime, ext } = recorderMimeRef.current;
      const mimeType = (blob.type || baseMime || 'audio/webm').split(';')[0];
      const file = new File([blob], `voice-${Date.now()}.${ext || 'webm'}`, { type: mimeType });
      const formData = new FormData();
      formData.append('file', file);

      const upload = await fetch('/api/upload', { method: 'POST', body: formData });
      const uploadData = await upload.json();
      if (!upload.ok) throw new Error(uploadData.error || 'Voice upload failed');

      const waveform = downsampleWaveform(samples, WAVEFORM_BAR_COUNT);
      const response = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...identity,
          text: text.trim(),
          imageUrl: '',
          audioUrl: uploadData.fileUrl,
          audioDuration: Math.round(durationSec * 10) / 10,
          audioWaveform: waveform,
          replyTo: replyingTo,
        }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || 'Voice message could not be sent');

      forceScrollRef.current = true;
      setMessages((current) => [...current, saved]);
      setText('');
      setReplyingTo(null);
      markVoiceHeard(saved.id);
      triggerHaptic(18);
    } catch (err) {
      setError(err.message || 'Could not send voice message.');
    } finally {
      setVoiceUploading(false);
    }
  }, [identity, markVoiceHeard, replyingTo, showReplyToast, text, triggerHaptic]);

  const startVoiceRecording = useCallback(async ({ locked = true } = {}) => {
    if (voiceStartingRef.current || voiceModeRef.current !== 'idle' || sending || voiceUploading) {
      return false;
    }
    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Voice recording is not supported in this browser.');
      return false;
    }

    // Pause any playing voice note so it won't bleed into the mic
    if (audioPlayerRef.current && !audioPlayerRef.current.paused) {
      audioPlayerRef.current.pause();
      setAudioIsPlaying(false);
    }

    voiceStartingRef.current = true;
    setError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      const mimeConfig = pickRecordingMimeType();
      recorderMimeRef.current = mimeConfig;

      const options = { audioBitsPerSecond: 48000 };
      if (mimeConfig.mimeType) options.mimeType = mimeConfig.mimeType;

      let recorder;
      try {
        recorder = new MediaRecorder(stream, options);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      audioChunksRef.current = [];
      voiceSamplesRef.current = [];
      voiceElapsedRef.current = 0;
      voiceActionRef.current = null;
      voiceCapHitRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const action = voiceActionRef.current;
        const chunks = audioChunksRef.current.slice();
        const duration = voiceElapsedRef.current;
        const samples = voiceSamplesRef.current.slice();
        const baseMime = recorderMimeRef.current.baseMime || 'audio/webm';
        releaseMediaResources();
        resetVoiceUI();

        if (action === 'send') {
          const blob = new Blob(chunks, { type: baseMime });
          uploadAndSendVoiceBlob(blob, duration, samples);
        } else if (action === 'cancel') {
          showReplyToast('Voice recording discarded');
        }
      };

      mediaRecorderRef.current = recorder;

      // Setup Web Audio analyser for live waveform
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioContextRef.current = ctx;
          analyserRef.current = analyser;
        }
      } catch {
        // Waveform fallback still works cleanly
      }

      recorder.start(180);
      const pointerStillHeld = Boolean(micPointerRef.current);
      const effectiveLocked = locked || !pointerStillHeld;
      voiceModeRef.current = 'recording';
      setVoiceMode('recording');
      setVoiceLocked(effectiveLocked);
      setVoiceElapsed(0);
      setVoiceLiveLevels([]);
      setVoiceCancelProgress(0);
      setVoiceLockProgress(0);
      triggerHaptic(14);
      startLevelMonitor();
      startVoiceTimer();
      return true;
    } catch (err) {
      releaseMediaResources();
      resetVoiceUI();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setError('Microphone access denied. Please allow microphone permission in your browser.');
      } else if (err?.name === 'NotFoundError') {
        setError('No microphone detected on this device.');
      } else {
        setError('Could not start voice recording. Check microphone settings.');
      }
      return false;
    } finally {
      voiceStartingRef.current = false;
    }
  }, [
    releaseMediaResources,
    resetVoiceUI,
    sending,
    showReplyToast,
    startLevelMonitor,
    startVoiceTimer,
    triggerHaptic,
    uploadAndSendVoiceBlob,
    voiceUploading,
  ]);

  const cancelVoiceRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      releaseMediaResources();
      resetVoiceUI();
      return;
    }
    voiceActionRef.current = 'cancel';
    try {
      recorder.stop();
    } catch {
      releaseMediaResources();
      resetVoiceUI();
    }
    triggerHaptic(10);
  }, [releaseMediaResources, resetVoiceUI, triggerHaptic]);

  const pauseVoiceRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== 'recording') return;

    stopLevelMonitor();
    clearVoiceTimer();
    try {
      recorder.requestData();
      recorder.pause();
    } catch {
      return;
    }

    // Small tick so final chunk from requestData lands before building preview blob
    setTimeout(() => {
      const mime = recorderMimeRef.current.baseMime || 'audio/webm';
      const blob = new Blob(audioChunksRef.current, { type: mime });
      revokeDraftUrl();
      const url = URL.createObjectURL(blob);
      voiceDraftUrlRef.current = url;
      setVoiceDraftUrl(url);
      setVoiceDraftSamples([...voiceSamplesRef.current]);
      voiceModeRef.current = 'paused';
      setVoiceMode('paused');
      setVoiceLocked(true);
    }, 60);
  }, [clearVoiceTimer, revokeDraftUrl, stopLevelMonitor]);

  const resumeVoiceRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== 'paused' || voiceElapsedRef.current >= MAX_VOICE_DURATION_SEC) {
      return;
    }
    revokeDraftUrl();
    try {
      recorder.resume();
    } catch {
      return;
    }
    voiceModeRef.current = 'recording';
    setVoiceMode('recording');
    startLevelMonitor();
    startVoiceTimer();
  }, [revokeDraftUrl, startLevelMonitor, startVoiceTimer]);

  const sendVoiceRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    if (voiceElapsedRef.current < 0.5) {
      cancelVoiceRecording();
      showReplyToast('Hold longer to record a voice message.');
      return;
    }
    voiceActionRef.current = 'send';
    stopLevelMonitor();
    clearVoiceTimer();
    try {
      if (recorder.state === 'paused') {
        recorder.stop();
      } else {
        recorder.requestData();
        recorder.stop();
      }
    } catch {
      releaseMediaResources();
      resetVoiceUI();
    }
  }, [cancelVoiceRecording, clearVoiceTimer, releaseMediaResources, resetVoiceUI, showReplyToast, stopLevelMonitor]);

  // Telegram-style pointer handlers on Mic button: Tap = hands-free, Hold+Release = instant send, Slide left = cancel, Slide up = lock
  const handleMicPointerDown = useCallback((event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (voiceModeRef.current !== 'idle' || sending || voiceUploading) return;
    event.preventDefault();
    micPointerRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startTime: Date.now(),
      cancelled: false,
      locked: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {}
    startVoiceRecording({ locked: false });
  }, [sending, startVoiceRecording, voiceUploading]);

  const handleMicPointerMove = useCallback((event) => {
    const p = micPointerRef.current;
    if (!p || p.pointerId !== event.pointerId || p.locked || p.cancelled) return;
    if (voiceModeRef.current !== 'recording' || voiceLockedRef.current) return;

    const dx = event.clientX - p.startX;
    const dy = event.clientY - p.startY;

    const cancelProg = dx < -12 ? Math.min(1, (-dx - 12) / 86) : 0;
    const lockProg = dy < -12 ? Math.min(1, (-dy - 12) / 56) : 0;
    setVoiceCancelProgress(cancelProg);
    setVoiceLockProgress(lockProg);

    if (cancelProg >= 1) {
      p.cancelled = true;
      micPointerRef.current = null;
      cancelVoiceRecording();
    } else if (lockProg >= 1) {
      p.locked = true;
      setVoiceLocked(true);
      setVoiceCancelProgress(0);
      setVoiceLockProgress(0);
      triggerHaptic(18);
    }
  }, [cancelVoiceRecording, triggerHaptic]);

  const handleMicPointerUp = useCallback((event) => {
    const p = micPointerRef.current;
    if (!p || p.pointerId !== event.pointerId) return;
    micPointerRef.current = null;
    setVoiceCancelProgress(0);
    setVoiceLockProgress(0);

    if (p.cancelled || p.locked || voiceLockedRef.current) return;
    const heldMs = Date.now() - p.startTime;

    // Quick click/tap (< 480ms) locks hands-free mode; sustained press-and-hold sends on release!
    if (heldMs < 480) {
      setVoiceLocked(true);
      return;
    }

    if (voiceModeRef.current === 'recording') {
      sendVoiceRecording();
    }
  }, [sendVoiceRecording]);

  // Cleanup recording resources on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        voiceActionRef.current = null;
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      releaseMediaResources();
      if (voiceDraftUrlRef.current) {
        URL.revokeObjectURL(voiceDraftUrlRef.current);
      }
    };
  }, [releaseMediaResources]);

  // Escape discards active voice recording if no modal/lightbox is open
  useEffect(() => {
    if (voiceMode === 'idle' || activeImageMessage || deleteTarget) return;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        cancelVoiceRecording();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeImageMessage, cancelVoiceRecording, deleteTarget, voiceMode]);

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!text.trim() && !image) return;

    setSending(true);
    setError('');

    try {
      let imageUrl = '';
      if (image) {
        const formData = new FormData();
        formData.append('file', image);
        const upload = await fetch('/api/upload', { method: 'POST', body: formData });
        const uploadData = await upload.json();
        if (!upload.ok) throw new Error(uploadData.error || 'Image upload failed');
        imageUrl = uploadData.fileUrl;
      }

      const response = await fetch('/api/community', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...identity,
          text: text.trim(),
          imageUrl,
          replyTo: replyingTo,
        }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || 'Message could not be sent');

      forceScrollRef.current = true;
      setMessages((current) => [...current, saved]);
      setText('');
      setReplyingTo(null);
      setShowEmojiPicker(false);
      removeImage();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const getInitials = (name) => String(name || 'Student').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  const isMine = (message) => message.email && identity.email && message.email.toLowerCase() === identity.email.toLowerCase();

  const canSend = !sending && (Boolean(text.trim()) || Boolean(image));
  const showMicButton = voiceMode === 'idle' && !canSend && !sending && !voiceUploading;
  const activeAudioProgress =
    audioDuration > 0 ? Math.min(1, Math.max(0, audioCurrentTime / audioDuration)) : 0;

  const photoCount = useMemo(() => messages.filter((m) => Boolean(m.image_url)).length, [messages]);
  const voiceCount = useMemo(() => messages.filter((m) => Boolean(m.audio_url)).length, [messages]);
  const isFilteringChat = Boolean(chatSearch.trim()) || chatFilter !== 'all';

  const visibleMessages = useMemo(() => {
    const query = chatSearch.trim().toLowerCase();
    return messages.filter((m) => {
      if (chatFilter === 'photos' && !m.image_url) return false;
      if (chatFilter === 'voice' && !m.audio_url) return false;
      if (!query) return true;
      return (
        String(m.text || '').toLowerCase().includes(query) ||
        String(m.name || '').toLowerCase().includes(query)
      );
    });
  }, [messages, chatSearch, chatFilter]);

  const EMOJI_GROUPS = [
    {
      id: 'holiday',
      label: '🎄 Holiday',
      emojis: ['🎄', '🎅', '🤶', '❄️', '☃️', '🎁', '🔔', '🕯️', '🌟', '✨', '🎉', '🎊', '🥳', '🥂', '🎆', '🎇', '🪅', '❤️', '💚', '🤍'],
    },
    {
      id: 'faces',
      label: '😊 Faces',
      emojis: ['😀', '😃', '😄', '😁', '😆', '😂', '🤣', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😎', '🤓', '🧐', '🤔', '😮', '😭', '😅', '😴', '🤯', '🥳'],
    },
    {
      id: 'study',
      label: '📚 Study',
      emojis: ['📚', '📖', '📝', '✏️', '🖊️', '📐', '📏', '🧮', '🔬', '🧪', '🧬', '🌍', '💻', '🧠', '💡', '🎓', '🏆', '🥇', '📊', '⏰'],
    },
    {
      id: 'hands',
      label: '👏 Hands',
      emojis: ['👍', '👎', '👏', '🙌', '🙏', '🤝', '✌️', '🤞', '🤟', '💪', '👌', '✍️', '👋', '🫡', '🫶', '☝️'],
    },
    {
      id: 'symbols',
      label: '🔥 More',
      emojis: ['🔥', '💯', '⭐', '⚡', '✅', '❌', '❗', '❓', '💬', '📢', '🎯', '🚀', '☕', '🍀', '🌹', '🌈', '🕊️', '🎶'],
    },
  ];

  const activeEmojiGroup = EMOJI_GROUPS.find((g) => g.id === emojiTab) || EMOJI_GROUPS[0];

  const appendEmoji = (emoji) => {
    setText((prev) => `${prev}${emoji}`);
    inputRef.current?.focus();
  };

  const insertStarter = (starter) => {
    setText(starter);
    setShowEmojiPicker(false);
    inputRef.current?.focus();
  };

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 130);
    el.style.height = `${Math.max(nextHeight, 36)}px`;
  }, [text]);

  return (
    <main ref={mainRef} className="community-main">
      {/* Hidden global audio element for Telegram-style single-stream voice playback */}
      <audio
        ref={audioPlayerRef}
        preload="none"
        onLoadStart={() => setAudioBuffering(true)}
        onCanPlay={() => setAudioBuffering(false)}
        onPlaying={() => {
          setAudioBuffering(false);
          setAudioIsPlaying(true);
        }}
        onPause={() => setAudioIsPlaying(false)}
        onWaiting={() => setAudioBuffering(true)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setAudioDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setAudioDuration(d);
        }}
        onTimeUpdate={(e) => setAudioCurrentTime(e.currentTarget.currentTime)}
        onEnded={handleGlobalAudioEnded}
        onError={() => {
          setAudioBuffering(false);
          setAudioIsPlaying(false);
        }}
      />

      <div className="community-shell">
        <aside className="community-sidebar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', marginBottom: '1.15rem' }}>
            <div style={{ width: 42, height: 42, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.14)' }}><Users size={22} /></div>
            <div><strong style={{ display: 'block' }}>Kolfe Community</strong><small style={{ color: '#c7d2fe' }}>2027 Student Chat</small></div>
          </div>

          <div style={{ borderRadius: 14, padding: '.9rem 1rem', marginBottom: '.85rem', background: 'linear-gradient(135deg, rgba(16,185,129,.26), rgba(220,38,38,.22))', border: '1px solid rgba(254,240,138,.35)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem', fontSize: '.78rem', fontWeight: 800, color: '#fef08a' }}>
              <Sparkles size={14} /> Merry Christmas &amp; 2027!
            </div>
            <p style={{ margin: '.45rem 0 0', fontSize: '.75rem', lineHeight: 1.5, color: '#f8fafc' }}>
              Celebrate the holiday and study together with classmates.
            </p>
          </div>

          <div style={{ borderRadius: 14, padding: '1rem', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem', fontSize: '.88rem' }}><Wifi size={16} color="#86efac" /> Community online</div>
            <p style={{ margin: '.75rem 0 0', fontSize: '.78rem', lineHeight: 1.6, color: '#e0e7ff' }}>Share study help, voice notes, questions, and useful images. Please stay respectful.</p>
          </div>
          <div style={{ marginTop: '.85rem', borderRadius: 14, padding: '.85rem 1rem', background: 'rgba(15,23,42,.22)', border: '1px solid rgba(255,255,255,.08)', fontSize: '.78rem', color: '#e0e7ff' }}>
            <strong style={{ display: 'block', marginBottom: '.35rem', color: '#ffffff' }}>{messages.length} {messages.length === 1 ? 'message' : 'messages'}</strong>
            <div style={{ display: 'flex', gap: '.75rem', fontSize: '.72rem', color: '#c7d2fe', marginBottom: '.35rem' }}>
              <span>📷 {photoCount} photos</span>
              <span>🎤 {voiceCount} voice</span>
            </div>
            <span style={{ color: '#c7d2fe' }}>Tap or hold the mic to send voice notes, or reply to any message.</span>
          </div>
        </aside>

        <section className="community-chat-panel">
          <header className="community-header">
            <div className="community-header-info">
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '.45rem' }}>
                  <h1 className="community-header-title">Study Community</h1>
                  <span className="community-holiday-pill">🎄 2027</span>
                </div>
                <p className="community-header-sub">
                  <span className="community-live-dot" />
                  <span>Everyone · {messages.length} {messages.length === 1 ? 'message' : 'messages'}</span>
                </p>
              </div>
            </div>
            <div className="community-header-actions">
              <button
                type="button"
                className={`community-search-btn ${chatSearchOpen || isFilteringChat ? 'is-active' : ''}`}
                onClick={() => setChatSearchOpen((prev) => !prev)}
                title="Search & filter messages"
                aria-label="Toggle chat search and filters"
              >
                <Search size={17} />
              </button>
              <div className="community-header-avatar">{getInitials(identity.name)}</div>
            </div>
          </header>

          {activeAudioMessage ? (
            <div className="community-mini-player" role="region" aria-label="Now playing voice message">
              <button
                type="button"
                className="community-mini-play-btn"
                onClick={() => playVoiceMessage(activeAudioMessage)}
                aria-label={audioIsPlaying ? 'Pause voice message' : 'Play voice message'}
              >
                {audioBuffering ? (
                  <Loader2 size={14} className="community-spin" />
                ) : audioIsPlaying ? (
                  <Pause size={14} fill="currentColor" />
                ) : (
                  <Play size={14} fill="currentColor" style={{ marginLeft: 1 }} />
                )}
              </button>

              <button
                type="button"
                className="community-mini-info"
                onClick={() => jumpToMessage(activeAudioMessage.id)}
                title="Jump to voice message"
              >
                <span className="community-mini-name">{activeAudioMessage.name || 'Student'}</span>
                <span className="community-mini-sub">
                  <Mic size={11} />
                  <span>
                    Voice · {formatAudioTime(audioCurrentTime)} / {formatAudioTime(audioDuration || activeAudioMessage.audio_duration || 0)}
                  </span>
                </span>
              </button>

              <button
                type="button"
                className="community-mini-speed-btn"
                onClick={cyclePlaybackSpeed}
                title="Change playback speed"
              >
                {formatSpeedLabel(playbackRate)}
              </button>

              <button
                type="button"
                className="community-mini-close-btn"
                onClick={stopGlobalAudio}
                title="Close player"
                aria-label="Stop and close audio player"
              >
                <X size={15} />
              </button>

              <div
                ref={miniProgressRef}
                className="community-mini-progress-track"
                onClick={handleMiniScrub}
                role="slider"
                tabIndex={0}
                aria-label="Mini player progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(activeAudioProgress * 100)}
              >
                <div
                  className="community-mini-progress-fill"
                  style={{ transform: `scaleX(${activeAudioProgress})` }}
                />
              </div>
            </div>
          ) : (
            <div style={{ display: 'none' }} aria-hidden="true" />
          )}

          <form
            className={`community-composer ${isScrolledFromTop ? 'is-elevated' : ''}`}
            onSubmit={sendMessage}
          >
            {(chatSearchOpen || isFilteringChat) && (
              <div className="community-search-panel">
                <div className="community-search-row">
                  <Search size={15} style={{ color: '#64748b', flexShrink: 0 }} />
                  <input
                    type="text"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder="Search messages or student name..."
                    className="community-search-input"
                  />
                  {isFilteringChat && (
                    <button
                      type="button"
                      className="community-search-clear"
                      onClick={() => {
                        setChatSearch('');
                        setChatFilter('all');
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div className="community-filter-chips">
                  {[
                    { id: 'all', label: `All (${messages.length})` },
                    { id: 'photos', label: `📷 Photos (${photoCount})` },
                    { id: 'voice', label: `🎤 Voice (${voiceCount})` },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setChatFilter(chip.id)}
                      className={`community-filter-chip ${chatFilter === chip.id ? 'is-active' : ''}`}
                    >
                      {chip.label}
                    </button>
                  ))}
                  {isFilteringChat && (
                    <span className="community-filter-count">
                      {visibleMessages.length} found
                    </span>
                  )}
                </div>
              </div>
            )}

            {replyingTo && (
              <div className="community-reply-bar" role="status" aria-live="polite">
                <div className="community-reply-bar-content">
                  <div className="community-reply-bar-title">
                    <Reply size={13} />
                    <span>Replying to {replyingTo.name}</span>
                  </div>
                  <div className="community-reply-bar-snippet">
                    {replyingTo.has_audio && <Mic size={12} style={{ flexShrink: 0, color: '#6366f1' }} />}
                    {replyingTo.has_image && <ImageIcon size={12} style={{ flexShrink: 0 }} />}
                    <span>
                      {replyingTo.text ||
                        (replyingTo.has_audio
                          ? `Voice message${replyingTo.audio_duration > 0 ? ` · ${formatAudioTime(replyingTo.audio_duration)}` : ''}`
                          : replyingTo.has_image
                          ? 'Photo'
                          : 'Message')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={cancelReply}
                  className="community-reply-cancel-btn"
                  aria-label="Cancel reply"
                  title="Cancel reply (Esc)"
                >
                  <X size={15} />
                </button>
              </div>
            )}

            <div className="community-input-row">
              {voiceMode !== 'idle' ? (
                <VoiceRecorderBar
                  mode={voiceMode}
                  locked={voiceLocked}
                  gestureCancelProgress={voiceCancelProgress}
                  gestureLockProgress={voiceLockProgress}
                  elapsedSeconds={voiceElapsed}
                  liveLevels={voiceLiveLevels}
                  draftUrl={voiceDraftUrl}
                  draftSamples={voiceDraftSamples}
                  canResume={voiceElapsed < MAX_VOICE_DURATION_SEC}
                  uploading={voiceUploading}
                  onCancel={cancelVoiceRecording}
                  onPause={pauseVoiceRecording}
                  onResume={resumeVoiceRecording}
                  onSend={sendVoiceRecording}
                />
              ) : (
                <>
                  <label title="Add image" className="community-upload-btn">
                    <ImagePlus size={20} />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                      onChange={handleImage}
                      style={{ display: 'none' }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((prev) => !prev)}
                    title="Emojis & 2027 Holiday greetings"
                    aria-label="Toggle emoji and quick greetings"
                    className={`community-emoji-toggle-btn ${showEmojiPicker ? 'is-active' : ''}`}
                  >
                    <Smile size={19} />
                  </button>
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={(event) => {
                      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                        event.preventDefault();
                        if (canSend && !voiceUploading) {
                          sendMessage(event);
                        }
                      }
                    }}
                    onFocus={() => {
                      updateLayoutMetricsRef.current();
                      setTimeout(() => updateLayoutMetricsRef.current(), 180);
                      setTimeout(() => updateLayoutMetricsRef.current(), 400);
                    }}
                    onBlur={() => {
                      updateLayoutMetricsRef.current();
                      setTimeout(() => updateLayoutMetricsRef.current(), 180);
                    }}
                    enterKeyHint="enter"
                    autoComplete="off"
                    placeholder={
                      replyingTo
                        ? `Reply to ${replyingTo.name}... (Enter = new line)`
                        : 'Type a message... (Enter = new line)'
                    }
                    className="community-text-input"
                  />
                  {showMicButton ? (
                    <button
                      type="button"
                      onPointerDown={handleMicPointerDown}
                      onPointerMove={handleMicPointerMove}
                      onPointerUp={handleMicPointerUp}
                      onPointerCancel={handleMicPointerUp}
                      onContextMenu={(e) => e.preventDefault()}
                      title="Click to record or hold to send voice message"
                      aria-label="Record voice message"
                      className="community-mic-btn"
                    >
                      <Mic size={19} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!canSend || voiceUploading}
                      title="Send message"
                      aria-label="Send message"
                      className={`community-send-btn ${canSend ? 'is-ready' : ''}`}
                    >
                      {sending || voiceUploading ? (
                        <Loader2 size={18} className="community-spin" />
                      ) : (
                        <Send size={18} />
                      )}
                    </button>
                  )}
                </>
              )}
            </div>

            {showEmojiPicker && voiceMode === 'idle' && (
              <div className="community-emoji-bar">
                <div className="community-emoji-tabs" role="tablist" aria-label="Emoji categories">
                  {EMOJI_GROUPS.map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={emojiTab === group.id}
                      className={`community-emoji-tab ${emojiTab === group.id ? 'is-active' : ''}`}
                      onClick={() => setEmojiTab(group.id)}
                    >
                      {group.label}
                    </button>
                  ))}
                </div>
                <div className="community-emoji-row">
                  {activeEmojiGroup.emojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="community-emoji-btn"
                      onClick={() => appendEmoji(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="community-starter-row">
                  {[
                    '🎄 Merry Christmas & Happy 2027!',
                    '📚 Studying for exams?',
                    '💡 Can someone explain this question?',
                  ].map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      className="community-starter-chip"
                      onClick={() => insertStarter(starter)}
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {preview && (
              <div className="community-preview-bar">
                <div style={{ position: 'relative' }}>
                  <img src={preview} alt="Selected preview" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10, display: 'block' }} />
                  <button
                    type="button"
                    onClick={removeImage}
                    aria-label="Remove image"
                    style={{ position: 'absolute', right: -6, top: -6, width: 20, height: 20, border: 0, borderRadius: '50%', background: '#0f172a', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <span style={{ color: '#e2e8f0', fontSize: '.78rem', fontWeight: 600 }}>Image ready to send</span>
              </div>
            )}

            {error && <div className="community-error">{error}</div>}

            <div className="community-progress-track" aria-hidden="true">
              <div
                className="community-progress-bar"
                style={{ transform: `scaleX(${scrollProgress})` }}
              />
            </div>
          </form>

          <div className="community-messages-wrap">
            <div
              className={`community-scroll-fade-top ${isScrolledFromTop ? 'is-visible' : ''}`}
              aria-hidden="true"
            />

            <div
              ref={messagesRef}
              className="community-messages"
              onScroll={updateScrollState}
              onWheel={handleUserScrollIntent}
              onTouchMove={handleUserScrollIntent}
            >
              <div ref={contentRef} className="community-messages-inner">
              {!isFilteringChat && (
                <div className="community-welcome-2027">
                  <span>🎄</span>
                  <div>
                    <strong>Merry Christmas &amp; Happy New Year 2027!</strong>
                    <small>Share study notes, past exam tips, voice explanations, and holiday greetings.</small>
                  </div>
                </div>
              )}

              {messages.length === 0 && (
                <div style={{ flex: 1, minHeight: '280px', display: 'grid', placeItems: 'center', color: '#64748b', textAlign: 'center', padding: '2rem' }}>
                  <div>
                    <Users size={40} style={{ marginBottom: '.55rem', color: '#818cf8' }} />
                    <p style={{ margin: 0, fontWeight: 600, color: '#334155' }}>Start the conversation</p>
                    <p style={{ margin: '.25rem 0 0', fontSize: '.82rem', color: '#64748b' }}>Type a message in the sticky box above.</p>
                  </div>
                </div>
              )}

              {messages.length > 0 && visibleMessages.length === 0 && (
                <div style={{ flex: 1, minHeight: '220px', display: 'grid', placeItems: 'center', color: '#64748b', textAlign: 'center', padding: '2rem' }}>
                  <div>
                    <Search size={34} style={{ marginBottom: '.55rem', color: '#818cf8' }} />
                    <p style={{ margin: 0, fontWeight: 600, color: '#334155' }}>No matching messages</p>
                    <p style={{ margin: '.25rem 0 0', fontSize: '.82rem', color: '#64748b' }}>Try a different keyword or clear the chat filter.</p>
                  </div>
                </div>
              )}

              {visibleMessages.map((message, index) => {
                const msgId = String(message.id);
                const mine = isMine(message);
                const shouldAnimate = animatedIds.has(message.id);
                const isHighlighted = highlightedId === msgId || highlightedId === message.id;
                const isExiting = exitingIds.has(msgId);
                const isActiveAction =
                  replyingTo?.id === msgId || String(deleteTarget?.id || '') === msgId;
                const delayMs = shouldAnimate ? Math.min(index % 8, 6) * 45 : 0;

                return (
                  <div
                    key={msgId}
                    ref={(el) => {
                      if (el) messageNodesRef.current.set(msgId, el);
                      else messageNodesRef.current.delete(msgId);
                    }}
                    className={`community-message-row ${mine ? 'is-mine' : 'is-other'} ${shouldAnimate ? 'is-entering' : ''} ${isHighlighted ? 'is-highlighted' : ''} ${isExiting ? 'is-exiting' : ''} ${isActiveAction ? 'is-action-active' : ''}`}
                    style={{ animationDelay: `${delayMs}ms` }}
                  >
                    {!mine && (
                      <div className="community-avatar">
                        {getInitials(message.name)}
                      </div>
                    )}
                    <div className="community-bubble-col">
                      {!mine && (
                        <div className="community-author">{message.name || 'Student'}</div>
                      )}
                      <div className="community-bubble-group">
                        <div
                          className={`community-bubble ${mine ? 'is-mine' : 'is-other'} ${message.image_url && !message.text && !message.audio_url ? 'is-image-only' : ''} ${message.audio_url ? 'has-voice' : ''} ${message.reply_to ? 'has-reply' : ''}`}
                        >
                          {message.reply_to && (
                            <button
                              type="button"
                              className={`community-reply-quote ${mine ? 'is-mine' : 'is-other'}`}
                              onClick={() => jumpToMessage(message.reply_to.id)}
                              title="Jump to original message"
                            >
                              <span className="community-reply-quote-author">
                                {message.reply_to.name || 'Student'}
                              </span>
                              <span className="community-reply-quote-text">
                                {message.reply_to.has_audio && (
                                  <Mic size={11} style={{ flexShrink: 0 }} />
                                )}
                                {message.reply_to.has_image && (
                                  <ImageIcon size={11} style={{ flexShrink: 0 }} />
                                )}
                                <span>
                                  {message.reply_to.text ||
                                    (message.reply_to.has_audio
                                      ? 'Voice message'
                                      : message.reply_to.has_image
                                      ? 'Photo'
                                      : 'Message')}
                                </span>
                              </span>
                            </button>
                          )}
                          {message.audio_url && (
                            <div className={message.image_url || message.text ? 'community-voice-wrap' : ''}>
                              <VoiceMessagePlayer
                                message={message}
                                isMine={mine}
                                isActive={activeAudioId === msgId}
                                isPlaying={activeAudioId === msgId && audioIsPlaying}
                                isBuffering={activeAudioId === msgId && audioBuffering}
                                currentTime={activeAudioId === msgId ? audioCurrentTime : 0}
                                duration={activeAudioId === msgId ? audioDuration : Number(message.audio_duration || 0)}
                                playbackRate={playbackRate}
                                isHeard={mine || heardVoiceIds.has(msgId)}
                                onTogglePlay={playVoiceMessage}
                                onSeek={seekVoiceMessage}
                                onCycleSpeed={cyclePlaybackSpeed}
                              />
                            </div>
                          )}
                          {message.image_url && (
                            <button
                              type="button"
                              className={`community-msg-image-btn ${message.text ? 'has-caption' : ''}`}
                              onClick={() => openLightbox(message)}
                              aria-label={`View image from ${message.name || 'Student'} fullscreen`}
                            >
                              <img
                                src={message.image_url}
                                alt={`Image shared by ${message.name || 'Student'}`}
                                onLoad={handleImageLoad}
                                className="community-msg-image"
                              />
                              <span className="community-msg-image-badge" aria-hidden="true">
                                <Maximize2 size={14} />
                              </span>
                            </button>
                          )}
                          {message.text && (
                            <p className="community-msg-text">
                              {message.text}
                            </p>
                          )}
                        </div>

                        <div className="community-msg-actions" role="group" aria-label="Message actions">
                          <button
                            type="button"
                            className="community-action-btn"
                            onClick={() => startReply(message)}
                            title="Reply"
                            aria-label={`Reply to ${message.name || 'Student'}`}
                          >
                            <Reply size={14} />
                          </button>
                          {mine && (
                            <button
                              type="button"
                              className="community-action-btn is-danger"
                              onClick={() => openDeleteModal(message)}
                              title="Delete message"
                              aria-label="Delete message"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="community-meta-row">
                        <div className="community-time">
                          {message.created_at ? new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                        </div>
                        <div className="community-mobile-actions">
                          <button
                            type="button"
                            className="community-mobile-action-btn"
                            onClick={() => startReply(message)}
                            aria-label={`Reply to ${message.name || 'Student'}`}
                          >
                            <Reply size={12} />
                            <span>Reply</span>
                          </button>
                          {mine && (
                            <button
                              type="button"
                              className="community-mobile-action-btn is-danger"
                              onClick={() => openDeleteModal(message)}
                              aria-label="Delete message"
                            >
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} style={{ height: 4 }} />
              </div>
            </div>

            <div
              className={`community-scroll-fade-bottom ${showJumpButton ? 'is-visible' : ''}`}
              aria-hidden="true"
            />

            {replyToast && (
              <div className="community-toast" role="status" aria-live="polite">
                {replyToast}
              </div>
            )}

            {showJumpButton && (
              <button
                type="button"
                className={`community-jump-btn ${unreadCount > 0 ? 'has-unread' : ''}`}
                onClick={() => smoothScrollToBottom(580)}
                aria-label="Scroll to latest messages"
              >
                <ArrowDown size={16} />
                <span>
                  {unreadCount > 0
                    ? `${unreadCount} new ${unreadCount === 1 ? 'message' : 'messages'}`
                    : 'Latest messages'}
                </span>
              </button>
            )}
          </div>
        </section>
      </div>

      {deleteTarget && (
        <div
          className="community-modal-backdrop"
          onClick={closeDeleteModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="community-delete-title"
        >
          <div className="community-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="community-modal-icon">
              <Trash2 size={20} />
            </div>
            <h2 id="community-delete-title" className="community-modal-title">
              Delete message?
            </h2>
            <p className="community-modal-desc">
              This will permanently remove your message for everyone in the community.
            </p>
            <div className="community-modal-preview">
              {deleteTarget.audio_url && <Mic size={13} style={{ flexShrink: 0, color: '#6366f1' }} />}
              {deleteTarget.image_url && <ImageIcon size={13} style={{ flexShrink: 0 }} />}
              <span>
                {deleteTarget.text
                  ? deleteTarget.text.slice(0, 120)
                  : deleteTarget.audio_url
                  ? `Voice message${deleteTarget.audio_duration > 0 ? ` · ${formatAudioTime(deleteTarget.audio_duration)}` : ''}`
                  : deleteTarget.image_url
                  ? 'Shared image'
                  : 'Message'}
              </span>
            </div>
            {deleteError && <div className="community-modal-error">{deleteError}</div>}
            <div className="community-modal-actions">
              <button
                type="button"
                className="community-modal-btn is-cancel"
                onClick={closeDeleteModal}
                disabled={Boolean(deletingId)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="community-modal-btn is-delete"
                onClick={confirmDelete}
                disabled={Boolean(deletingId)}
              >
                {deletingId ? (
                  <>
                    <Loader2 size={15} className="community-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    <span>Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeImageMessage && (
        <div
          className="community-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`Image viewer: ${activeImageMessage.name || 'Student'}`}
          style={{
            backgroundColor: `rgba(8, 12, 24, ${Math.max(0.52, 0.94 - viewerDragY / 420)})`,
          }}
        >
          <header className="community-lightbox-top">
            <div className="community-lightbox-sender">
              <div className="community-lightbox-avatar">
                {getInitials(activeImageMessage.name)}
              </div>
              <div className="community-lightbox-meta">
                <strong className="community-lightbox-name">
                  {activeImageMessage.name || 'Student'}
                </strong>
                <span className="community-lightbox-time">
                  {formatViewerTime(activeImageMessage.created_at)}
                </span>
              </div>
            </div>

            {imageMessages.length > 1 && (
              <div className="community-lightbox-counter">
                {activeImageIndex + 1} / {imageMessages.length}
              </div>
            )}

            <div className="community-lightbox-controls">
              <button
                type="button"
                className="community-lightbox-btn is-desktop-zoom"
                onClick={() => applyViewerZoom(viewerZoom - 0.5)}
                disabled={viewerZoom <= 1}
                title="Zoom out (-)"
                aria-label="Zoom out"
              >
                <ZoomOut size={18} />
              </button>
              <button
                type="button"
                className={`community-lightbox-zoom-pill ${viewerZoom > 1 ? 'is-zoomed' : ''}`}
                onClick={resetViewerTransform}
                title="Reset zoom (0)"
                aria-label="Reset zoom"
              >
                {Math.round(viewerZoom * 100)}%
              </button>
              <button
                type="button"
                className="community-lightbox-btn is-desktop-zoom"
                onClick={() => applyViewerZoom(viewerZoom + 0.5)}
                disabled={viewerZoom >= 4}
                title="Zoom in (+)"
                aria-label="Zoom in"
              >
                <ZoomIn size={18} />
              </button>
              <button
                type="button"
                className="community-lightbox-btn"
                onClick={rotateViewerImage}
                title="Rotate (R)"
                aria-label="Rotate image"
              >
                <RotateCw size={18} />
              </button>
              <button
                type="button"
                className="community-lightbox-btn"
                onClick={downloadViewerImage}
                disabled={viewerDownloading}
                title="Download image"
                aria-label="Download image"
              >
                {viewerDownloading ? (
                  <Loader2 size={18} className="community-spin" />
                ) : (
                  <Download size={18} />
                )}
              </button>
              <button
                type="button"
                className="community-lightbox-btn is-close"
                onClick={closeLightbox}
                title="Close (Esc)"
                aria-label="Close image viewer"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div
            ref={lightboxStageRef}
            className={`community-lightbox-stage ${viewerZoom > 1.01 ? 'is-zoomed' : ''} ${viewerIsDragging ? 'is-dragging' : ''}`}
            onClick={(event) => {
              if (event.target === event.currentTarget && !viewerMovedRef.current) {
                closeLightbox();
              }
            }}
          >
            {imageMessages.length > 1 && (
              <button
                type="button"
                className="community-lightbox-nav is-prev"
                onClick={goToPrevImage}
                title="Previous image (←)"
                aria-label="Previous image"
              >
                <ChevronLeft size={26} />
              </button>
            )}

            <img
              key={String(activeImageMessage.id)}
              src={activeImageMessage.image_url}
              alt={activeImageMessage.text || `Image from ${activeImageMessage.name || 'Student'}`}
              className={`community-lightbox-img ${viewerIsDragging ? 'is-dragging' : ''}`}
              draggable={false}
              onDoubleClick={(event) => {
                event.stopPropagation();
                toggleViewerZoom();
              }}
              onPointerDown={handleViewerPointerDown}
              onPointerMove={handleViewerPointerMove}
              onPointerUp={handleViewerPointerUp}
              onPointerCancel={handleViewerPointerUp}
              style={{
                transform: `translate3d(${viewerOffset.x}px, ${viewerOffset.y + viewerDragY}px, 0) scale(${viewerZoom}) rotate(${viewerRotation}deg)`,
              }}
            />

            {imageMessages.length > 1 && (
              <button
                type="button"
                className="community-lightbox-nav is-next"
                onClick={goToNextImage}
                title="Next image (→)"
                aria-label="Next image"
              >
                <ChevronRight size={26} />
              </button>
            )}
          </div>

          <footer className="community-lightbox-bottom">
            {activeImageMessage.text ? (
              <div className="community-lightbox-caption">
                {activeImageMessage.text}
              </div>
            ) : (
              <div className="community-lightbox-hint">
                Double-tap to zoom{imageMessages.length > 1 ? ' · Swipe to switch' : ''} · Swipe down to close
              </div>
            )}
            <button
              type="button"
              className="community-lightbox-reply-btn"
              onClick={replyFromLightbox}
            >
              <Reply size={15} />
              <span>Reply</span>
            </button>
          </footer>
        </div>
      )}

      <style jsx>{`
        .community-main {
          flex: 0 0 auto;
          height: var(--community-available-height, 100dvh);
          min-height: 480px;
          padding: 0 1rem 0.75rem;
          background:
            radial-gradient(circle at 12% 18%, rgba(129, 140, 248, .22), transparent 24rem),
            radial-gradient(circle at 88% 82%, rgba(168, 85, 247, .16), transparent 22rem),
            linear-gradient(135deg, #dbeafe 0%, #ede9fe 48%, #e0f2fe 100%);
        }

        .community-shell {
          max-width: 1050px;
          height: 100%;
          min-width: 0;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 240px minmax(0, 1fr);
          border-radius: 22px;
          border: 1px solid rgba(148, 163, 184, .35);
        }

        .community-sidebar {
          padding: 1.25rem;
          border-right: 1px solid rgba(255, 255, 255, .14);
          border-radius: 21px 0 0 21px;
          color: white;
        }

        .community-chat-panel {
          min-width: 0;
          min-height: 0;
          display: grid;
          grid-template-rows: 64px auto auto minmax(0, 1fr);
          border-radius: 0 21px 21px 0;
        }

        .community-mini-player {
          position: relative;
          display: flex;
          align-items: center;
          gap: .6rem;
          padding: .46rem .9rem .58rem;
          background: linear-gradient(90deg, rgba(238, 242, 255, .96), rgba(245, 243, 255, .96));
          border-bottom: 1px solid rgba(165, 180, 252, .5);
          animation: communityReplyBarIn .2s cubic-bezier(.22, 1, .36, 1) both;
          z-index: 22;
        }

        .community-mini-play-btn {
          flex: 0 0 30px;
          width: 30px;
          height: 30px;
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

        .community-mini-play-btn:hover {
          transform: scale(1.06);
        }

        .community-mini-info {
          flex: 1;
          min-width: 0;
          border: 0;
          background: transparent;
          padding: 0;
          text-align: left;
          cursor: pointer;
          display: flex;
          flex-direction: column;
        }

        .community-mini-name {
          font-size: .78rem;
          font-weight: 800;
          color: #1e293b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          line-height: 1.2;
        }

        .community-mini-sub {
          display: inline-flex;
          align-items: center;
          gap: .26rem;
          font-size: .69rem;
          font-weight: 600;
          color: #4f46e5;
          font-variant-numeric: tabular-nums;
          line-height: 1.25;
        }

        .community-mini-speed-btn {
          flex-shrink: 0;
          height: 24px;
          padding: 0 .5rem;
          border: 1px solid rgba(99, 102, 241, .28);
          border-radius: 999px;
          background: #ffffff;
          color: #4f46e5;
          font-size: .69rem;
          font-weight: 800;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
          transition: background .15s ease, transform .12s ease;
        }

        .community-mini-speed-btn:hover {
          background: #e0e7ff;
          transform: scale(1.04);
        }

        .community-mini-close-btn {
          flex: 0 0 28px;
          width: 28px;
          height: 28px;
          border: 0;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: transparent;
          color: #64748b;
          cursor: pointer;
          transition: background .15s ease, color .15s ease;
        }

        .community-mini-close-btn:hover {
          background: rgba(239, 68, 68, .12);
          color: #dc2626;
        }

        .community-mini-progress-track {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 4px;
          background: rgba(99, 102, 241, .16);
          cursor: pointer;
          overflow: hidden;
        }

        .community-mini-progress-fill {
          height: 100%;
          width: 100%;
          transform-origin: left center;
          background: linear-gradient(90deg, #6366f1, #8b5cf6, #0ea5e9);
          transition: transform .08s linear;
        }

        .community-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: .75rem;
          padding: 0 1.25rem;
          border-bottom: 1px solid rgba(226, 232, 240, .85);
          border-radius: 0 21px 0 0;
          min-width: 0;
        }

        .community-header-info {
          display: flex;
          align-items: center;
          gap: .7rem;
          min-width: 0;
          flex: 1;
        }

        .community-header-title {
          margin: 0;
          font-size: 1.05rem;
          color: #f8fafc;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .community-header-sub {
          margin: 0;
          color: #cbd5e1;
          font-size: .76rem;
          display: flex;
          align-items: center;
          gap: .35rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .community-header-actions {
          display: flex;
          align-items: center;
          gap: .5rem;
          flex-shrink: 0;
        }

        .community-holiday-pill {
          display: inline-flex;
          align-items: center;
          gap: .25rem;
          padding: .14rem .5rem;
          border-radius: 999px;
          background: linear-gradient(90deg, #ecfdf5, #fef9c3, #fee2e2);
          border: 1px solid #fde68a;
          color: #92400e;
          font-size: .68rem;
          font-weight: 800;
          white-space: nowrap;
        }

        .community-search-btn {
          flex: 0 0 36px;
          width: 36px;
          height: 36px;
          border: 1px solid rgba(255, 255, 255, .18);
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: rgba(255, 255, 255, .08);
          color: #e2e8f0;
          cursor: pointer;
          transition: background .18s ease, color .18s ease, border-color .18s ease;
        }

        .community-search-btn:hover,
        .community-search-btn.is-active {
          background: rgba(22, 163, 74, .25);
          border-color: #22c55e;
          color: #86efac;
        }

        .community-header-avatar {
          flex: 0 0 38px;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #16a34a, #dc2626);
          color: #ffffff;
          font-weight: 800;
          font-size: .78rem;
          border: 1px solid rgba(255, 255, 255, .25);
        }

        .community-search-panel {
          margin-bottom: .6rem;
          padding: .55rem .65rem;
          border-radius: 14px;
          background: rgba(15, 23, 42, .92);
          border: 1px solid rgba(255, 255, 255, .14);
          display: grid;
          gap: .45rem;
        }

        .community-search-row {
          display: flex;
          align-items: center;
          gap: .45rem;
        }

        .community-search-input {
          flex: 1;
          min-width: 0;
          border: 0;
          background: transparent;
          color: #f8fafc;
          font-size: .88rem;
          outline: none;
        }

        .community-search-input::placeholder {
          color: #94a3b8;
        }

        .community-search-clear {
          border: 0;
          border-radius: 999px;
          padding: .18rem .55rem;
          background: rgba(220, 38, 38, .25);
          color: #fecaca;
          font-size: .72rem;
          font-weight: 700;
          cursor: pointer;
        }

        .community-filter-chips {
          display: flex;
          align-items: center;
          gap: .35rem;
          flex-wrap: wrap;
        }

        .community-filter-chip {
          border: 1px solid rgba(255, 255, 255, .16);
          border-radius: 999px;
          padding: .2rem .6rem;
          background: rgba(255, 255, 255, .06);
          color: #cbd5e1;
          font-size: .72rem;
          font-weight: 700;
          cursor: pointer;
        }

        .community-filter-chip.is-active {
          border-color: #22c55e;
          background: #16a34a;
          color: #ffffff;
        }

        .community-filter-count {
          margin-left: auto;
          font-size: .72rem;
          font-weight: 700;
          color: #86efac;
        }

        .community-emoji-toggle-btn {
          flex: 0 0 44px;
          height: 44px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: rgba(220, 38, 38, .18);
          color: #fecaca;
          cursor: pointer;
          border: 1px solid rgba(248, 113, 113, .34);
          transition: transform .18s ease, background .18s ease, color .18s ease;
        }

        .community-emoji-toggle-btn:hover,
        .community-emoji-toggle-btn.is-active {
          background: #dc2626;
          color: #ffffff;
          transform: translateY(-1px);
        }

        .community-emoji-bar {
          margin-top: .55rem;
          padding: .55rem .65rem;
          border-radius: 14px;
          background: rgba(15, 23, 42, .96);
          border: 1px solid rgba(255, 255, 255, .14);
          box-shadow: 0 10px 25px rgba(0, 0, 0, .35);
          display: grid;
          gap: .45rem;
        }

        .community-emoji-tabs {
          display: flex;
          align-items: center;
          gap: .3rem;
          overflow-x: auto;
          padding-bottom: .15rem;
          scrollbar-width: none;
        }

        .community-emoji-tabs::-webkit-scrollbar {
          display: none;
        }

        .community-emoji-tab {
          border: 1px solid rgba(255, 255, 255, .14);
          border-radius: 999px;
          padding: .22rem .58rem;
          background: rgba(255, 255, 255, .06);
          color: #cbd5e1;
          font-size: .72rem;
          font-weight: 700;
          white-space: nowrap;
          flex-shrink: 0;
          cursor: pointer;
          transition: background .15s ease, border-color .15s ease, color .15s ease;
        }

        .community-emoji-tab.is-active {
          border-color: #22c55e;
          background: #16a34a;
          color: #ffffff;
        }

        .community-emoji-row {
          display: flex;
          align-items: center;
          gap: .25rem;
          flex-wrap: wrap;
          max-height: 112px;
          overflow-y: auto;
        }

        .community-emoji-btn {
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 9px;
          background: rgba(255, 255, 255, .07);
          font-size: 1.05rem;
          cursor: pointer;
          display: grid;
          place-items: center;
          transition: transform .12s ease, background .15s ease;
        }

        .community-emoji-btn:hover {
          background: rgba(22, 163, 74, .28);
          transform: scale(1.12);
        }

        .community-starter-row {
          display: flex;
          gap: .35rem;
          flex-wrap: wrap;
        }

        .community-starter-chip {
          border: 1px solid rgba(34, 197, 94, .35);
          border-radius: 999px;
          padding: .22rem .65rem;
          background: rgba(22, 163, 74, .18);
          color: #bbf7d0;
          font-size: .72rem;
          font-weight: 700;
          cursor: pointer;
        }

        .community-starter-chip:hover {
          background: rgba(22, 163, 74, .34);
        }

        .community-welcome-2027 {
          display: flex;
          align-items: center;
          gap: .75rem;
          margin: .2rem auto .65rem;
          padding: .75rem 1rem;
          border-radius: 16px;
          background: linear-gradient(135deg, rgba(6, 78, 59, .9), rgba(153, 27, 27, .88), rgba(49, 46, 129, .92));
          color: #ffffff;
          box-shadow: 0 10px 24px rgba(15, 23, 42, .14);
          border: 1px solid rgba(254, 240, 138, .35);
          max-width: 680px;
          width: 100%;
        }

        .community-welcome-2027 > span {
          font-size: 1.5rem;
          flex-shrink: 0;
        }

        .community-welcome-2027 strong {
          display: block;
          font-size: .86rem;
          color: #fef08a;
        }

        .community-welcome-2027 small {
          display: block;
          font-size: .74rem;
          color: #e2e8f0;
          line-height: 1.4;
        }

        .community-live-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 0 3px rgba(34, 197, 94, .2);
          display: inline-block;
        }

        .community-composer {
          position: sticky;
          top: var(--community-navbar-height, 0px);
          z-index: 20;
          width: 100%;
          min-width: 0;
          max-width: 100%;
          box-sizing: border-box;
          padding: .75rem 1rem .7rem;
          border-bottom: 1px solid rgba(199, 210, 254, .75);
          -webkit-backdrop-filter: blur(14px);
          backdrop-filter: blur(14px);
          transition: box-shadow .28s ease, border-color .28s ease;
        }

        .community-composer.is-elevated {
          border-bottom-color: rgba(99, 102, 241, .35);
          box-shadow: 0 12px 28px -8px rgba(79, 70, 229, .24), 0 4px 10px -4px rgba(15, 23, 42, .08);
        }

        .community-input-row {
          display: flex;
          align-items: center;
          gap: .55rem;
          width: 100%;
          min-width: 0;
          max-width: 100%;
          box-sizing: border-box;
        }

        .community-reply-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: .65rem;
          width: 100%;
          min-width: 0;
          max-width: 100%;
          box-sizing: border-box;
          overflow: hidden;
          margin-bottom: .55rem;
          padding: .45rem .6rem .45rem .75rem;
          border-radius: 12px;
          border-left: 3.5px solid #22c55e;
          background: rgba(15, 23, 42, .92);
          border-top: 1px solid rgba(255, 255, 255, .1);
          border-right: 1px solid rgba(255, 255, 255, .1);
          border-bottom: 1px solid rgba(255, 255, 255, .1);
          box-shadow: 0 2px 10px rgba(0, 0, 0, .24);
          animation: communityReplyBarIn .22s cubic-bezier(.22, 1, .36, 1) both;
        }

        .community-reply-bar-content {
          min-width: 0;
          max-width: 100%;
          flex: 1;
          overflow: hidden;
        }

        .community-reply-bar-title {
          display: flex;
          align-items: center;
          gap: .32rem;
          font-size: .74rem;
          font-weight: 800;
          color: #86efac;
        }

        .community-reply-bar-snippet {
          display: flex;
          align-items: flex-start;
          gap: .3rem;
          margin-top: .14rem;
          font-size: .78rem;
          color: #cbd5e1;
          min-width: 0;
          max-width: 100%;
          overflow: hidden;
        }

        .community-reply-bar-snippet span {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          white-space: normal;
          word-break: break-word;
          overflow-wrap: anywhere;
          line-height: 1.35;
        }

        .community-reply-cancel-btn {
          flex: 0 0 28px;
          width: 28px;
          height: 28px;
          border: 0;
          border-radius: 8px;
          display: grid;
          place-items: center;
          background: rgba(255, 255, 255, .1);
          color: #e2e8f0;
          cursor: pointer;
          transition: background .18s ease, color .18s ease, transform .15s ease;
        }

        .community-reply-cancel-btn:hover {
          background: rgba(220, 38, 38, .3);
          color: #fecaca;
          transform: scale(1.06);
        }

        .community-upload-btn {
          flex: 0 0 44px;
          height: 44px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: rgba(22, 163, 74, .18);
          color: #86efac;
          cursor: pointer;
          border: 1px solid rgba(34, 197, 94, .34);
          transition: transform .18s ease, background .18s ease, color .18s ease, box-shadow .18s ease;
        }

        .community-upload-btn:hover {
          background: #16a34a;
          color: #ffffff;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(22, 163, 74, .28);
        }

        .community-text-input {
          flex: 1 1 0%;
          width: 0;
          min-width: 0;
          max-width: 100%;
          min-height: 44px;
          max-height: 130px;
          border: 1.5px solid rgba(255, 255, 255, .18);
          border-radius: 13px;
          padding: .62rem .95rem;
          outline: none;
          background: rgba(15, 23, 42, .92);
          color: #f8fafc;
          font-size: 16px;
          font-family: inherit;
          line-height: 1.38;
          resize: none;
          overflow-y: auto;
          box-sizing: border-box;
          transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
        }

        .community-text-input::placeholder {
          color: #94a3b8;
        }

        .community-text-input:focus {
          background: #090d16;
          border-color: #22c55e;
          box-shadow: 0 0 0 3.5px rgba(34, 197, 94, .2);
        }

        .community-send-btn {
          flex: 0 0 44px;
          height: 44px;
          border: 0;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #16a34a, #dc2626);
          color: #fff;
          cursor: not-allowed;
          opacity: .5;
          transition: transform .18s ease, opacity .18s ease, box-shadow .2s ease;
        }

        .community-send-btn.is-ready {
          cursor: pointer;
          opacity: 1;
          box-shadow: 0 6px 16px rgba(22, 163, 74, .34);
        }

        .community-send-btn.is-ready:hover {
          transform: translateY(-1px) scale(1.03);
          box-shadow: 0 8px 20px rgba(220, 38, 38, .38);
        }

        .community-send-btn.is-ready:active {
          transform: scale(.96);
        }

        .community-mic-btn {
          flex: 0 0 44px;
          height: 44px;
          border: 1px solid rgba(34, 197, 94, .38);
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, rgba(22, 163, 74, .24), rgba(6, 78, 59, .5));
          color: #86efac;
          cursor: pointer;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-tap-highlight-color: transparent;
          transition: transform .18s ease, background .18s ease, color .18s ease, box-shadow .2s ease;
        }

        .community-mic-btn:hover {
          background: linear-gradient(135deg, #16a34a, #15803d);
          color: #ffffff;
          border-color: transparent;
          transform: translateY(-1px) scale(1.03);
          box-shadow: 0 6px 16px rgba(22, 163, 74, .34);
        }

        .community-mic-btn:active {
          transform: scale(.94);
          background: linear-gradient(135deg, #ef4444, #dc2626);
          color: #ffffff;
          border-color: transparent;
        }

        .community-voice-wrap {
          margin-bottom: .45rem;
        }

        .community-bubble.has-voice {
          padding: .62rem .78rem;
        }

        .community-preview-bar {
          display: flex;
          align-items: center;
          gap: .65rem;
          margin-top: .6rem;
          padding: .45rem .65rem;
          border-radius: 12px;
          background: rgba(15, 23, 42, .9);
          border: 1px solid rgba(255, 255, 255, .14);
        }

        .community-error {
          margin-top: .5rem;
          color: #b91c1c;
          font-size: .78rem;
          font-weight: 700;
          word-break: break-word;
        }

        .community-progress-track {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 2.5px;
          background: rgba(199, 210, 254, .35);
          overflow: hidden;
          pointer-events: none;
        }

        .community-progress-bar {
          height: 100%;
          width: 100%;
          transform-origin: left center;
          background: linear-gradient(90deg, #16a34a 0%, #22c55e 50%, #dc2626 100%);
          transition: transform .12s linear;
        }

        .community-messages-wrap {
          position: relative;
          min-height: 0;
          display: flex;
          flex-direction: column;
          border-radius: 0 0 21px 0;
          overflow: hidden;
        }

        .community-messages {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overflow-x: hidden;
          padding: 1.25rem 1.25rem 1.65rem;
          overscroll-behavior: contain;
          scroll-padding: 1.25rem;
        }

        .community-messages-inner {
          min-height: 100%;
          display: flex;
          flex-direction: column;
        }

        .community-scroll-fade-top,
        .community-scroll-fade-bottom {
          position: absolute;
          left: 0;
          right: 0;
          height: 30px;
          pointer-events: none;
          z-index: 5;
          opacity: 0;
          transition: opacity .25s ease;
        }

        .community-scroll-fade-top {
          top: 0;
          background: linear-gradient(180deg, rgba(232, 241, 245, .94), rgba(232, 241, 245, 0));
        }

        .community-scroll-fade-bottom {
          bottom: 0;
          background: linear-gradient(0deg, rgba(232, 241, 245, .94), rgba(232, 241, 245, 0));
        }

        .community-scroll-fade-top.is-visible,
        .community-scroll-fade-bottom.is-visible {
          opacity: 1;
        }

        .community-message-row {
          display: flex;
          margin-bottom: 1rem;
        }

        .community-message-row.is-mine {
          justify-content: flex-end;
        }

        .community-message-row.is-other {
          justify-content: flex-start;
        }

        .community-message-row.is-entering {
          animation: communityMessageIn .42s cubic-bezier(.22, 1, .36, 1) both;
        }

        .community-message-row.is-exiting {
          animation: communityMessageOut .22s ease-in forwards;
          pointer-events: none;
        }

        .community-avatar {
          flex: 0 0 34px;
          height: 34px;
          border-radius: 50%;
          margin-right: .55rem;
          display: grid;
          place-items: center;
          background: #e0e7ff;
          color: #4338ca;
          font-size: .68rem;
          font-weight: 800;
          box-shadow: 0 2px 6px rgba(67, 56, 202, .12);
        }

        .community-bubble-col {
          min-width: 0;
          max-width: min(76%, 560px);
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .community-message-row.is-mine .community-bubble-col {
          align-items: flex-end;
        }

        .community-author {
          margin: 0 0 .25rem .25rem;
          color: #86efac;
          font-size: .72rem;
          font-weight: 700;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .community-bubble-group {
          display: flex;
          align-items: center;
          gap: .4rem;
          max-width: 100%;
          min-width: 0;
        }

        .community-message-row.is-mine .community-bubble-group {
          flex-direction: row-reverse;
        }

        .community-bubble {
          min-width: 0;
          max-width: 100%;
          padding: .7rem .9rem;
          overflow-wrap: anywhere;
          transition: box-shadow .35s ease, transform .25s ease;
        }

        .community-msg-image-btn {
          position: relative;
          display: block;
          padding: 0;
          border: 0;
          border-radius: 12px;
          background: transparent;
          cursor: zoom-in;
          max-width: 100%;
          overflow: hidden;
          line-height: 0;
          -webkit-tap-highlight-color: transparent;
        }

        .community-msg-image-btn.has-caption {
          margin-bottom: .55rem;
        }

        .community-msg-image {
          display: block;
          width: auto;
          height: auto;
          max-width: min(440px, 100%);
          max-height: 320px;
          object-fit: cover;
          border-radius: 12px;
          transition: transform .24s cubic-bezier(.22, 1, .36, 1), filter .2s ease;
        }

        .community-msg-image-btn:hover .community-msg-image,
        .community-msg-image-btn:focus-visible .community-msg-image {
          transform: scale(1.025);
          filter: brightness(.94);
        }

        .community-msg-image-btn:focus-visible {
          outline: 2px solid #818cf8;
          outline-offset: 2px;
        }

        .community-msg-image-badge {
          position: absolute;
          right: 8px;
          bottom: 8px;
          width: 30px;
          height: 30px;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: rgba(15, 23, 42, .62);
          color: #ffffff;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          opacity: 0;
          transform: scale(.86);
          transition: opacity .2s ease, transform .2s ease;
          pointer-events: none;
        }

        .community-msg-image-btn:hover .community-msg-image-badge,
        .community-msg-image-btn:focus-visible .community-msg-image-badge {
          opacity: 1;
          transform: scale(1);
        }

        .community-msg-text {
          margin: 0;
          line-height: 1.5;
          font-size: .92rem;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          word-break: break-word;
        }

        .community-bubble.is-image-only {
          padding: .35rem;
        }

        .community-bubble.is-image-only.has-reply {
          padding: .5rem;
        }

        .community-bubble.is-mine {
          border-radius: 16px 16px 4px 16px;
          background: linear-gradient(135deg, #15803d, #16a34a);
          color: #ffffff;
          border: 1px solid rgba(134, 239, 172, 0.25);
          box-shadow: 0 6px 18px rgba(22, 163, 74, .28);
        }

        .community-bubble.is-other {
          border-radius: 16px 16px 16px 4px;
          background: #ffffff;
          color: #090d16;
          border: 1px solid rgba(220, 38, 38, 0.24);
          box-shadow: 0 6px 18px rgba(0, 0, 0, .22);
        }

        .community-reply-quote {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
          min-width: 0;
          max-width: 100%;
          box-sizing: border-box;
          overflow: hidden;
          margin: 0 0 .5rem;
          padding: .42rem .6rem;
          border: 0;
          border-radius: 9px;
          text-align: left;
          cursor: pointer;
          transition: transform .15s ease, background .18s ease;
        }

        .community-reply-quote:hover {
          transform: translateY(-1px);
        }

        .community-reply-quote.is-mine {
          background: rgba(0, 0, 0, .2);
          border-left: 3px solid #fef08a;
          color: #f8fafc;
        }

        .community-reply-quote.is-mine:hover {
          background: rgba(0, 0, 0, .28);
        }

        .community-reply-quote.is-other {
          background: #f1f5f9;
          border-left: 3px solid #dc2626;
          color: #1e293b;
        }

        .community-reply-quote.is-other:hover {
          background: #fee2e2;
        }

        .community-reply-quote-author {
          font-size: .7rem;
          font-weight: 800;
          line-height: 1.25;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .community-reply-quote.is-mine .community-reply-quote-author {
          color: #fef08a;
        }

        .community-reply-quote.is-other .community-reply-quote-author {
          color: #dc2626;
        }

        .community-reply-quote-text {
          display: flex;
          align-items: flex-start;
          gap: .28rem;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          margin-top: .14rem;
          font-size: .74rem;
          line-height: 1.35;
          opacity: .92;
        }

        .community-reply-quote-text span {
          min-width: 0;
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          white-space: normal;
          word-break: break-word;
          overflow-wrap: anywhere;
        }

        .community-msg-actions {
          display: flex;
          align-items: center;
          gap: .25rem;
          flex-shrink: 0;
          opacity: 0;
          transform: translateY(2px);
          transition: opacity .18s ease, transform .18s ease;
          pointer-events: none;
        }

        .community-message-row:hover .community-msg-actions,
        .community-message-row:focus-within .community-msg-actions,
        .community-message-row.is-action-active .community-msg-actions {
          opacity: 1;
          transform: translateY(0);
          pointer-events: auto;
        }

        .community-action-btn {
          width: 28px;
          height: 28px;
          border: 1px solid rgba(226, 232, 240, .95);
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: rgba(255, 255, 255, .94);
          color: #475569;
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(15, 23, 42, .08);
          transition: background .16s ease, color .16s ease, border-color .16s ease, transform .14s ease;
        }

        .community-action-btn:hover {
          background: #eef2ff;
          border-color: #c7d2fe;
          color: #4f46e5;
          transform: scale(1.08);
        }

        .community-action-btn.is-danger:hover {
          background: #fef2f2;
          border-color: #fecaca;
          color: #dc2626;
        }

        .community-message-row.is-highlighted .community-bubble {
          animation: communityBubbleGlow 1.6s ease-out;
        }

        .community-meta-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: .4rem .5rem;
          margin: .28rem .2rem 0;
          max-width: 100%;
        }

        .community-message-row.is-mine .community-meta-row {
          flex-direction: row-reverse;
          justify-content: flex-start;
        }

        .community-time {
          color: #cbd5e1;
          font-size: .68rem;
          white-space: nowrap;
        }

        .community-mobile-actions {
          display: none;
          align-items: center;
          gap: .35rem;
        }

        .community-mobile-action-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: .28rem;
          min-height: 28px;
          padding: .22rem .58rem;
          border: 1px solid rgba(203, 213, 225, .9);
          border-radius: 999px;
          background: rgba(255, 255, 255, .92);
          color: #475569;
          font-size: .71rem;
          font-weight: 700;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform .12s ease, background .15s ease;
        }

        .community-mobile-action-btn:active {
          transform: scale(.95);
          background: #eef2ff;
        }

        .community-mobile-action-btn.is-danger {
          color: #dc2626;
          border-color: rgba(254, 202, 202, .95);
          background: rgba(254, 242, 242, .92);
        }

        .community-mobile-action-btn.is-danger:active {
          background: #fee2e2;
        }

        .community-toast {
          position: absolute;
          left: 50%;
          top: 12px;
          transform: translateX(-50%);
          z-index: 16;
          max-width: calc(100% - 24px);
          padding: .45rem .9rem;
          border-radius: 999px;
          background: rgba(15, 23, 42, .88);
          color: #ffffff;
          font-size: .76rem;
          font-weight: 600;
          text-align: center;
          box-shadow: 0 8px 22px rgba(15, 23, 42, .22);
          pointer-events: none;
          animation: communityToastIn .22s ease both;
        }

        .community-modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: grid;
          place-items: center;
          padding: 1rem;
          background: rgba(15, 23, 42, .42);
          backdrop-filter: blur(6px);
          -webkit-backdrop-filter: blur(6px);
          animation: communityBackdropIn .18s ease both;
        }

        .community-modal-card {
          width: min(100%, 380px);
          padding: 1.35rem;
          border-radius: 20px;
          background: rgba(255, 255, 255, .96);
          border: 1px solid rgba(226, 232, 240, .9);
          box-shadow: 0 24px 60px rgba(15, 23, 42, .24);
          animation: communityModalPop .22s cubic-bezier(.22, 1, .36, 1) both;
        }

        .community-modal-icon {
          width: 44px;
          height: 44px;
          border-radius: 14px;
          display: grid;
          place-items: center;
          background: #fee2e2;
          color: #dc2626;
          margin-bottom: .85rem;
        }

        .community-modal-title {
          margin: 0;
          font-size: 1.08rem;
          color: #0f172a;
        }

        .community-modal-desc {
          margin: .35rem 0 .85rem;
          font-size: .84rem;
          line-height: 1.48;
          color: #64748b;
        }

        .community-modal-preview {
          display: flex;
          align-items: center;
          gap: .4rem;
          padding: .6rem .75rem;
          border-radius: 12px;
          border-left: 3px solid #94a3b8;
          background: #f1f5f9;
          color: #334155;
          font-size: .82rem;
          line-height: 1.4;
          margin-bottom: .9rem;
          word-break: break-word;
        }

        .community-modal-error {
          margin-bottom: .8rem;
          padding: .5rem .7rem;
          border-radius: 10px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #b91c1c;
          font-size: .78rem;
          font-weight: 700;
          word-break: break-word;
        }

        .community-modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: .55rem;
        }

        .community-modal-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: .38rem;
          height: 38px;
          padding: 0 1rem;
          border-radius: 11px;
          font-size: .84rem;
          font-weight: 700;
          cursor: pointer;
          transition: transform .14s ease, background .16s ease, box-shadow .16s ease;
        }

        .community-modal-btn:disabled {
          opacity: .65;
          cursor: not-allowed;
        }

        .community-modal-btn.is-cancel {
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #334155;
        }

        .community-modal-btn.is-cancel:hover:not(:disabled) {
          background: #f8fafc;
        }

        .community-modal-btn.is-delete {
          border: 0;
          background: linear-gradient(135deg, #ef4444, #dc2626);
          color: #ffffff;
          box-shadow: 0 6px 16px rgba(220, 38, 38, .28);
        }

        .community-modal-btn.is-delete:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(220, 38, 38, .36);
        }

        .community-jump-btn {
          position: absolute;
          left: 50%;
          bottom: 16px;
          transform: translateX(-50%);
          z-index: 12;
          display: inline-flex;
          align-items: center;
          gap: .4rem;
          padding: .55rem 1rem;
          border: 1px solid rgba(255, 255, 255, .45);
          border-radius: 999px;
          background: rgba(15, 23, 42, .84);
          backdrop-filter: blur(12px);
          color: #ffffff;
          font-size: .8rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 10px 26px rgba(15, 23, 42, .25);
          animation: communityJumpIn .28s cubic-bezier(.22, 1, .36, 1) both;
          transition: transform .18s ease, box-shadow .18s ease;
        }

        .community-jump-btn:hover {
          transform: translateX(-50%) translateY(-2px);
          box-shadow: 0 14px 30px rgba(79, 70, 229, .34);
        }

        .community-jump-btn.has-unread {
          background: linear-gradient(135deg, #4f46e5, #7c3aed);
          box-shadow: 0 10px 28px rgba(79, 70, 229, .42);
          animation: communityJumpIn .28s cubic-bezier(.22, 1, .36, 1) both, communityUnreadPulse 2.1s ease-in-out infinite .3s;
        }

        .community-spin {
          animation: communitySpin .85s linear infinite;
        }

        @keyframes communityMessageIn {
          from {
            opacity: 0;
            transform: translateY(14px) scale(.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes communityMessageOut {
          from {
            opacity: 1;
            transform: scale(1);
          }
          to {
            opacity: 0;
            transform: scale(.92) translateY(-6px);
          }
        }

        @keyframes communityReplyBarIn {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes communityToastIn {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }

        @keyframes communityBackdropIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes communityModalPop {
          from {
            opacity: 0;
            transform: translateY(10px) scale(.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes communityBubbleGlow {
          0% {
            transform: scale(1.015);
            outline: 3px solid rgba(99, 102, 241, .45);
            outline-offset: 2px;
          }
          55% {
            transform: scale(1);
            outline: 6px solid rgba(99, 102, 241, 0);
            outline-offset: 6px;
          }
          100% {
            transform: scale(1);
            outline: 0 solid rgba(99, 102, 241, 0);
            outline-offset: 6px;
          }
        }

        @keyframes communityJumpIn {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(10px) scale(.92);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0) scale(1);
          }
        }

        @keyframes communityUnreadPulse {
          0%, 100% {
            transform: translateX(-50%) translateY(0);
          }
          50% {
            transform: translateX(-50%) translateY(-3px);
          }
        }

        @keyframes communitySpin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .community-message-row.is-entering,
          .community-message-row.is-exiting,
          .community-message-row.is-highlighted .community-bubble,
          .community-reply-bar,
          .community-toast,
          .community-modal-backdrop,
          .community-modal-card,
          .community-jump-btn,
          .community-jump-btn.has-unread {
            animation: none;
          }
        }

        @media (hover: none) {
          .community-msg-actions {
            display: none;
          }

          .community-mobile-actions {
            display: flex;
          }
        }

        @media (max-width: 960px) {
          .community-main {
            padding: 0;
          }

          .community-shell {
            grid-template-columns: 200px minmax(0, 1fr);
            border-radius: 0;
            border-left: 0;
            border-right: 0;
          }

          .community-sidebar {
            padding: 1rem;
            border-radius: 0;
          }

          .community-chat-panel {
            border-radius: 0;
          }

          .community-header {
            border-radius: 0;
          }

          .community-bubble-col {
            max-width: min(84%, 520px);
          }
        }

        @media (max-width: 760px), (max-height: 520px) {
          .community-main {
            position: fixed;
            top: var(--community-top-offset, 0px);
            left: 0;
            right: 0;
            flex: none !important;
            height: var(--community-available-height, 100dvh) !important;
            max-height: var(--community-available-height, 100dvh) !important;
            min-height: 0 !important;
            padding: 0 !important;
            overflow: hidden;
            z-index: 1;
          }

          .community-shell {
            height: 100%;
            max-height: 100%;
            min-height: 0;
            overflow: hidden;
            border: 0 !important;
            border-radius: 0 !important;
            grid-template-columns: 1fr !important;
          }

          .community-sidebar {
            display: none;
          }

          .community-chat-panel {
            height: 100%;
            max-height: 100%;
            min-height: 0;
            overflow: hidden;
            grid-template-rows: 52px auto auto minmax(0, 1fr);
            border-radius: 0 !important;
          }

          .community-mini-player {
            padding: .4rem max(.7rem, env(safe-area-inset-right)) .52rem max(.7rem, env(safe-area-inset-left));
          }

          .community-header {
            padding: 0 max(.85rem, env(safe-area-inset-right)) 0 max(.85rem, env(safe-area-inset-left));
            border-radius: 0 !important;
          }

          .community-header-title {
            font-size: .98rem;
          }

          .community-header-sub {
            font-size: .72rem;
          }

          .community-header-avatar {
            flex: 0 0 34px;
            width: 34px;
            height: 34px;
            font-size: .72rem;
          }

          .community-messages-wrap {
            min-height: 0;
            overflow: hidden;
            border-radius: 0 !important;
          }

          .community-composer {
            position: sticky;
            top: 0;
            z-index: 25;
            padding: .55rem max(.7rem, env(safe-area-inset-right)) .5rem max(.7rem, env(safe-area-inset-left));
          }

          .community-messages {
            padding: .85rem max(.75rem, env(safe-area-inset-right)) max(1.35rem, env(safe-area-inset-bottom)) max(.75rem, env(safe-area-inset-left));
            background-size: 22px 22px, 22px 22px, 100% 100%;
            -webkit-overflow-scrolling: touch;
            touch-action: pan-y;
          }

          .community-bubble-col {
            max-width: 86%;
          }

          .community-msg-image {
            max-height: 240px;
          }

          .community-msg-actions {
            display: none;
          }

          .community-mobile-actions {
            display: flex;
          }

          .community-jump-btn {
            bottom: max(12px, env(safe-area-inset-bottom));
            padding: .46rem .85rem;
            font-size: .76rem;
            white-space: nowrap;
            max-width: calc(100% - 24px);
          }
        }

        @media (max-width: 480px) {
          .community-chat-panel {
            grid-template-rows: 48px auto auto minmax(0, 1fr);
          }

          .community-header {
            padding: 0 max(.7rem, env(safe-area-inset-right)) 0 max(.7rem, env(safe-area-inset-left));
          }

          .community-header-title {
            font-size: .94rem;
          }

          .community-header-avatar {
            flex: 0 0 32px;
            width: 32px;
            height: 32px;
            font-size: .7rem;
          }

          .community-composer {
            padding: .48rem max(.5rem, env(safe-area-inset-right)) .46rem max(.5rem, env(safe-area-inset-left));
          }

          .community-input-row {
            gap: .36rem;
          }

          .community-upload-btn,
          .community-emoji-toggle-btn,
          .community-send-btn,
          .community-mic-btn {
            flex: 0 0 38px;
            width: 38px;
            height: 38px;
            border-radius: 11px;
          }

          .community-text-input {
            min-height: 38px;
            border-radius: 11px;
            padding: .48rem .7rem;
            font-size: 16px;
          }

          .community-reply-bar {
            padding: .38rem .48rem .38rem .65rem;
            margin-bottom: .45rem;
            gap: .45rem;
          }

          .community-reply-bar-title {
            font-size: .71rem;
          }

          .community-reply-bar-snippet {
            font-size: .74rem;
          }

          .community-preview-bar {
            margin-top: .45rem;
            padding: .4rem .55rem;
            gap: .5rem;
          }

          .community-messages {
            padding: .7rem max(.55rem, env(safe-area-inset-right)) max(1.25rem, env(safe-area-inset-bottom)) max(.55rem, env(safe-area-inset-left));
          }

          .community-message-row {
            margin-bottom: .82rem;
          }

          .community-avatar {
            flex: 0 0 28px;
            height: 28px;
            margin-right: .4rem;
            font-size: .62rem;
          }

          .community-bubble-col {
            max-width: 88%;
          }

          .community-bubble {
            padding: .56rem .74rem;
          }

          .community-bubble.is-mine {
            border-radius: 14px 14px 4px 14px;
          }

          .community-bubble.is-other {
            border-radius: 14px 14px 14px 4px;
          }

          .community-msg-text {
            font-size: .88rem;
            line-height: 1.45;
          }

          .community-msg-image {
            max-height: 210px;
            border-radius: 10px;
          }

          .community-reply-quote {
            margin-bottom: .4rem;
            padding: .32rem .5rem;
          }

          .community-modal-backdrop {
            align-items: end;
            padding: .65rem .65rem max(.65rem, env(safe-area-inset-bottom));
          }

          .community-modal-card {
            width: 100%;
            max-width: 440px;
            border-radius: 20px;
            padding: 1.15rem;
          }

          .community-modal-actions {
            flex-direction: row;
            gap: .55rem;
          }

          .community-modal-btn {
            flex: 1;
            height: 44px;
          }
        }

        @media (max-width: 360px) {
          .community-holiday-pill {
            display: none;
          }

          .community-avatar {
            display: none;
          }

          .community-bubble-col {
            max-width: 93%;
          }

          .community-author {
            margin-left: .15rem;
            font-size: .69rem;
          }

          .community-upload-btn,
          .community-emoji-toggle-btn,
          .community-send-btn,
          .community-mic-btn {
            flex: 0 0 34px;
            width: 34px;
            height: 36px;
          }

          .community-input-row {
            gap: .28rem;
          }

          .community-text-input {
            min-height: 36px;
            padding: .45rem .58rem;
          }

          .community-mobile-action-btn {
            padding: .2rem .48rem;
            font-size: .68rem;
          }
        }

        /* Telegram-style Fullscreen Image Viewer */
        .community-lightbox {
          position: fixed;
          inset: 0;
          z-index: 2000;
          display: grid;
          grid-template-rows: auto minmax(0, 1fr) auto;
          background: rgba(8, 12, 24, .94);
          backdrop-filter: blur(18px);
          -webkit-backdrop-filter: blur(18px);
          color: #f8fafc;
          animation: communityLightboxFade .2s ease both;
          user-select: none;
        }

        .community-lightbox-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: .75rem;
          padding: max(.75rem, env(safe-area-inset-top)) max(1rem, env(safe-area-inset-right)) .75rem max(1rem, env(safe-area-inset-left));
          background: linear-gradient(180deg, rgba(8, 12, 24, .82), rgba(8, 12, 24, 0));
          z-index: 5;
          min-width: 0;
        }

        .community-lightbox-sender {
          display: flex;
          align-items: center;
          gap: .65rem;
          min-width: 0;
          flex: 1;
        }

        .community-lightbox-avatar {
          flex: 0 0 38px;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          color: #ffffff;
          font-size: .78rem;
          font-weight: 800;
          box-shadow: 0 4px 12px rgba(99, 102, 241, .35);
        }

        .community-lightbox-meta {
          min-width: 0;
          display: flex;
          flex-direction: column;
        }

        .community-lightbox-name {
          font-size: .92rem;
          font-weight: 700;
          color: #ffffff;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .community-lightbox-time {
          font-size: .73rem;
          color: rgba(226, 232, 240, .72);
          white-space: nowrap;
        }

        .community-lightbox-counter {
          padding: .28rem .68rem;
          border-radius: 999px;
          background: rgba(255, 255, 255, .1);
          color: #e2e8f0;
          font-size: .76rem;
          font-weight: 700;
          letter-spacing: .02em;
          white-space: nowrap;
        }

        .community-lightbox-controls {
          display: flex;
          align-items: center;
          gap: .3rem;
          flex-shrink: 0;
        }

        .community-lightbox-btn {
          width: 38px;
          height: 38px;
          border: 0;
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: rgba(255, 255, 255, .08);
          color: #f1f5f9;
          cursor: pointer;
          transition: background .16s ease, transform .14s ease, opacity .16s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .community-lightbox-btn:hover:not(:disabled) {
          background: rgba(255, 255, 255, .2);
          transform: scale(1.06);
        }

        .community-lightbox-btn:disabled {
          opacity: .35;
          cursor: not-allowed;
        }

        .community-lightbox-btn.is-close {
          background: rgba(255, 255, 255, .14);
          margin-left: .2rem;
        }

        .community-lightbox-btn.is-close:hover {
          background: rgba(239, 68, 68, .75);
        }

        .community-lightbox-zoom-pill {
          min-width: 52px;
          height: 32px;
          padding: 0 .5rem;
          border: 1px solid rgba(255, 255, 255, .16);
          border-radius: 999px;
          background: rgba(255, 255, 255, .07);
          color: #e2e8f0;
          font-size: .74rem;
          font-weight: 700;
          cursor: pointer;
          transition: background .16s ease, border-color .16s ease;
        }

        .community-lightbox-zoom-pill.is-zoomed,
        .community-lightbox-zoom-pill:hover {
          background: rgba(99, 102, 241, .45);
          border-color: rgba(165, 180, 252, .65);
          color: #ffffff;
        }

        .community-lightbox-stage {
          position: relative;
          min-height: 0;
          display: grid;
          place-items: center;
          overflow: hidden;
          padding: .5rem 4rem;
          cursor: zoom-out;
        }

        .community-lightbox-stage.is-zoomed {
          cursor: grab;
        }

        .community-lightbox-stage.is-dragging {
          cursor: grabbing;
        }

        .community-lightbox-img {
          max-width: 100%;
          max-height: 100%;
          width: auto;
          height: auto;
          object-fit: contain;
          border-radius: 10px;
          box-shadow: 0 24px 70px rgba(0, 0, 0, .55);
          transform-origin: center center;
          transition: transform .22s cubic-bezier(.22, 1, .36, 1);
          animation: communityLightboxImgIn .26s cubic-bezier(.22, 1, .36, 1) both;
          touch-action: none;
          will-change: transform;
        }

        .community-lightbox-img.is-dragging {
          transition: none;
        }

        .community-lightbox-nav {
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          z-index: 4;
          width: 48px;
          height: 48px;
          border: 1px solid rgba(255, 255, 255, .14);
          border-radius: 999px;
          display: grid;
          place-items: center;
          background: rgba(15, 23, 42, .56);
          color: #ffffff;
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          cursor: pointer;
          transition: background .18s ease, transform .18s ease;
          -webkit-tap-highlight-color: transparent;
        }

        .community-lightbox-nav:hover {
          background: rgba(99, 102, 241, .75);
          transform: translateY(-50%) scale(1.08);
        }

        .community-lightbox-nav.is-prev {
          left: 16px;
        }

        .community-lightbox-nav.is-next {
          right: 16px;
        }

        .community-lightbox-bottom {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: .85rem;
          padding: .75rem max(1.1rem, env(safe-area-inset-right)) max(.9rem, env(safe-area-inset-bottom)) max(1.1rem, env(safe-area-inset-left));
          background: linear-gradient(0deg, rgba(8, 12, 24, .88), rgba(8, 12, 24, 0));
          z-index: 5;
        }

        .community-lightbox-caption {
          max-width: min(760px, 100%);
          max-height: 110px;
          overflow-y: auto;
          padding: .6rem .9rem;
          border-radius: 14px;
          background: rgba(15, 23, 42, .62);
          border: 1px solid rgba(255, 255, 255, .1);
          color: #f1f5f9;
          font-size: .9rem;
          line-height: 1.48;
          white-space: pre-wrap;
          word-break: break-word;
          user-select: text;
        }

        .community-lightbox-hint {
          font-size: .75rem;
          color: rgba(203, 213, 225, .68);
        }

        .community-lightbox-reply-btn {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          gap: .4rem;
          height: 38px;
          padding: 0 1rem;
          border: 1px solid rgba(255, 255, 255, .2);
          border-radius: 999px;
          background: rgba(99, 102, 241, .86);
          color: #ffffff;
          font-size: .82rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 6px 18px rgba(79, 70, 229, .38);
          transition: background .16s ease, transform .14s ease;
        }

        .community-lightbox-reply-btn:hover {
          background: #4f46e5;
          transform: translateY(-1px);
        }

        @keyframes communityLightboxFade {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes communityLightboxImgIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .community-lightbox,
          .community-lightbox-img {
            animation: none;
            transition: none;
          }
        }

        @media (hover: none) {
          .community-msg-image-badge {
            opacity: .9;
            transform: scale(1);
            width: 26px;
            height: 26px;
            right: 6px;
            bottom: 6px;
          }
        }

        @media (max-width: 760px) {
          .community-lightbox-stage {
            padding: .4rem .5rem;
          }

          .community-lightbox-nav {
            width: 40px;
            height: 40px;
            background: rgba(15, 23, 42, .48);
          }

          .community-lightbox-nav.is-prev {
            left: 8px;
          }

          .community-lightbox-nav.is-next {
            right: 8px;
          }

          .community-lightbox-img {
            border-radius: 6px;
          }

          .community-lightbox-bottom {
            flex-direction: column;
            align-items: stretch;
            gap: .55rem;
          }

          .community-lightbox-caption {
            font-size: .84rem;
            max-height: 92px;
          }

          .community-lightbox-hint {
            text-align: center;
          }

          .community-lightbox-reply-btn {
            align-self: flex-end;
            height: 36px;
          }
        }

        @media (max-width: 520px) {
          .community-lightbox-top {
            gap: .4rem;
            padding: max(.6rem, env(safe-area-inset-top)) max(.6rem, env(safe-area-inset-right)) .55rem max(.6rem, env(safe-area-inset-left));
          }

          .community-lightbox-avatar {
            flex: 0 0 32px;
            width: 32px;
            height: 32px;
            font-size: .7rem;
          }

          .community-lightbox-name {
            font-size: .84rem;
          }

          .community-lightbox-time {
            font-size: .68rem;
          }

          .community-lightbox-counter {
            display: none;
          }

          .community-lightbox-btn.is-desktop-zoom {
            display: none;
          }

          .community-lightbox-zoom-pill {
            display: none;
          }

          .community-lightbox-btn {
            width: 36px;
            height: 36px;
          }

          .community-lightbox-nav {
            width: 34px;
            height: 34px;
          }
        }
      `}</style>
    </main>
  );
}
