'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Download,
  Search,
  Sparkles,
  GraduationCap,
  Award,
  BookOpen,
  Filter,
  Building2,
  Flag,
  X,
  Eye,
  CheckCircle2,
  Share2,
  Bookmark,
  Check,
  Clock,
  Play,
  Pause,
  RotateCw
} from 'lucide-react';
import PDFViewer from '../../components/PDFViewer';

// Pre-populated default dataset (Ensures immediate offline preview & fallback if DB is empty)
const nationalQuestionPapers = [
  ...['Biology', 'Chemistry', 'English', 'Mathematics'].flatMap((subject) =>
    [2005, 2006, 2007, 2008, 2009, 2010].map((year) => ({
      id: `national-${subject.toLowerCase()}-${year}`,
      title: `Ethiopian National Examination - ${subject} (${year})`,
      subject,
      date: String(year),
      category: 'national',
      fileUrl: `/Exams/${subject.toLowerCase()}-${year}-questions.pdf`,
      description: `Ethiopian National Examination ${subject.toLowerCase()} past-question paper for ${year}.`
    }))
  ),
  ...[2005, 2006, 2007, 2008, 2009, 2010].map((year) => ({
    id: `national-physics-${year}`,
    title: `Ethiopian National Examination - Physics (${year})`,
    subject: 'Physics',
    date: String(year),
    category: 'national',
    fileUrl: `/Exams/physics-${year}-questions.pdf`,
    description: `Ethiopian National Examination physics past-question paper for ${year}.`
  })),
  {
    id: 'national-physics-2008-answers',
    title: 'Ethiopian National Examination - Physics Answers (2008)',
    subject: 'Physics',
    date: '2008',
    category: 'national',
    fileUrl: '/Exams/physics-2008-answers.pdf',
    description: 'Answer key for the 2008 Ethiopian National Examination physics paper.'
  },
  {
    id: 'national-social-2016',
    title: 'Ethiopian National Entrance Examination - All Social Subjects (2016 E.C. / 2024)',
    subject: 'Social Sciences',
    date: '2016 E.C. (2024)',
    category: 'national',
    fileUrl: '/Exams/Entrance 2016(2024) All Social Subjects.pdf',
    description: 'Ethiopian National Entrance Examination paper covering all social science subjects.'
  }
];

