'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Check,
  Clock,
  ExternalLink,
  Newspaper,
  Search,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';

const SAVED_NEWS_KEY = 'kolfe_saved_news';

const HOLIDAY_SPOTLIGHT_NEWS = [
  {
    id: 'holiday-2027-welcome',
    title: 'Merry Christmas & Happy New Year 2027 from Kolfe Study!',
    date: 'Dec 31, 2026 · 2027 Edition',
    category: 'Holiday & 2027',
    excerpt:
      'Wishing all Kolfe Study students, parents, and teachers a joyful Christmas Holiday and an inspiring start to 2027. Use the holiday break to explore past exams, unit short notes, and weekly challenges.',
    fullText:
      'Warm Christmas Holiday greetings and a Happy New Year 2027 to every student in our Kolfe Study community!\n\nAs we step into 2027, our portal has been upgraded with faster textbook reading, built-in exam practice timers, unit short notes, and a live student study chat.\n\nHoliday Study Tip: Spend 25 minutes each day reviewing one textbook unit note and solving one past exam paper — small daily progress builds top national exam results.',
    pinned: true,
  },
  {
    id: 'holiday-study-plan-2027',
    title: '2027 Term & National Exam (EUEE) Holiday Revision Guide',
    date: 'Jan 2027',
    category: 'Academic & Exams',
    excerpt:
      'Prepare smarter for Grade 9–12 term tests and EUEE national exams with our curated past papers, unit video lessons, and AI study tools.',
    fullText:
      'Whether you are in Grade 9, 10, 11, or preparing for the Grade 12 National Entrance Examination (EUEE), our Exams & Textbooks libraries are ready 24/7.\n\nRecommended 2027 Holiday Routine:\n• Open the Textbook Repository and bookmark your core subjects.\n• Use "Short Notes" for quick unit summaries.\n• Practice timed past papers in the Exams Portal with our built-in practice timer.\n• Ask questions anytime in the Study Community chat or Ask AI hub.',
  },
];

