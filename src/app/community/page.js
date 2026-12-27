'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Send, Trash2, Users, Wifi } from 'lucide-react';

export default function CommunityPage() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [sending, setSending] = useState(false);
  const [identity, setIdentity] = useState({ name: 'Student', email: '' });
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    let frame = 0;

    const updateAvailableHeight = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const viewportHeight = viewport?.height || window.innerHeight;
        const navbarHeight = document.querySelector('.navbar-sticky')?.getBoundingClientRect().height || 72;
        mainRef.current?.style.setProperty(
          '--community-available-height',
          `${Math.max(0, viewportHeight - navbarHeight)}px`,
        );
      });
    };

    updateAvailableHeight();
    viewport?.addEventListener('resize', updateAvailableHeight);
    viewport?.addEventListener('scroll', updateAvailableHeight);
    window.addEventListener('resize', updateAvailableHeight);
    window.addEventListener('orientationchange', updateAvailableHeight);

    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', updateAvailableHeight);
      viewport?.removeEventListener('scroll', updateAvailableHeight);
      window.removeEventListener('resize', updateAvailableHeight);
      window.removeEventListener('orientationchange', updateAvailableHeight);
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
        setMessages(data);
        setError('');
      } catch (err) {
        setError(err.message);
      }
    };

    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
        body: JSON.stringify({ ...identity, text: text.trim(), imageUrl }),
      });
      const saved = await response.json();
      if (!response.ok) throw new Error(saved.error || 'Message could not be sent');

      setMessages((current) => [...current, saved]);
      setText('');
      removeImage();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const getInitials = (name) => String(name || 'Student').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  const isMine = (message) => message.email && identity.email && message.email.toLowerCase() === identity.email.toLowerCase();

  return (
    <main ref={mainRef} className="community-main" style={{ height: 'calc(100dvh - 78px)', minHeight: '620px', padding: '1.25rem', background: 'linear-gradient(135deg, #dbeafe 0%, #ede9fe 48%, #e0f2fe 100%)' }}>
      <div className="community-shell" style={{ maxWidth: '1050px', height: '100%', margin: '0 auto', display: 'grid', gridTemplateColumns: '240px minmax(0, 1fr)', overflow: 'hidden', borderRadius: '22px', border: '1px solid rgba(148,163,184,.35)' }}>
        <aside className="community-sidebar" style={{ padding: '1.25rem', borderRight: '1px solid #e2e8f0', color: 'white' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.65rem', marginBottom: '1.5rem' }}>
            <div style={{ width: 42, height: 42, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.14)' }}><Users size={22} /></div>
            <div><strong style={{ display: 'block' }}>Kolfe Community</strong><small style={{ color: '#c7d2fe' }}>Student chat</small></div>
          </div>
          <div style={{ borderRadius: 14, padding: '1rem', background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.12)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem', fontSize: '.88rem' }}><Wifi size={16} color="#86efac" /> Community online</div>
            <p style={{ margin: '1rem 0 0', fontSize: '.78rem', lineHeight: 1.6, color: '#e0e7ff' }}>Share study help, questions, and useful images. Please stay respectful.</p>
          </div>
        </aside>

        <section className="community-chat-panel" style={{ minWidth: 0, display: 'grid', gridTemplateRows: '64px minmax(0,1fr) auto' }}>
          <header className="community-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 1.25rem', borderBottom: '1px solid #e2e8f0' }}>
            <div><h1 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b' }}>Study Community</h1><p style={{ margin: 0, color: '#64748b', fontSize: '.78rem' }}>Everyone</p></div>
            <div style={{ width: 38, height: 38, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#eef2ff', color: '#4f46e5', fontWeight: 800, fontSize: '.78rem' }}>{getInitials(identity.name)}</div>
          </header>

          <div className="community-messages" style={{ overflowY: 'auto', padding: '1.25rem' }}>
            {messages.length === 0 && (
              <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#94a3b8', textAlign: 'center' }}><div><Users size={38} style={{ marginBottom: '.5rem' }} /><p>Start the conversation</p></div></div>
            )}
            {messages.map((message) => {
              const mine = isMine(message);
              return (
                <div key={message.id} style={{ display: 'flex', justifyContent: mine ? 'flex-end' : 'flex-start', marginBottom: '1rem' }}>
                  {!mine && <div style={{ flex: '0 0 34px', height: 34, borderRadius: '50%', marginRight: '.55rem', display: 'grid', placeItems: 'center', background: '#e0e7ff', color: '#4338ca', fontSize: '.68rem', fontWeight: 800 }}>{getInitials(message.name)}</div>}
                  <div style={{ maxWidth: 'min(72%, 520px)' }}>
                    {!mine && <div style={{ margin: '0 0 .25rem .25rem', color: '#64748b', fontSize: '.72rem', fontWeight: 700 }}>{message.name || 'Student'}</div>}
                    <div style={{ padding: message.image_url && !message.text ? '.35rem' : '.7rem .85rem', borderRadius: mine ? '16px 16px 4px 16px' : '16px 16px 16px 4px', background: mine ? 'linear-gradient(135deg,#6366f1,#7c3aed)' : '#ffffff', color: mine ? '#fff' : '#1e293b', border: mine ? 'none' : '1px solid #e2e8f0', boxShadow: '0 4px 14px rgba(15,23,42,.07)' }}>
                      {message.image_url && <img src={message.image_url} alt="Shared community image" style={{ display: 'block', maxWidth: 'min(440px,60vw)', maxHeight: '320px', objectFit: 'cover', borderRadius: '12px', marginBottom: message.text ? '.55rem' : 0 }} />}
                      {message.text && <p style={{ margin: 0, lineHeight: 1.5, fontSize: '.92rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{message.text}</p>}
                    </div>
                    <div style={{ margin: '.25rem .25rem 0', textAlign: mine ? 'right' : 'left', color: '#94a3b8', fontSize: '.68rem' }}>{message.created_at ? new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}</div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form className="community-composer" onSubmit={sendMessage} style={{ padding: '.75rem 1rem max(.75rem, env(safe-area-inset-bottom))', borderTop: '1px solid #e2e8f0' }}>
            {preview && <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', marginBottom: '.6rem' }}><div style={{ position: 'relative' }}><img src={preview} alt="Selected preview" style={{ width: 62, height: 62, objectFit: 'cover', borderRadius: 10 }} /><button type="button" onClick={removeImage} aria-label="Remove image" style={{ position: 'absolute', right: -7, top: -7, width: 22, height: 22, border: 0, borderRadius: '50%', background: '#0f172a', color: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}><Trash2 size={12} /></button></div><span style={{ color: '#64748b', fontSize: '.78rem' }}>Image ready to send</span></div>}
            {error && <div style={{ marginBottom: '.55rem', color: '#b91c1c', fontSize: '.78rem', fontWeight: 700 }}>{error}</div>}
            <div style={{ display: 'flex', alignItems: 'center', gap: '.55rem' }}>
              <label title="Add image" style={{ flex: '0 0 44px', height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', background: '#eef2ff', color: '#4f46e5', cursor: 'pointer' }}><ImagePlus size={20} /><input type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/avif" onChange={handleImage} style={{ display: 'none' }} /></label>
              <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Write a message..." style={{ flex: 1, minWidth: 0, height: 44, border: '1px solid #dbe3ef', borderRadius: 12, padding: '0 .9rem', outline: 'none', background: '#f8fafc', color: '#0f172a' }} />
              <button type="submit" disabled={sending || (!text.trim() && !image)} title="Send message" style={{ flex: '0 0 44px', height: 44, border: 0, borderRadius: 12, display: 'grid', placeItems: 'center', background: '#4f46e5', color: '#fff', cursor: 'pointer', opacity: sending || (!text.trim() && !image) ? .55 : 1 }}><Send size={19} /></button>
            </div>
          </form>
        </section>
      </div>

      <style jsx>{`
        .community-main {
          background:
            radial-gradient(circle at 12% 18%, rgba(129, 140, 248, .22), transparent 24rem),
            radial-gradient(circle at 88% 82%, rgba(168, 85, 247, .16), transparent 22rem),
            linear-gradient(135deg, #dbeafe 0%, #ede9fe 48%, #e0f2fe 100%);
        }

        .community-shell {
          background: rgba(255, 255, 255, .94);
          box-shadow: 0 24px 65px rgba(79, 70, 229, .16), 0 8px 24px rgba(15, 23, 42, .06);
          backdrop-filter: blur(18px);
        }

        .community-sidebar {
          background:
            radial-gradient(circle at 20% 12%, rgba(129, 140, 248, .32), transparent 14rem),
            linear-gradient(180deg, #312e81 0%, #4338ca 58%, #4f46e5 100%);
        }

        .community-header,
        .community-composer {
          background: rgba(255, 255, 255, .96);
          backdrop-filter: blur(14px);
        }

        .community-messages {
          background-color: #edf5f8;
          background-image:
            radial-gradient(circle at 1px 1px, rgba(99, 102, 241, .11) 1.2px, transparent 1.3px),
            radial-gradient(circle at 1px 1px, rgba(14, 165, 233, .08) 1.2px, transparent 1.3px),
            linear-gradient(135deg, rgba(255, 255, 255, .62), rgba(238, 242, 255, .38));
          background-size: 26px 26px, 26px 26px, 100% 100%;
          background-position: 0 0, 13px 13px, 0 0;
          scrollbar-width: thin;
          scrollbar-color: #c7d2fe transparent;
          min-height: 0;
          overscroll-behavior: contain;
        }

        .community-messages::-webkit-scrollbar {
          width: 8px;
        }

        .community-messages::-webkit-scrollbar-thumb {
          border-radius: 999px;
          background: #c7d2fe;
        }

        @media (max-width: 760px) {
          .community-main { height: var(--community-available-height, calc(100dvh - 72px)) !important; min-height: 0 !important; padding: 0 !important; overflow: hidden; }
          .community-shell { height: 100%; min-height: 0; border: 0 !important; border-radius: 0 !important; grid-template-columns: 1fr !important; }
          .community-chat-panel { min-height: 0; }
          .community-sidebar { display: none; }
          .community-messages { background-size: 22px 22px, 22px 22px, 100% 100%; }
        }
      `}</style>
    </main>
  );
}