const nationalEntrancePapers2017 = [
  ['Aptitude', 'Second Round Questions', '2017 Aptitude Second round Entrance Examination Questions.pdf'],
  ['Aptitude', 'Answer Key', '2017 Aptitude entrance exam Answers(1).pdf'],
  ['Biology', 'Answer Key', '2017 Biology Entrance Exam Answer.pdf'],
  ['Chemistry', 'Answer Key', '2017 Chemistry Entrance Exam Answer(1).pdf'],
  ['Economics', 'Questions', '2017 Economics Entrance Examination Questions.pdf'],
  ['English', 'Second Round Questions with Answers and Explanation', '2017_English_Entrance_Examination_with_Answer_and_Explanation2.pdf'],
  ['English', 'Second Round Questions', '2017 English second round Entrance Examination Questions(1).pdf'],
  ['Geography', 'Second Round Questions', '2017_Geography_second_round_Entrance_Examination_Questions1.pdf'],
  ['History', 'Questions', '2017 History Entrance Examination Questions.pdf'],
  ['Mathematics', 'Questions', '2017 Mathematics Entrance Examination Questions(4).pdf'],
  ['Physics', 'Answer Key', '2017 Physics Entrance Exam Answer.pdf']
].map(([subject, paperType, filename]) => ({
  id: `national-2017-${subject.toLowerCase()}-${paperType.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  title: `Ethiopian National Entrance Exam (EUEE) - ${subject} ${paperType} (2017 E.C.)`,
  subject,
  date: '2017 E.C. (2025)',
  category: 'national',
  fileUrl: `/Exams/${filename}`,
  description: `Ethiopian National University Entrance Examination ${subject.toLowerCase()} ${paperType.toLowerCase()} from 2017 E.C.`
}));

const epsSchoolExamPapers = [
  ['Model', 12, '5 natural subjects', '2018 E.C.', 'Kolfe_Study_2018_model.pdf'],
  ['Model', 12, 'All natural subjects', '2017 E.C.', 'Kolfe_Study_2017_model.pdf'],

  ['Model', 12, 'Some natural subjects', '2016 E.C.', '2016 model.pdf'],
  ['Civics', 9, '2nd Semester Final Examination', 'June 2020', 'HAWASSA-EPS-Civics G9 2nd Sem fff June 2020.pdf'],
  ['Civics', 10, '2nd Semester Final Examination', 'June 2020', 'HAWASSA-EPS-Civics G10 2nd Sem fff June 2020.pdf'],
  ['English', 9, 'Final Examination', '2020', 'Grade 9 English.pdf'],
  ['English', 10, 'Final Examination', '2020', 'Grade 10 English.pdf'],
  ['English', 11, 'Final Examination', '2020', 'HAWASSA-EPS-Grade 11 English.pdf'],
  ['English', 12, 'Final Examination', '2020', 'HAWASSA-EPS-Grade 12 ENGLISH-01.pdf'],
  ['History', 9, 'Final Examination', '2020', 'HAWASSA-EPS-Gr 9 - History.pdf'],
  ['History', 10, 'Final Examination', '2020', 'HAWASSA-EPS-Gr 10 - History.pdf'],
  ['Mathematics', 9, '2nd Semester Final Examination', '2020', 'HAWASSA-EPS-Grade 9 Math 2nd sem final exam 2020.pdf'],
  ['Mathematics', 10, '2nd Semester Final Examination', '2020', 'HAWASSA-EPS-Grade 10 Math 2nd sem final exam 2020.pdf'],
  ['Physics', 11, '2nd Semester Final Examination', '2019–2020', 'HAWASSA-EPS-Second semesterG 11 Physics 2019 - 20.pdf']
].map(([subject, grade, assessment, date, filename]) => ({
  id: `eps-${subject.toLowerCase()}-${grade}-${date}-${filename}`,
  title: subject === 'Model'
    ? `Grade ${grade} Model Examination — ${assessment} (${date})`
    : `Grade ${grade} ${subject} ${assessment}`,
  subject,
  grade,
  date,
  category: subject === 'Model' ? 'model' : 'school',
  city: subject === 'Model' ? 'Addis Ababa' : 'Hawassa',
  fileUrl: `/schoolexams/${filename}`,
  description: subject === 'Model'
    ? `Grade ${grade} preparatory model examination: ${assessment}.`
    : `Ethio Parents School (EPS) Grade ${grade} ${subject.toLowerCase()} final examination paper.`
}));

const defaultExams = [
  // SCHOOL EXAMS
  

  // NATIONAL EXAMS (EUEE / ESSLCE)
  {
    id: 'n1',
    title: 'Ethiopian National Entrance Exam (EUEE) - Scholastic Aptitude',
    subject: 'Aptitude',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/SAT2018 .pdf',
    description: 'Official Ministry of Education National Entrance Exam paper for Scholastic Aptitude Test.'
  },
  {
    id: 'n2',
    title: 'Ethiopian National Entrance Exam (EUEE) - Biology',
    subject: 'Biology',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/2018 Biology 1st Round ESSLCE Online Examm.pdf',
    description: 'Official Ministry of Education National University Entrance Examination paper in Biology.'
  },
  {
    id: 'n3',
    title: 'Ethiopian National Entrance Exam (EUEE) - Mathematics Natural',
    subject: 'Mathematics',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/Maths 2018 First Round ESSLCE Online Exam.pdf',
    description: 'Official Ethiopian National Grade 12 Higher Education Entrance Examination in Mathematics.'
  },
  {
    id: 'n4',
    title: 'Ethiopian National Entrance Exam (EUEE) - Physics',
    subject: 'Physics',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/2018 Physics 1st Round Online Exam.pdf',
    description: 'Grade 12 National University Entrance Examination past paper in Physics.'
  },
  {
    id: 'n5',
    title: 'Ethiopian National Entrance Exam (EUEE) - Chemistry',
    subject: 'Chemistry',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/2018 Chemistry First Round ESSLCE Online Exam.pdf',
    description: 'Grade 12 National University Entrance Examination paper in Chemistry.'
  },
  {
    id: 'n6',
    title: 'Ethiopian National Entrance Exam (EUEE) - English',
    subject: 'English',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/SAT2018 .pdf',
    description: 'Official Ministry of Education Grade 12 National Examination in English Language.'
  },
  {
    id: 'n7',
    title: 'Ethiopian National Entrance Exam (EUEE) - History',
    subject: 'History',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/Entrance 2016(2024) All Social Subjects.pdf',
    description: 'Grade 12 Social Science Stream National University Entrance Examination in History.'
  },
  {
    id: 'n8',
    title: 'Ethiopian National Entrance Exam (EUEE) - Geography',
    subject: 'Geography',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/Entrance 2016(2024) All Social Subjects.pdf',
    description: 'Grade 12 Social Science Stream National Entrance Examination in Geography.'
  },
  {
    id: 'n9',
    title: 'Ethiopian National Entrance Exam (EUEE) - Economics',
    subject: 'Economics',
    date: '2018 E.C. (2026)',
    category: 'national',
    fileUrl: '/Exams/Entrance 2016(2024) All Social Subjects.pdf',
    description: 'Grade 12 Social Science Stream National Entrance Examination in Economics.'
  },
  ...nationalEntrancePapers2017,
  ...nationalQuestionPapers,
  ...epsSchoolExamPapers
];

const subjectsList = ['All','Model', 'Mathematics', 'Chemistry', 'Physics', 'Biology', 'English', 'History', 'Economics', 'Geography', 'Aptitude', 'Civics', 'Social Sciences'];
const gradesList = ['All', 9, 10, 11, 12];
const citiesList = ['All', 'Addis Ababa', 'Hawassa'];
const SAVED_EXAMS_KEY = 'kolfe_saved_exams';
const COMPLETED_EXAMS_KEY = 'kolfe_completed_exams';

function formatCountdown(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ExamsPage() {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'school' | 'national'
  const [selectedSubject, setSelectedSubject] = useState('All');
  const [selectedGrade, setSelectedGrade] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [paperTypeFilter, setPaperTypeFilter] = useState('all'); // 'all' | 'questions' | 'answers' | 'model'
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'title' | 'subject'
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedExamIds, setSavedExamIds] = useState([]);
  const [completedExamIds, setCompletedExamIds] = useState([]);
  const [previewFile, setPreviewFile] = useState(null);

  // Built-in practice timer inside exam preview modal
  const [timerMinutes, setTimerMinutes] = useState(30);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(30 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVED_EXAMS_KEY) || '[]');
      if (Array.isArray(saved)) setSavedExamIds(saved.map(String));
      const completed = JSON.parse(localStorage.getItem(COMPLETED_EXAMS_KEY) || '[]');
      if (Array.isArray(completed)) setCompletedExamIds(completed.map(String));
    } catch {}

    fetch('/api/exams')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setExams([
            ...data,
            ...defaultExams.filter((defaultExam) => !data.some((exam) => exam.fileUrl === defaultExam.fileUrl))
          ]);
        } else {
          setExams(defaultExams);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Error loading exams, using default:', err);
        setExams(defaultExams);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!timerRunning || !previewFile) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, previewFile]);

  const handleExamAccessRequest = (exam) => {
    setPreviewFile(exam);
    setTimerRunning(false);
    setTimerSecondsLeft(timerMinutes * 60);
  };

  const selectTimerPreset = (mins) => {
    setTimerMinutes(mins);
    setTimerSecondsLeft(mins * 60);
    setTimerRunning(false);
  };

  const toggleSaveExam = (id) => {
    const strId = String(id);
    setSavedExamIds((prev) => {
      const next = prev.includes(strId) ? prev.filter((item) => item !== strId) : [...prev, strId];
      try {
        localStorage.setItem(SAVED_EXAMS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleCompleteExam = (id) => {
    const strId = String(id);
    setCompletedExamIds((prev) => {
      const next = prev.includes(strId) ? prev.filter((item) => item !== strId) : [...prev, strId];
      try {
        localStorage.setItem(COMPLETED_EXAMS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const resetAllFilters = () => {
    setSearch('');
    setActiveTab('all');
    setSelectedSubject('All');
    setSelectedGrade('All');
    setSelectedCity('All');
    setPaperTypeFilter('all');
    setSortBy('default');
    setSavedOnly(false);
  };

  // Filter exams by activeTab, search, subject, grade, city, paperType, and saved status
  const filteredExams = useMemo(() => {
    const filtered = exams.filter((exam) => {
      const matchesCategory =
        activeTab === 'all' ||
        (activeTab === 'school' && exam.category !== 'national') ||
        (activeTab === 'national' && exam.category === 'national');

      const matchesSubject =
        selectedSubject === 'All' ||
        (exam.category === 'model' && selectedSubject === 'Model') ||
        (exam.subject && exam.subject.toLowerCase() === selectedSubject.toLowerCase());

      const examGrade = exam.grade ? String(exam.grade) : (exam.category === 'national' ? '12' : null);
      const matchesGrade =
        selectedGrade === 'All' || examGrade === selectedGrade;

      const examCity = exam.city || (exam.category === 'national' ? 'Ethiopia' : 'Other');
      const matchesCity =
        selectedCity === 'All' ||
        examCity.toLowerCase().includes(selectedCity.toLowerCase());

      const titleLower = String(exam.title || '').toLowerCase();
      const descLower = String(exam.description || '').toLowerCase();
      const isAnswerPaper = titleLower.includes('answer') || descLower.includes('answer key');
      const isModelPaper = exam.category === 'model' || titleLower.includes('model');
      const matchesPaperType =
        paperTypeFilter === 'all' ||
        (paperTypeFilter === 'answers' && isAnswerPaper) ||
        (paperTypeFilter === 'model' && isModelPaper) ||
        (paperTypeFilter === 'questions' && !isAnswerPaper);

      const matchesSaved = !savedOnly || savedExamIds.includes(String(exam.id));

      const query = search.toLowerCase().trim();
      const matchesSearch =
        !query ||
        exam.title?.toLowerCase().includes(query) ||
        exam.subject?.toLowerCase().includes(query) ||
        exam.date?.toLowerCase().includes(query) ||
        examCity.toLowerCase().includes(query) ||
        examGrade?.includes(query);

      return matchesCategory && matchesSubject && matchesGrade && matchesCity && matchesPaperType && matchesSaved && matchesSearch;
    });

    if (sortBy === 'title') {
      return [...filtered].sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    }
    if (sortBy === 'subject') {
      return [...filtered].sort((a, b) => String(a.subject || '').localeCompare(String(b.subject || '')));
    }
    return filtered;
  }, [exams, activeTab, selectedSubject, selectedGrade, selectedCity, paperTypeFilter, savedOnly, savedExamIds, search, sortBy]);

  // Separate lists for split view when 'all' is active
  const schoolExams = useMemo(
    () => filteredExams.filter((e) => e.category !== 'national'),
    [filteredExams]
  );
  const nationalExams = useMemo(
    () => filteredExams.filter((e) => e.category === 'national'),
    [filteredExams]
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
        color: '#f8fafc',
        paddingBottom: '5rem',
      }}
    >
      {/* HERO HEADER */}
      <section style={{ padding: '3.25rem 1.5rem 2.25rem', textAlign: 'center' }}>
        <div style={{ maxWidth: '1020px', margin: '0 auto' }}>
          <div className="festive-2027-pill" style={{ marginBottom: '1.1rem' }}>
            <Sparkles size={15} />
            🎄 Merry Christmas &amp; Happy 2027 • Exam Prep Hub
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.3rem, 5vw, 3.7rem)',
              fontWeight: '900',
              lineHeight: 1.15,
              marginBottom: '0.9rem',
              background: 'linear-gradient(135deg, #ffffff 0%, #fde68a 45%, #a5b4fc 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Advanced Past Examinations Portal
          </h1>

          <p
            style={{
              fontSize: '1.06rem',
              color: '#cbd5e1',
              maxWidth: '720px',
              margin: '0 auto 1.75rem',
              lineHeight: 1.6,
            }}
          >
            Prepare for 2027 exams with school models, Ethiopian National Entrance Exams (EUEE), built-in practice timer, and progress tracking.
          </p>

          {/* Readiness Progress + Quick Stat Strip */}
          <div
            style={{
              maxWidth: '880px',
              margin: '0 auto 1.85rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '0.85rem',
            }}
          >
            <div style={{ background: 'rgba(30, 41, 59, 0.72)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', padding: '0.95rem 1rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700, textTransform: 'uppercase' }}>Total Papers</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#ffffff' }}>{exams.length}</div>
            </div>
            <div style={{ background: 'rgba(30, 41, 59, 0.72)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '16px', padding: '0.95rem 1rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: '#fde68a', fontWeight: 700, textTransform: 'uppercase' }}>National (EUEE)</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#fef08a' }}>{exams.filter((e) => e.category === 'national').length}</div>
            </div>
            <div style={{ background: 'rgba(30, 41, 59, 0.72)', border: '1px solid rgba(99,102,241,0.35)', borderRadius: '16px', padding: '0.95rem 1rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: '#a5b4fc', fontWeight: 700, textTransform: 'uppercase' }}>Saved Papers</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#e0e7ff' }}>{savedExamIds.length}</div>
            </div>
            <div style={{ background: 'rgba(16, 185, 129, 0.14)', border: '1px solid rgba(52, 211, 153, 0.35)', borderRadius: '16px', padding: '0.95rem 1rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: '#6ee7b7', fontWeight: 700, textTransform: 'uppercase' }}>Practiced</div>
              <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#ecfdf5' }}>
                {completedExamIds.length} <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#a7f3d0' }}>/ {exams.length || 0}</span>
              </div>
              <div style={{ marginTop: '0.35rem', height: '5px', borderRadius: '999px', background: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${exams.length ? Math.min(100, Math.round((completedExamIds.length / exams.length) * 100)) : 0}%`,
                    background: 'linear-gradient(90deg, #34d399, #10b981)',
                    borderRadius: '999px',
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* MAIN CATEGORY TAB SWITCHER */}
          <div className="exam-tabs-wrapper">
            <button
              onClick={() => setActiveTab('all')}
              className="exam-tab-btn"
              style={{
                background: activeTab === 'all' ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                color: activeTab === 'all' ? '#ffffff' : '#94a3b8',
              }}
            >
              <BookOpen size={18} />
              All Examinations ({exams.length})
            </button>

            <button
              onClick={() => setActiveTab('school')}
              className="exam-tab-btn"
              style={{
                background: activeTab === 'school' ? 'linear-gradient(135deg, #3b82f6, #1d4ed8)' : 'transparent',
                color: activeTab === 'school' ? '#ffffff' : '#94a3b8',
              }}
            >
              <Building2 size={18} />
              🏫 Model & School Exams ({exams.filter((e) => e.category !== 'national').length})
            </button>

            <button
              onClick={() => setActiveTab('national')}
              className="exam-tab-btn"
              style={{
                background: activeTab === 'national' ? 'linear-gradient(135deg, #d97706, #b45309)' : 'transparent',
                color: activeTab === 'national' ? '#ffffff' : '#94a3b8',
              }}
            >
              <Flag size={18} style={{ color: activeTab === 'national' ? '#fef08a' : '#f59e0b' }} />
              🇪🇹 National Exams ({exams.filter((e) => e.category === 'national').length})
            </button>
          </div>
        </div>
      </section>

      {/* SEARCH AND SUBJECT FILTER BAR */}
      <section style={{ maxWidth: '1200px', margin: '0 auto 2.5rem', padding: '0 1.5rem' }}>
        <div
          style={{
            background: 'rgba(30, 41, 59, 0.65)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '20px',
            padding: '1.25rem',
            backdropFilter: 'blur(12px)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Search Input */}
            <div
              style={{
                flex: 1,
                minWidth: '220px',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Search
                size={20}
                style={{
                  position: 'absolute',
                  left: '1rem',
                  color: '#64748b',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                placeholder="Search exam title, subject, or year (e.g. 2018 E.C., Biology, Physics)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.85rem 2.75rem 0.85rem 3rem',
                  borderRadius: '12px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'rgba(15, 23, 42, 0.7)',
                  color: '#f8fafc',
                  fontSize: '0.95rem',
                  outline: 'none',
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  aria-label="Clear exam search"
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSavedOnly((prev) => !prev)}
              style={{
                padding: '0.78rem 1rem',
                borderRadius: '12px',
                border: savedOnly ? '1px solid #818cf8' : '1px solid rgba(255,255,255,0.15)',
                background: savedOnly ? 'rgba(99, 102, 241, 0.3)' : 'rgba(15, 23, 42, 0.7)',
                color: savedOnly ? '#e0e7ff' : '#cbd5e1',
                fontWeight: 700,
                fontSize: '0.88rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                whiteSpace: 'nowrap',
              }}
            >
              <Bookmark size={16} fill={savedOnly ? 'currentColor' : 'none'} />
              Saved ({savedExamIds.length})
            </button>

            {(search || activeTab !== 'all' || selectedSubject !== 'All' || selectedGrade !== 'All' || selectedCity !== 'All' || paperTypeFilter !== 'all' || sortBy !== 'default' || savedOnly) && (
              <button
                type="button"
                onClick={resetAllFilters}
                style={{
                  padding: '0.78rem 1rem',
                  borderRadius: '12px',
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  background: 'rgba(239, 68, 68, 0.14)',
                  color: '#fecaca',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <X size={15} /> Reset
              </button>
            )}
          </div>

          {/* Subject Pills */}
          <div className="no-scrollbar" style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingTop: '0.25rem' }}>
            <span style={{ fontSize: '0.85rem', color: '#64748b', alignSelf: 'center', fontWeight: 600, paddingRight: '0.5rem', flexShrink: 0 }}>
              Subject:
            </span>
            {subjectsList.map((subj) => (
              <button
                key={subj}
                onClick={() => setSelectedSubject(subj)}
                style={{
                  padding: '0.4rem 1rem',
                  borderRadius: '999px',
                  border: selectedSubject === subj ? '1px solid #818cf8' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: selectedSubject === subj ? 'rgba(99, 102, 241, 0.25)' : 'rgba(15, 23, 42, 0.5)',
                  color: selectedSubject === subj ? '#a5b4fc' : '#94a3b8',
                  fontSize: '0.85rem',
                  fontWeight: selectedSubject === subj ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s ease',
                  flexShrink: 0,
                }}
              >
                {subj}
              </button>
            ))}
          </div>

          {/* Grade, City, Paper Type & Sort Filters */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
            {/* Grade Filter */}
            <div>
              <label style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.4rem', display: 'block', fontWeight: 600 }}>
                Grade
              </label>
              <select
                value={selectedGrade}
                onChange={(e) => setSelectedGrade(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'rgba(15, 23, 42, 0.7)',
                  color: '#f8fafc',
                  fontSize: '0.85rem',
                  appearance: 'none',
                  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.7rem center',
                  backgroundSize: '1.2rem',
                  outline: 'none',
                }}
              >
                {gradesList.map((grade) => (
                  <option key={grade} value={grade} style={{ background: '#0f172a' }}>
                    {grade === 'All' ? 'All Grades' : `Grade ${grade}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.4rem', display: 'block', fontWeight: 600 }}>
                City / Region
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'rgba(15, 23, 42, 0.7)',
                  color: '#f8fafc',
                  fontSize: '0.85rem',
                  appearance: 'none',
                  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.7rem center',
                  backgroundSize: '1.2rem',
                  outline: 'none',
                }}
              >
                {citiesList.map((city) => (
                  <option key={city} value={city} style={{ background: '#0f172a' }}>
                    {city === 'All' ? 'All Locations' : city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.4rem', display: 'block', fontWeight: 600 }}>
                Paper Type
              </label>
              <select
                value={paperTypeFilter}
                onChange={(e) => setPaperTypeFilter(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'rgba(15, 23, 42, 0.7)',
                  color: '#f8fafc',
                  fontSize: '0.85rem',
                  appearance: 'none',
                  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.7rem center',
                  backgroundSize: '1.2rem',
                  outline: 'none',
                }}
              >
                <option value="all" style={{ background: '#0f172a' }}>All Paper Types</option>
                <option value="questions" style={{ background: '#0f172a' }}>Question Papers</option>
                <option value="answers" style={{ background: '#0f172a' }}>Answer Keys</option>
                <option value="model" style={{ background: '#0f172a' }}>Model Exams</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.4rem', display: 'block', fontWeight: 600 }}>
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.6rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  background: 'rgba(15, 23, 42, 0.7)',
                  color: '#f8fafc',
                  fontSize: '0.85rem',
                  appearance: 'none',
                  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M6 9l6 6 6-6\'/%3E%3C/svg%3E")',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right 0.7rem center',
                  backgroundSize: '1.2rem',
                  outline: 'none',
                }}
              >
                <option value="default" style={{ background: '#0f172a' }}>Recommended Order</option>
                <option value="title" style={{ background: '#0f172a' }}>Title (A–Z)</option>
                <option value="subject" style={{ background: '#0f172a' }}>Subject (A–Z)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* CONTENT SECTIONS */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1.5rem' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '4rem 0', color: '#94a3b8' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                border: '3px solid rgba(99, 102, 241, 0.3)',
                borderTopColor: '#6366f1',
                borderRadius: '50%',
                margin: '0 auto 1rem',
                animation: 'spin 1s linear infinite',
              }}
            />
            <p>Loading examinations...</p>
          </div>
        ) : filteredExams.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '4rem 2rem',
              background: 'rgba(30, 41, 59, 0.4)',
              border: '1px dashed rgba(255, 255, 255, 0.15)',
              borderRadius: '20px',
              color: '#94a3b8',
            }}
          >
            <BookOpen size={48} style={{ color: '#475569', marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.25rem', color: '#f1f5f9', marginBottom: '0.5rem' }}>No examinations found</h3>
            <p style={{ maxWidth: '400px', margin: '0 auto' }}>
              No exams match your selected search or subject filter. Try clearing filters or switching categories.
            </p>
          </div>
        ) : activeTab === 'all' ? (
          /* SPLIT VIEW (School Exams & National Exams side-by-side or sectioned) */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3.5rem' }}>
            {/* SCHOOL EXAMS SECTION */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.5rem',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                  paddingBottom: '0.75rem',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: 'rgba(59, 130, 246, 0.15)',
                      border: '1px solid rgba(59, 130, 246, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#60a5fa',
                      flexShrink: 0,
                    }}
                  >
                    <Building2 size={22} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.5rem)', fontWeight: '800', margin: 0, color: '#ffffff' }}>
                      School Examinations
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: '#94a3b8', margin: 0 }}>
                      Internal school midterms, final examinations, and preparatory model tests
                    </p>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    padding: '0.3rem 0.8rem',
                    borderRadius: '999px',
                    background: 'rgba(59, 130, 246, 0.15)',
                    color: '#93c5fd',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                  }}
                >
                  {schoolExams.length} Papers
                </span>
              </div>

              {schoolExams.length === 0 ? (
                <p style={{ color: '#64748b', fontStyle: 'italic' }}>No school exams matching current filter.</p>
              ) : (
                <div className="exam-cards-grid">
                        {schoolExams.map((exam) => (
                          <ExamCard
                            key={exam.id}
                            exam={exam}
                            isNational={exam.category === 'national'}
                            isSaved={savedExamIds.includes(String(exam.id))}
                            isCompleted={completedExamIds.includes(String(exam.id))}
                            onToggleSave={() => toggleSaveExam(exam.id)}
                            onToggleComplete={() => toggleCompleteExam(exam.id)}
                            onPreview={handleExamAccessRequest}
                            onDownload={handleExamAccessRequest}
                          />
                        ))}
                </div>
              )}
            </div>

            {/* NATIONAL EXAMS SECTION */}
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '1.5rem',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                  paddingBottom: '0.75rem',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      background: 'rgba(217, 119, 6, 0.2)',
                      border: '1px solid rgba(245, 158, 11, 0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#f59e0b',
                      flexShrink: 0,
                    }}
                  >
                    <Flag size={22} />
                  </div>
                  <div>
                    <h2 style={{ fontSize: 'clamp(1.2rem, 3vw, 1.5rem)', fontWeight: '800', margin: 0, color: '#ffffff' }}>
                      Ethiopian National Examinations (EUEE)
                    </h2>
                    <p style={{ fontSize: '0.85rem', color: '#94a3b8', margin: 0 }}>
                      Official Ministry of Education Grade 12 National 
                      University Entrance Exams (EUEE) for Higher Education Admission
                    </p>
                  </div>
                </div>
                <span
                  style={{
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    padding: '0.3rem 0.8rem',
                    borderRadius: '999px',
                    background: 'rgba(217, 119, 6, 0.2)',
                    color: '#fde047',
                    border: '1px solid rgba(245, 158, 11, 0.4)',
                  }}
                >
                  {nationalExams.length} Papers
                </span>
              </div>

              {nationalExams.length === 0 ? (
                <p style={{ color: '#64748b', fontStyle: 'italic' }}>No national exams matching current filter.</p>
              ) : (
                <div className="exam-cards-grid">
                  {nationalExams.map((exam) => (
                    <ExamCard
                      key={exam.id}
                      exam={exam}
                      isNational
                      isSaved={savedExamIds.includes(String(exam.id))}
                      isCompleted={completedExamIds.includes(String(exam.id))}
                      onToggleSave={() => toggleSaveExam(exam.id)}
                      onToggleComplete={() => toggleCompleteExam(exam.id)}
                      onPreview={handleExamAccessRequest}
                      onDownload={handleExamAccessRequest}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* SINGLE CATEGORY GRID VIEW */
          <div className="exam-cards-grid">
            {filteredExams.map((exam) => (
              <ExamCard
                key={exam.id}
                exam={exam}
                isNational={exam.category === 'national'}
                isSaved={savedExamIds.includes(String(exam.id))}
                isCompleted={completedExamIds.includes(String(exam.id))}
                onToggleSave={() => toggleSaveExam(exam.id)}
                onToggleComplete={() => toggleCompleteExam(exam.id)}
                onPreview={handleExamAccessRequest}
                onDownload={handleExamAccessRequest}
              />
            ))}
          </div>
        )}
      </section>

      {/* per-exam payment removed; exams are free to access */}

      {/* PDF PREVIEW MODAL WITH PRACTICE TIMER */}
      {previewFile && (
        <div
          className="exam-modal-backdrop"
          onClick={() => {
            setTimerRunning(false);
            setPreviewFile(null);
          }}
        >
          <div
            className="exam-modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '95vw',
              maxWidth: '1100px',
              height: '88vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: '14px',
              overflow: 'hidden',
              boxShadow: '0 20px 60px rgba(2,6,23,0.6)'
            }}
          >
            {/* Modal Header */}
            <div
              className="exam-modal-header"
              style={{
                padding: '0.85rem 1.25rem',
                background: '#1e293b',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden', minWidth: 0, flex: '1 1 220px' }}>
                <FileText size={20} style={{ color: '#818cf8', flexShrink: 0 }} />
                <h3 style={{ fontSize: '1.02rem', fontWeight: 700, margin: 0, color: '#f8fafc', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {previewFile.title}
                </h3>
              </div>

              {/* Built-in Exam Practice Timer */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: timerSecondsLeft === 0 ? 'rgba(239, 68, 68, 0.25)' : 'rgba(15, 23, 42, 0.72)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  borderRadius: '10px',
                  padding: '0.32rem 0.55rem',
                }}
              >
                <Clock size={14} style={{ color: timerRunning ? '#34d399' : '#fbbf24' }} />
                <strong style={{ fontSize: '0.86rem', color: '#f8fafc', fontVariantNumeric: 'tabular-nums', minWidth: '46px' }}>
                  {formatCountdown(timerSecondsLeft)}
                </strong>
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectTimerPreset(m)}
                    style={{
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.18rem 0.42rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: timerMinutes === m ? '#4f46e5' : 'rgba(255,255,255,0.08)',
                      color: '#e2e8f0',
                    }}
                  >
                    {m}m
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  title={timerRunning ? 'Pause practice timer' : 'Start practice timer'}
                  style={{
                    border: 'none',
                    borderRadius: '6px',
                    width: '26px',
                    height: '24px',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    background: timerRunning ? '#f59e0b' : '#10b981',
                    color: '#0f172a',
                  }}
                >
                  {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSecondsLeft(timerMinutes * 60);
                  }}
                  title="Reset timer"
                  style={{
                    border: 'none',
                    borderRadius: '6px',
                    width: '26px',
                    height: '24px',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    background: 'rgba(255,255,255,0.1)',
                    color: '#cbd5e1',
                  }}
                >
                  <RotateCw size={12} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => toggleCompleteExam(previewFile.id)}
                  style={{
                    padding: '0.4rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid rgba(52, 211, 153, 0.35)',
                    background: completedExamIds.includes(String(previewFile.id)) ? '#059669' : 'rgba(16, 185, 129, 0.14)',
                    color: '#ecfdf5',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <Check size={14} />
                  {completedExamIds.includes(String(previewFile.id)) ? 'Practiced' : 'Mark Done'}
                </button>
                {previewFile.fileUrl && (
                  <a
                    href={previewFile.fileUrl}
                    download
                    style={{
                      padding: '0.4rem 0.9rem',
                      borderRadius: '8px',
                      background: '#4f46e5',
                      color: 'white',
                      fontSize: '0.85rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                    }}
                  >
                    <Download size={14} /> <span className="exam-modal-download-text">Download PDF</span>
                  </a>
                )}
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setPreviewFile(null);
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.1)',
                    border: 'none',
                    color: '#f8fafc',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            
            {/* Modal Body / PDF Viewer */}
            <div style={{ flex: 1, background: '#0b1220', display: 'flex', minHeight: 0 }}>
              <div style={{ flex: 1, minHeight: 0 }}>
                <PDFViewer fileUrl={previewFile.fileUrl} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Single Exam Card Component
function ExamCard({ exam, isNational, isSaved, isCompleted, onToggleSave, onToggleComplete, onPreview }) {
  return (
    <div
      className="exam-card-anim"
      style={{
        background: isNational
          ? 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(45, 34, 18, 0.8) 100%)'
          : 'rgba(30, 41, 59, 0.65)',
        border: isCompleted
          ? '1px solid rgba(52, 211, 153, 0.5)'
          : isNational
            ? '1px solid rgba(245, 158, 11, 0.35)'
            : '1px solid rgba(255, 255, 255, 0.1)',
        borderRadius: '16px',
        padding: '1.4rem',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'transform 0.3s ease, box-shadow 0.3s ease',
        boxShadow: isNational
          ? '0 10px 25px -5px rgba(217, 119, 6, 0.15)'
          : '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
      }}
    >
      <div>
        {/* Card Top Badges */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.9rem' }}>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              padding: '0.25rem 0.65rem',
              borderRadius: '8px',
              background: isNational ? 'rgba(217, 119, 6, 0.25)' : 'rgba(99, 102, 241, 0.2)',
              color: isNational ? '#fde047' : '#a5b4fc',
              border: isNational ? '1px solid rgba(245, 158, 11, 0.4)' : '1px solid rgba(129, 140, 248, 0.3)',
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            {isNational ? <Flag size={12} /> : <Building2 size={12} />}
            {isNational ? 'National Exam' : 'School Exam'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={onToggleComplete}
              title={isCompleted ? 'Practiced' : 'Mark as practiced'}
              aria-label={isCompleted ? 'Mark exam as not practiced' : 'Mark exam as practiced'}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: isCompleted ? '1px solid #34d399' : '1px solid rgba(255,255,255,0.16)',
                background: isCompleted ? 'rgba(16, 185, 129, 0.25)' : 'rgba(15, 23, 42, 0.55)',
                color: isCompleted ? '#6ee7b7' : '#94a3b8',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <Check size={14} />
            </button>
            <button
              type="button"
              onClick={onToggleSave}
              title={isSaved ? 'Remove from saved' : 'Save exam'}
              aria-label={isSaved ? 'Remove exam bookmark' : 'Save exam'}
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                border: isSaved ? '1px solid #818cf8' : '1px solid rgba(255,255,255,0.16)',
                background: isSaved ? 'rgba(99, 102, 241, 0.35)' : 'rgba(15, 23, 42, 0.55)',
                color: isSaved ? '#e0e7ff' : '#94a3b8',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#94a3b8' }}>
            {exam.date}
          </span>
          {isCompleted && (
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6ee7b7' }}>
              ✓ Practiced
            </span>
          )}
        </div>

        {/* Title */}
        <h3
          style={{
            fontSize: '1.15rem',
            fontWeight: 800,
            lineHeight: 1.35,
            color: '#f8fafc',
            marginBottom: '0.5rem',
          }}
        >
          {exam.title}
        </h3>

        {/* Subject, Grade and City Tags */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          {exam.subject && (
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '0.15rem 0.5rem', borderRadius: '6px' }}>
              Subject: {exam.subject}
            </span>
          )}
          {exam.grade && (
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#a5b4fc', background: 'rgba(99, 102, 241, 0.12)', padding: '0.15rem 0.5rem', borderRadius: '6px' }}>
              Grade {exam.grade}
            </span>
          )}
          {exam.city && (
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#86efac', background: 'rgba(34, 197, 94, 0.1)', padding: '0.15rem 0.5rem', borderRadius: '6px' }}>
              {exam.city}
            </span>
          )}
        </div>

        {exam.description && (
          <p style={{ fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.5, marginBottom: '1.25rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {exam.description}
          </p>
        )}
      </div>

      <div className="exam-card-actions" style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem' }}>
        {exam.fileUrl ? (
          <>
            <button
              onClick={() => onPreview(exam)}
              style={{ flex: 1, padding: '0.65rem 0.9rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.2)', background: 'rgba(255, 255, 255, 0.08)', color: '#f8fafc', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
            >
              <Eye size={16} /> Preview
            </button>
            <a
              href={exam.fileUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              style={{ flex: 1, padding: '0.65rem 0.9rem', borderRadius: '10px', border: 'none', background: isNational ? 'linear-gradient(135deg, #d97706, #b45309)' : 'linear-gradient(135deg, #4f46e5, #3b82f6)', color: '#ffffff', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', textDecoration: 'none' }}
            >
              <Download size={16} /> Download
            </a>
          </>
        ) : (
          <button disabled style={{ width: '100%', padding: '0.65rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.1)', background: 'rgba(255, 255, 255, 0.05)', color: '#64748b', fontSize: '0.85rem', fontWeight: 600, cursor: 'not-allowed' }}>
            No Document Attached
          </button>
        )}
      </div>
    </div>
  );
}
