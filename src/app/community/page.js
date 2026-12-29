'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Image as ImageIcon,
  ImagePlus,
  Loader2,
  Reply,
  Send,
  Trash2,
  Users,
  Wifi,
  X,
} from 'lucide-react';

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

  const mainRef = useRef(null);
  const messagesRef = useRef(null);
  const contentRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const messageNodesRef = useRef(new Map());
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
        const navbarHeight = navbarRect?.height || 72;
        const viewportHeight = viewport?.height || window.innerHeight;
        const viewportTop = viewport?.offsetTop || 0;
        const navbarBottom = navbarRect ? Math.max(0, navbarRect.bottom) : navbarHeight;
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
            `${Math.max(0, viewportHeight - navbarHeight)}px`,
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
    } catch {}

    const load = async () => {
      try {
        const response = await fetch('/api/community', { cache: 'no-store' });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load chat');
        setMessages((current) => {
          if (
            current.length === data.length &&
            current.every((item, idx) => item.id === data[idx]?.id && item.text === data[idx]?.text)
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

  useEffect(() => {
    if (!deleteTarget && !replyingTo) return;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (deleteTarget) {
        closeDeleteModal();
      } else if (replyingTo) {
        cancelReply();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, replyingTo, closeDeleteModal, cancelReply]);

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

  return (
    <main ref={mainRef} className="community-main">
      <div className="community-shell">
        <aside className="community-sidebar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', marginBottom: '1.5rem' }}>
            <div style={{ width: 42, height: 42, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.14)' }}><Users size={22} /></div>
            <div><strong style={{ display: 'block' }}>Kolfe Community</strong><small style={{ color: '#c7d2fe' }}>Student chat</small></div>
          </div>
          <div style={{ borderRadius: 14, padding: '1rem', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem', fontSize: '.88rem' }}><Wifi size={16} color="#86efac" /> Community online</div>
            <p style={{ margin: '1rem 0 0', fontSize: '.78rem', lineHeight: 1.6, color: '#e0e7ff' }}>Share study help, questions, and useful images. Please stay respectful.</p>
          </div>
          <div style={{ marginTop: '1rem', borderRadius: 14, padding: '.85rem 1rem', background: 'rgba(15,23,42,.18)', border: '1px solid rgba(255,255,255,.08)', fontSize: '.78rem', color: '#e0e7ff' }}>
            <strong style={{ display: 'block', marginBottom: '.2rem', color: '#ffffff' }}>{messages.length} {messages.length === 1 ? 'message' : 'messages'}</strong>
            <span style={{ color: '#c7d2fe' }}>Hover or tap any message to reply, or delete your own.</span>
          </div>
        </aside>

        <section className="community-chat-panel">
          <header className="community-header">
            <div className="community-header-info">
              <div style={{ minWidth: 0 }}>
                <h1 className="community-header-title">Study Community</h1>
                <p className="community-header-sub">
                  <span className="community-live-dot" />
                  <span>Everyone · {messages.length} {messages.length === 1 ? 'message' : 'messages'}</span>
                </p>
              </div>
            </div>
            <div className="community-header-avatar">{getInitials(identity.name)}</div>
          </header>

          <form
            className={`community-composer ${isScrolledFromTop ? 'is-elevated' : ''}`}
            onSubmit={sendMessage}
          >
            {replyingTo && (
              <div className="community-reply-bar" role="status" aria-live="polite">
                <div className="community-reply-bar-content">
                  <div className="community-reply-bar-title">
                    <Reply size={13} />
                    <span>Replying to {replyingTo.name}</span>
                  </div>
                  <div className="community-reply-bar-snippet">
                    {replyingTo.has_image && <ImageIcon size={12} style={{ flexShrink: 0 }} />}
                    <span>
                      {replyingTo.text || (replyingTo.has_image ? 'Photo' : 'Message')}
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
              <label title="Add image" className="community-upload-btn">
                <ImagePlus size={20} />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                  onChange={handleImage}
                  style={{ display: 'none' }}
                />
              </label>
              <input
                ref={inputRef}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onFocus={() => {
                  updateLayoutMetricsRef.current();
                  setTimeout(() => updateLayoutMetricsRef.current(), 180);
                  setTimeout(() => updateLayoutMetricsRef.current(), 400);
                }}
                onBlur={() => {
                  updateLayoutMetricsRef.current();
                  setTimeout(() => updateLayoutMetricsRef.current(), 180);
                }}
                enterKeyHint="send"
                autoComplete="off"
                placeholder={
                  replyingTo
                    ? `Reply to ${replyingTo.name}...`
                    : 'Write a message to the community...'
                }
                className="community-text-input"
              />
              <button
                type="submit"
                disabled={!canSend}
                title="Send message"
                className={`community-send-btn ${canSend ? 'is-ready' : ''}`}
              >
                {sending ? <Loader2 size={18} className="community-spin" /> : <Send size={18} />}
              </button>
            </div>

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
                <span style={{ color: '#475569', fontSize: '.78rem', fontWeight: 600 }}>Image ready to send</span>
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
              {messages.length === 0 && (
                <div style={{ flex: 1, minHeight: '280px', display: 'grid', placeItems: 'center', color: '#64748b', textAlign: 'center', padding: '2rem' }}>
                  <div>
                    <Users size={40} style={{ marginBottom: '.55rem', color: '#818cf8' }} />
                    <p style={{ margin: 0, fontWeight: 600, color: '#334155' }}>Start the conversation</p>
                    <p style={{ margin: '.25rem 0 0', fontSize: '.82rem', color: '#64748b' }}>Type a message in the sticky box above.</p>
                  </div>
                </div>
              )}

              {messages.map((message, index) => {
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
                          className={`community-bubble ${mine ? 'is-mine' : 'is-other'} ${message.image_url && !message.text ? 'is-image-only' : ''} ${message.reply_to ? 'has-reply' : ''}`}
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
                                {message.reply_to.has_image && (
                                  <ImageIcon size={11} style={{ flexShrink: 0 }} />
                                )}
                                <span>
                                  {message.reply_to.text ||
                                    (message.reply_to.has_image ? 'Photo' : 'Message')}
                                </span>
                              </span>
                            </button>
                          )}
                          {message.image_url && (
                            <img
                              src={message.image_url}
                              alt="Shared community image"
                              onLoad={handleImageLoad}
                              className={`community-msg-image ${message.text ? 'has-caption' : ''}`}
                            />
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
              {deleteTarget.image_url && <ImageIcon size={13} style={{ flexShrink: 0 }} />}
              <span>
                {deleteTarget.text
                  ? deleteTarget.text.slice(0, 120)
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

      <style jsx>{`
        .community-main {
          flex: 0 0 auto;
          height: calc(100dvh - 78px);
          min-height: 540px;
          padding: 1.25rem;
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
          grid-template-rows: 64px auto minmax(0, 1fr);
          border-radius: 0 21px 21px 0;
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
          color: #1e293b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .community-header-sub {
          margin: 0;
          color: #64748b;
          font-size: .76rem;
          display: flex;
          align-items: center;
          gap: .35rem;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .community-header-avatar {
          flex: 0 0 38px;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          display: grid;
          place-items: center;
          background: #eef2ff;
          color: #4f46e5;
          font-weight: 800;
          font-size: .78rem;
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
          top: var(--community-navbar-height, 72px);
          z-index: 20;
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
        }

        .community-reply-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: .65rem;
          margin-bottom: .55rem;
          padding: .45rem .6rem .45rem .75rem;
          border-radius: 12px;
          border-left: 3.5px solid #6366f1;
          background: linear-gradient(90deg, rgba(238, 242, 255, .96), rgba(248, 250, 252, .94));
          box-shadow: 0 2px 10px rgba(79, 70, 229, .08);
          animation: communityReplyBarIn .22s cubic-bezier(.22, 1, .36, 1) both;
        }

        .community-reply-bar-content {
          min-width: 0;
          flex: 1;
        }

        .community-reply-bar-title {
          display: flex;
          align-items: center;
          gap: .32rem;
          font-size: .74rem;
          font-weight: 800;
          color: #4f46e5;
        }

        .community-reply-bar-snippet {
          display: flex;
          align-items: center;
          gap: .3rem;
          margin-top: .12rem;
          font-size: .78rem;
          color: #475569;
          overflow: hidden;
        }

        .community-reply-bar-snippet span {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .community-reply-cancel-btn {
          flex: 0 0 28px;
          width: 28px;
          height: 28px;
          border: 0;
          border-radius: 8px;
          display: grid;
          place-items: center;
          background: rgba(148, 163, 184, .16);
          color: #475569;
          cursor: pointer;
          transition: background .18s ease, color .18s ease, transform .15s ease;
        }

        .community-reply-cancel-btn:hover {
          background: rgba(239, 68, 68, .12);
          color: #dc2626;
          transform: scale(1.06);
        }

        .community-upload-btn {
          flex: 0 0 44px;
          height: 44px;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: #eef2ff;
          color: #4f46e5;
          cursor: pointer;
          border: 1px solid rgba(99, 102, 241, .16);
          transition: transform .18s ease, background .18s ease, box-shadow .18s ease;
        }

        .community-upload-btn:hover {
          background: #e0e7ff;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(79, 70, 229, .14);
        }

        .community-text-input {
          flex: 1;
          min-width: 0;
          height: 44px;
          border: 1.5px solid #dbe3ef;
          border-radius: 13px;
          padding: 0 1rem;
          outline: none;
          background: #f8fafc;
          color: #0f172a;
          font-size: 16px;
          transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
        }

        .community-text-input:focus {
          background: #ffffff;
          border-color: #6366f1;
          box-shadow: 0 0 0 3.5px rgba(99, 102, 241, .16);
        }

        .community-send-btn {
          flex: 0 0 44px;
          height: 44px;
          border: 0;
          border-radius: 13px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg, #6366f1, #7c3aed);
          color: #fff;
          cursor: not-allowed;
          opacity: .5;
          transition: transform .18s ease, opacity .18s ease, box-shadow .2s ease;
        }

        .community-send-btn.is-ready {
          cursor: pointer;
          opacity: 1;
          box-shadow: 0 6px 16px rgba(99, 102, 241, .34);
        }

        .community-send-btn.is-ready:hover {
          transform: translateY(-1px) scale(1.03);
          box-shadow: 0 8px 20px rgba(99, 102, 241, .45);
        }

        .community-send-btn.is-ready:active {
          transform: scale(.96);
        }

        .community-preview-bar {
          display: flex;
          align-items: center;
          gap: .65rem;
          margin-top: .6rem;
          padding: .45rem .65rem;
          border-radius: 12px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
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
          background: linear-gradient(90deg, #6366f1 0%, #8b5cf6 50%, #0ea5e9 100%);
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
          color: #64748b;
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

        .community-msg-image {
          display: block;
          width: auto;
          height: auto;
          max-width: min(440px, 100%);
          max-height: 320px;
          object-fit: cover;
          border-radius: 12px;
        }

        .community-msg-image.has-caption {
          margin-bottom: .55rem;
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
          background: linear-gradient(135deg, #6366f1, #7c3aed);
          color: #fff;
          box-shadow: 0 4px 14px rgba(99, 102, 241, .24);
        }

        .community-bubble.is-other {
          border-radius: 16px 16px 16px 4px;
          background: #ffffff;
          color: #1e293b;
          border: 1px solid #e2e8f0;
          box-shadow: 0 4px 14px rgba(15, 23, 42, .07);
        }

        .community-reply-quote {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          width: 100%;
          max-width: 100%;
          overflow: hidden;
          margin: 0 0 .5rem;
          padding: .38rem .58rem;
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
          background: rgba(255, 255, 255, .17);
          border-left: 3px solid rgba(255, 255, 255, .86);
          color: #f8fafc;
        }

        .community-reply-quote.is-mine:hover {
          background: rgba(255, 255, 255, .24);
        }

        .community-reply-quote.is-other {
          background: #f1f5f9;
          border-left: 3px solid #6366f1;
          color: #334155;
        }

        .community-reply-quote.is-other:hover {
          background: #e0e7ff;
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
          color: #e0e7ff;
        }

        .community-reply-quote.is-other .community-reply-quote-author {
          color: #4f46e5;
        }

        .community-reply-quote-text {
          display: inline-flex;
          align-items: center;
          gap: .28rem;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          margin-top: .12rem;
          font-size: .74rem;
          line-height: 1.3;
          opacity: .9;
        }

        .community-reply-quote-text span {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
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
          color: #94a3b8;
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
            padding: .85rem;
          }

          .community-shell {
            grid-template-columns: 205px minmax(0, 1fr);
          }

          .community-sidebar {
            padding: 1rem;
          }

          .community-bubble-col {
            max-width: min(82%, 520px);
          }
        }

        @media (max-width: 760px), (max-height: 520px) {
          .community-main {
            position: fixed;
            top: var(--community-top-offset, 72px);
            left: 0;
            right: 0;
            flex: none !important;
            height: var(--community-available-height, calc(100dvh - 72px)) !important;
            max-height: var(--community-available-height, calc(100dvh - 72px)) !important;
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
            grid-template-rows: 52px auto minmax(0, 1fr);
            border-radius: 0 !important;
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
            grid-template-rows: 48px auto minmax(0, 1fr);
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
            padding: .5rem max(.6rem, env(safe-area-inset-right)) .48rem max(.6rem, env(safe-area-inset-left));
          }

          .community-input-row {
            gap: .42rem;
          }

          .community-upload-btn,
          .community-send-btn {
            flex: 0 0 40px;
            height: 40px;
            border-radius: 11px;
          }

          .community-text-input {
            height: 40px;
            border-radius: 11px;
            padding: 0 .78rem;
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
          .community-send-btn {
            flex: 0 0 38px;
            height: 38px;
          }

          .community-text-input {
            height: 38px;
            padding: 0 .68rem;
          }

          .community-mobile-action-btn {
            padding: .2rem .48rem;
            font-size: .68rem;
          }
        }
      `}</style>
    </main>
  );
}