function inferCategory(item) {
  if (item.category) return item.category;
  const text = `${item.title || ''} ${item.excerpt || ''}`.toLowerCase();
  if (text.includes('christmas') || text.includes('2027') || text.includes('holiday') || text.includes('new year')) {
    return 'Holiday & 2027';
  }
  if (text.includes('exam') || text.includes('euee') || text.includes('library') || text.includes('academic') || text.includes('study')) {
    return 'Academic & Exams';
  }
  return 'Campus & Events';
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(words / 160))} min read`;
}

export default function News() {
  const [newsItems, setNewsItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [savedIds, setSavedIds] = useState([]);
  const [activeArticle, setActiveArticle] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_NEWS_KEY) || '[]');
      if (Array.isArray(saved)) setSavedIds(saved.map(String));
    } catch {}

    fetch('/api/news', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        const remote = Array.isArray(data) ? data : [];
        const merged = [
          ...HOLIDAY_SPOTLIGHT_NEWS.slice(0, 1),
          ...remote.map((item) => ({ ...item, id: String(item.id) })),
          ...HOLIDAY_SPOTLIGHT_NEWS.slice(1).filter(
            (fallback) => !remote.some((r) => r.title === fallback.title)
          ),
        ];
        setNewsItems(merged);
      })
      .catch((err) => {
        console.error('Error loading news:', err);
        setNewsItems(HOLIDAY_SPOTLIGHT_NEWS);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleSave = (id, e) => {
    if (e) e.stopPropagation();
    const strId = String(id);
    setSavedIds((prev) => {
      const next = prev.includes(strId)
        ? prev.filter((item) => item !== strId)
        : [...prev, strId];
      try {
        localStorage.setItem(SAVED_NEWS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleShare = async (article) => {
    const shareText = `${article.title} — Kolfe Study 2027 News`;
    try {
      if (navigator.share) {
        await navigator.share({ title: article.title, text: article.excerpt, url: window.location.href });
        return;
      }
      await navigator.clipboard.writeText(`${shareText}\n${window.location.href}`);
      setCopiedId(String(article.id));
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const enrichedNews = useMemo(
    () =>
      newsItems.map((item) => ({
        ...item,
        id: String(item.id),
        category: inferCategory(item),
        readTime: estimateReadTime(item.fullText || item.excerpt),
      })),
    [newsItems]
  );

  const filteredNews = useMemo(() => {
    const q = search.toLowerCase().trim();
    return enrichedNews.filter((item) => {
      const matchesCat =
        activeCategory === 'All' ||
        (activeCategory === 'Saved' && savedIds.includes(item.id)) ||
        item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.excerpt?.toLowerCase().includes(q) ||
        item.date?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [enrichedNews, activeCategory, savedIds, search]);

  const featuredArticle = filteredNews[0] || null;
  const remainingArticles = filteredNews.slice(1);
  const categories = ['All', 'Holiday & 2027', 'Academic & Exams', 'Campus & Events', 'Saved'];

  return (
    <main className="container" style={{ paddingTop: '2.25rem', paddingBottom: '4rem' }}>
      {/* Festive 2027 & Christmas News Hero */}
      <section className="news-hero">
        <div style={{ maxWidth: '780px', position: 'relative', zIndex: 1 }}>
          <span className="festive-2027-pill" style={{ marginBottom: '0.9rem' }}>
            <Sparkles size={14} /> 🎄 Merry Christmas &amp; Happy 2027 Bulletin
          </span>
          <h1 style={{ fontSize: 'clamp(2rem, 4.5vw, 3.2rem)', fontWeight: 900, margin: '0.2rem 0 0.75rem', lineHeight: 1.14 }}>
            School News &amp; 2027 Updates
          </h1>
          <p style={{ color: '#e0e7ff', fontSize: '1.04rem', lineHeight: 1.65, margin: 0 }}>
            Stay connected with official school announcements, holiday schedules, exam dates, and student achievements for the 2027 academic year.
          </p>
        </div>
      </section>

      {/* Search + Category Controls */}
      <section
        className="glass"
        style={{
          borderRadius: '20px',
          padding: '1.15rem 1.25rem',
          marginBottom: '1.75rem',
          display: 'grid',
          gap: '0.95rem',
        }}
      >
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={18} style={{ position: 'absolute', left: '1rem', color: '#64748b', pointerEvents: 'none' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search news, announcements, or 2027 updates..."
            style={{
              width: '100%',
              padding: '0.8rem 2.6rem 0.8rem 2.75rem',
              borderRadius: '12px',
              border: '1.5px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: '0.95rem',
              outline: 'none',
            }}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear news search"
              style={{
                position: 'absolute',
                right: '0.8rem',
                border: 'none',
                background: '#e2e8f0',
                color: '#334155',
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="no-scrollbar" style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', alignItems: 'center' }}>
          {categories.map((cat) => {
            const active = activeCategory === cat;
            const label = cat === 'Saved' ? `Saved (${savedIds.length})` : cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                style={{
                  padding: '0.45rem 1rem',
                  borderRadius: '999px',
                  border: active ? '1px solid #4f46e5' : '1px solid #cbd5e1',
                  background: active ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : '#ffffff',
                  color: active ? '#ffffff' : '#475569',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          {[1, 2, 3].map((n) => (
            <div key={n} className="news-card" style={{ minHeight: '140px', opacity: 0.7 }}>
              <div style={{ width: '140px', height: '18px', borderRadius: '999px', background: '#e2e8f0', marginBottom: '0.85rem' }} />
              <div style={{ width: '75%', height: '24px', borderRadius: '8px', background: '#e2e8f0', marginBottom: '0.65rem' }} />
              <div style={{ width: '100%', height: '16px', borderRadius: '8px', background: '#f1f5f9' }} />
            </div>
          ))}
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="glass glass-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
          <Newspaper size={42} style={{ color: '#6366f1', marginBottom: '0.75rem' }} />
          <h2 style={{ margin: '0 0 0.4rem', color: '#0f172a' }}>No matching news stories</h2>
          <p style={{ color: '#64748b', margin: '0 0 1.25rem' }}>
            Try another keyword or clear your active filter to view all 2027 announcements.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSearch('');
              setActiveCategory('All');
            }}
          >
            Show All Updates
          </button>
        </div>
      ) : (
        <>
          {/* Featured Top Story */}
          {featuredArticle && (
            <article className="news-featured-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.8rem' }}>
                  <span className="welcome-2027-badge light">{featuredArticle.category}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                    <Calendar size={14} /> {featuredArticle.date || 'Recent'}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: '#64748b', fontWeight: 600 }}>
                    <Clock size={14} /> {featuredArticle.readTime}
                  </span>
                </div>

                <h2 style={{ fontSize: 'clamp(1.45rem, 3vw, 2rem)', fontWeight: 800, color: '#090d16', margin: '0 0 0.75rem', lineHeight: 1.24 }}>
                  {featuredArticle.title}
                </h2>

                <p style={{ color: '#1e293b', lineHeight: 1.7, marginBottom: '1.35rem', fontSize: '0.98rem' }}>
                  {featuredArticle.excerpt}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: 'linear-gradient(135deg, #dc2626, #16a34a)' }}
                    onClick={() => setActiveArticle(featuredArticle)}
                  >
                    Read Full Story <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => toggleSave(featuredArticle.id, e)}
                    className="btn-secondary"
                    style={{ padding: '0.7rem 1.15rem', borderColor: '#16a34a', color: '#15803d' }}
                  >
                    <Bookmark size={16} fill={savedIds.includes(featuredArticle.id) ? 'currentColor' : 'none'} />
                    {savedIds.includes(featuredArticle.id) ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              <div
                style={{
                  borderRadius: '18px',
                  padding: '1.5rem',
                  color: '#ffffff',
                  background: 'linear-gradient(135deg, #090d16 0%, #064e3b 52%, #991b1b 100%)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  display: 'grid',
                  gap: '0.75rem',
                  boxShadow: '0 18px 36px rgba(9, 13, 22, 0.24)',
                }}
              >
                <div style={{ fontSize: '2.1rem' }}>🎄✨</div>
                <strong style={{ fontSize: '1.15rem', lineHeight: 1.3 }}>
                  2027 Holiday Study Spotlight
                </strong>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#e2e8f0', lineHeight: 1.6 }}>
                  Jump straight into your holiday study routine with past exams, short unit notes, and peer chat.
                </p>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  <Link href="/exams" style={{ padding: '0.45rem 0.85rem', borderRadius: '999px', background: 'rgba(255,255,255,0.18)', color: '#fff', fontSize: '0.8rem', fontWeight: 700 }}>
                    Exams →
                  </Link>
                  <Link href="/textbook" style={{ padding: '0.45rem 0.85rem', borderRadius: '999px', background: 'rgba(255,255,255,0.18)', color: '#fff', fontSize: '0.8rem', fontWeight: 700 }}>
                    Textbooks →
                  </Link>
                </div>
              </div>
            </article>
          )}

          {/* News Cards Grid */}
          {remainingArticles.length > 0 && (
            <div className="news-grid">
              {remainingArticles.map((item) => {
                const isSaved = savedIds.includes(item.id);
                return (
                  <article key={item.id} className="news-card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.75rem' }}>
                      <span className="badge" style={{ marginBottom: 0, background: '#dcfce7', color: '#15803d', border: '1px solid #bbf7d0' }}>{item.category}</span>
                      <button
                        type="button"
                        onClick={(e) => toggleSave(item.id, e)}
                        aria-label={isSaved ? 'Remove bookmark' : 'Save story'}
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          border: '1px solid #e2e8f0',
                          background: isSaved ? '#fee2e2' : '#f8fafc',
                          color: isSaved ? '#dc2626' : '#090d16',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <h3 style={{ margin: '0 0 0.45rem', color: '#090d16', fontSize: '1.2rem', fontWeight: 800, lineHeight: 1.35 }}>
                      {item.title}
                    </h3>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8rem', color: '#475569', marginBottom: '0.85rem' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
                        <Calendar size={13} style={{ color: '#dc2626' }} /> {item.date || 'Recent'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
                        <Clock size={13} style={{ color: '#16a34a' }} /> {item.readTime}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 1.25rem', color: '#1e293b', fontSize: '0.93rem', lineHeight: 1.6, flex: 1 }}>
                      {item.excerpt}
                    </p>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.85rem', borderTop: '1px solid #f1f5f9' }}>
                      <button
                        type="button"
                        onClick={() => setActiveArticle(item)}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          color: '#dc2626',
                          fontWeight: 800,
                          fontSize: '0.9rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.35rem',
                          fontFamily: 'inherit',
                        }}
                      >
                        Read Full Story <ArrowRight size={15} />
                      </button>

                      {item.fileUrl && (
                        <a
                          href={item.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f766e', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                        >
                          Attachment <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Full Story Reader Modal */}
      {activeArticle && (
        <div
          onClick={() => setActiveArticle(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(15, 23, 42, 0.78)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
          }}
        >
          <article
            role="dialog"
            aria-modal="true"
            aria-labelledby="news-modal-title"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '88vh',
              overflowY: 'auto',
              borderRadius: '24px',
              background: '#ffffff',
              padding: 'clamp(1.4rem, 4vw, 2.2rem)',
              boxShadow: '0 28px 65px rgba(15, 23, 42, 0.4)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
              <span className="welcome-2027-badge light">{activeArticle.category}</span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close story"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  color: '#334155',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <X size={18} />
              </button>
            </div>

            <h2 id="news-modal-title" style={{ margin: '0 0 0.6rem', fontSize: 'clamp(1.4rem, 3vw, 1.85rem)', color: '#0f172a', lineHeight: 1.25 }}>
              {activeArticle.title}
            </h2>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.84rem', color: '#64748b', marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid #e2e8f0' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Calendar size={14} /> {activeArticle.date || 'Recent'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                <Clock size={14} /> {activeArticle.readTime}
              </span>
            </div>

            <div style={{ color: '#334155', lineHeight: 1.8, fontSize: '1rem', whiteSpace: 'pre-line', marginBottom: '1.5rem' }}>
              {activeArticle.fullText || activeArticle.excerpt}
            </div>

            {activeArticle.fileUrl && (
              <div style={{ marginBottom: '1.25rem', padding: '0.9rem 1rem', borderRadius: '14px', background: '#f0fdf4', border: '1px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{ color: '#166534', fontWeight: 700, fontSize: '0.9rem' }}>Attached document available</span>
                <a
                  href={activeArticle.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-primary"
                  style={{ padding: '0.55rem 1rem', fontSize: '0.85rem' }}
                >
                  Open Attachment <ExternalLink size={14} />
                </a>
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
              <button
                type="button"
                onClick={(e) => toggleSave(activeArticle.id, e)}
                className="btn-secondary"
                style={{ padding: '0.65rem 1.15rem' }}
              >
                <Bookmark size={16} fill={savedIds.includes(activeArticle.id) ? 'currentColor' : 'none'} />
                {savedIds.includes(activeArticle.id) ? 'Saved' : 'Save Story'}
              </button>
              <button
                type="button"
                onClick={() => handleShare(activeArticle)}
                className="btn-primary"
                style={{ padding: '0.65rem 1.15rem' }}
              >
                {copiedId === activeArticle.id ? <Check size={16} /> : <Share2 size={16} />}
                {copiedId === activeArticle.id ? 'Copied Link!' : 'Share'}
              </button>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
