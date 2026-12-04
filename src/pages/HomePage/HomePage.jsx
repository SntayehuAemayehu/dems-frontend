import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from 'antd';
import {
    BookOutlined,
    VideoCameraOutlined,
    FileTextOutlined,
    ReadOutlined,
    UserOutlined,
    TeamOutlined,
    LaptopOutlined,
    SafetyOutlined,
    ArrowRightOutlined,
    CalendarOutlined,
    SolutionOutlined,
    TrophyOutlined,
    BellOutlined,
    StarFilled,
    ClockCircleOutlined,
    BookFilled,
    SearchOutlined,
    PlusOutlined,
    EnvironmentOutlined,
    ThunderboltOutlined,
    GlobalOutlined,
    RobotOutlined,
    CheckCircleFilled,
    MailOutlined
} from '@ant-design/icons';
import { useDarkMode } from '../../context/DarkModeContext';
import Footer from '../../components/Footer/Footer';
import api, { getMediaUrl } from '../../api/api';
import { FadeIn, RevealOnScroll, TiltCard } from '../../components/Motion/MotionPrimitives';

/* ------------------------------------------------------------------ */
/*  Small reusable pieces                                              */
/* ------------------------------------------------------------------ */

/** Counts up to `value` the first time it scrolls into view. */
const AnimatedNumber = ({ value = 0, suffix = '', duration = 1600 }) => {
    const ref = useRef(null);
    const [display, setDisplay] = useState(0);
    const started = useRef(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        let raf;
        const run = () => {
            const start = performance.now();
            const tick = now => {
                const t = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - t, 4);
                setDisplay(Math.round(value * eased));
                if (t < 1) raf = requestAnimationFrame(tick);
            };
            raf = requestAnimationFrame(tick);
        };
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting && !started.current) {
                    started.current = true;
                    run();
                }
            },
            { threshold: 0.3 }
        );
        observer.observe(el);
        return () => {
            observer.disconnect();
            if (raf) cancelAnimationFrame(raf);
        };
    }, [value, duration]);

    return <span ref={ref}>{display.toLocaleString()}{suffix}</span>;
};

/** Card with a cursor-following spotlight border/glow. */
const SpotlightCard = ({ children, className = '', style, onClick }) => {
    const handleMove = useCallback(e => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }, []);
    return (
        <div className={`pm-spot ${className}`} style={style} onMouseMove={handleMove} onClick={onClick}>
            <div className="pm-spot-inner">{children}</div>
        </div>
    );
};

const SectionHeader = ({ eyebrow, title, subtitle, align = 'center' }) => (
    <RevealOnScroll>
        <div className="pm-section-head" style={{ textAlign: align, marginInline: align === 'center' ? 'auto' : 0 }}>
            <span className="pm-eyebrow">{eyebrow}</span>
            <h2 className="pm-h2">{title}</h2>
            {subtitle && <p className="pm-lead">{subtitle}</p>}
        </div>
    </RevealOnScroll>
);

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

const HomePage = () => {
    const navigate = useNavigate();
    const { isDarkMode } = useDarkMode();
    const [statsAvailable, setStatsAvailable] = useState(false);
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalCourses: 0,
        totalTeachers: 0,
        totalExams: 0,
        totalEnrollments: 0,
        totalDepartments: 0,
        satisfactionRate: 98
    });
    const [testimonials, setTestimonials] = useState([]);
    const [latestNews, setLatestNews] = useState([]);
    const [departmentStats, setDepartmentStats] = useState([]);
    const [recentEnrollments, setRecentEnrollments] = useState([]);
    const [activeTestimonialIndex, setActiveTestimonialIndex] = useState(0);
    const testimonialTimerRef = useRef(null);
    const [faqSearch, setFaqSearch] = useState('');
    const [openFaq, setOpenFaq] = useState('1');

    const theme = isDarkMode
        ? {
              bg: '#05060d',
              surface: '#0a0c18',
              card: 'rgba(255,255,255,0.035)',
              cardSolid: '#0f1222',
              border: 'rgba(255,255,255,0.08)',
              borderStrong: 'rgba(255,255,255,0.16)',
              text: '#f5f5fa',
              muted: '#9aa0b8',
              primary: '#8b7dff',
              primaryDeep: '#5b4dff',
              accent: '#22d3ee',
              gold: '#e8c26b',
              glow: 'rgba(139,125,255,0.35)',
              grain: 0.06
          }
        : {
              bg: '#fbfaf7',
              surface: '#ffffff',
              card: 'rgba(255,255,255,0.8)',
              cardSolid: '#ffffff',
              border: 'rgba(15,23,42,0.08)',
              borderStrong: 'rgba(15,23,42,0.18)',
              text: '#0b1020',
              muted: '#5b6479',
              primary: '#4f46e5',
              primaryDeep: '#3730a3',
              accent: '#0891b2',
              gold: '#a87b1e',
              glow: 'rgba(79,70,229,0.22)',
              grain: 0.035
          };

    /* ---------------- data ---------------- */

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await api.get('/analytics/public/homepage-stats/');
                const data = response.data;
                if (data?.stats) {
                    setStats({
                        totalStudents: data.stats.totalStudents || 0,
                        totalCourses: data.stats.totalCourses || 0,
                        totalTeachers: data.stats.totalTeachers || 0,
                        totalExams: data.stats.totalExams || 0,
                        totalEnrollments: data.stats.totalEnrollments || 0,
                        totalDepartments: data.stats.totalDepartments || 0,
                        satisfactionRate: data.stats.satisfactionRate || 98
                    });
                    setStatsAvailable(true);
                }
                if (data?.testimonials) setTestimonials(data.testimonials);
                if (data?.departmentStats) setDepartmentStats(data.departmentStats);
                if (data?.recentEnrollments) setRecentEnrollments(data.recentEnrollments);
            } catch (error) {
                console.error('Could not load homepage statistics:', error);
            }
        };
        fetchStats();
    }, []);

    useEffect(() => {
        let active = true;
        api.get('/news/')
            .then(({ data }) => {
                const articles = (Array.isArray(data) ? data : data?.results || []).filter(
                    article =>
                        article.is_published ||
                        (article.scheduled_for && new Date(article.scheduled_for) <= new Date())
                );
                if (active) setLatestNews(articles.slice(0, 3));
            })
            .catch(error => {
                console.error('Could not load latest news:', error);
            });
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (testimonials.length > 1) {
            testimonialTimerRef.current = setInterval(() => {
                setActiveTestimonialIndex(prev => (prev + 1) % testimonials.length);
            }, 6000);
        }
        return () => {
            if (testimonialTimerRef.current) clearInterval(testimonialTimerRef.current);
        };
    }, [testimonials.length, activeTestimonialIndex]);

    const goTo = path => navigate(path);
    const openNewsPage = () => navigate('/news');
    const openNewsDetail = newsId => navigate(`/news/${newsId}`);

    /* ---------------- content ---------------- */

    const features = [
        { icon: <BookOutlined />, title: 'Interactive Courses', description: 'Well-structured subjects with semester-by-semester module tracking, so you always know where you stand.', color: '#8b7dff', wide: true },
        { icon: <ReadOutlined />, title: 'Smart E-Library', description: 'Curated notes, eBooks and verified reading lists, one tap away.', color: '#22d3ee' },
        { icon: <VideoCameraOutlined />, title: 'Live Virtual Classes', description: 'Face-to-face lectures with your professors through seamless live video.', color: '#c084fc' },
        { icon: <FileTextOutlined />, title: 'Secure Online Exams', description: 'Timed quizzes and major examinations protected by a robust anti-cheat framework.', color: '#fb923c' },
        { icon: <SolutionOutlined />, title: 'Instant Grade Reports', description: 'Transparent evaluation, visible the moment grades are finalized.', color: '#34d399' },
        { icon: <CalendarOutlined />, title: 'Smart Academic Calendar', description: 'Automated alerts for homework, tasks and exam dates. Never miss a deadline again.', color: '#f472b6', wide: true }
    ];

    const steps = [
        { number: '01', title: 'Register Profile', description: 'Sign up securely using your assigned university credentials.' },
        { number: '02', title: 'Enroll Modules', description: 'Select your registered department subjects and materials.' },
        { number: '03', title: 'Attend & Learn', description: 'Join live sessions, study modules, and submit assignments.' },
        { number: '04', title: 'Excel & Graduate', description: 'Pass assessments and track your cumulative GPA.' }
    ];

    const faqItems = [
        { key: '1', icon: <BookOutlined />, question: 'What is DEMS?', answer: 'DEMS is the official Distance Education Management System of Mekdela Amba University, bringing a world-class digital campus directly to your screen. It allows you to access courses, take exams, and manage your academic journey online.' },
        { key: '2', icon: <UserOutlined />, question: 'How do I recover my login credentials?', answer: 'Students can contact the university registrar or use the password recovery mechanism linked on the login screen. Click "Forgot Password" and follow the OTP verification steps.' },
        { key: '3', icon: <LaptopOutlined />, question: 'Can I use DEMS on my mobile phone?', answer: 'Yes! The platform is fully responsive and optimized for mobile devices, tablets, and desktop computers. You can access it directly through your mobile browser.' },
        { key: '4', icon: <SafetyOutlined />, question: 'How are online exams conducted?', answer: 'Exams take place during designated time windows under secure portal monitoring established by your department. Our AI proctoring system ensures fairness and academic integrity.' },
        { key: '5', icon: <ClockCircleOutlined />, question: 'What is the deadline for registration?', answer: 'Registration deadlines are set by the Registrar Office and displayed on your dashboard. Late registrations may incur penalties or require special approval.' },
        { key: '6', icon: <TrophyOutlined />, question: 'How do I view my grades and transcripts?', answer: 'Once your instructors finalize grades, you can view them instantly in the "Results" tab of your student dashboard. Official transcripts can be requested from the Registrar.' }
    ];

    const filteredFaq = faqItems.filter(item => {
        const q = faqSearch.trim().toLowerCase();
        return !q || item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });

    const marqueeWords = ['Live Classes', 'Secure Exams', 'AI Proctoring', 'E-Library', 'Instant Grades', 'Smart Calendar', 'Any Device', 'Real-time Analytics'];

    const heroStats = [
        { label: 'Students', value: stats.totalStudents },
        { label: 'Courses', value: stats.totalCourses },
        { label: 'Teachers', value: stats.totalTeachers },
        { label: 'Departments', value: stats.totalDepartments }
    ];

    const activeTestimonial = testimonials[activeTestimonialIndex] || null;

    /* ---------------- render ---------------- */

    return (
        <div
            className="pm-root"
            style={{
                '--bg': theme.bg,
                '--surface': theme.surface,
                '--card': theme.card,
                '--card-solid': theme.cardSolid,
                '--border': theme.border,
                '--border-strong': theme.borderStrong,
                '--text': theme.text,
                '--muted': theme.muted,
                '--primary': theme.primary,
                '--primary-deep': theme.primaryDeep,
                '--accent': theme.accent,
                '--gold': theme.gold,
                '--glow': theme.glow,
                '--grain': theme.grain
            }}
        >
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400;1,9..144,500&family=Inter:wght@400;500;600;700;800&display=swap');

                .pm-root { min-height:100vh; background:var(--bg); color:var(--text); font-family:'Inter',system-ui,sans-serif; overflow-x:hidden; position:relative; -webkit-font-smoothing:antialiased; }
                .pm-root *, .pm-root *::before, .pm-root *::after { box-sizing:border-box; }
                .pm-root::after { content:''; position:fixed; inset:0; pointer-events:none; z-index:60; opacity:var(--grain);
                    background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); mix-blend-mode:overlay; }

                .pm-container { max-width:1240px; margin:0 auto; padding:0 clamp(18px,4vw,32px); position:relative; z-index:2; }
                .pm-section { padding:clamp(64px,9vw,120px) 0; position:relative; }
                .pm-serif { font-family:'Fraunces',Georgia,serif; }

                .pm-eyebrow { display:inline-flex; align-items:center; gap:10px; font-size:12px; font-weight:700; letter-spacing:.18em; text-transform:uppercase; color:var(--gold); }
                .pm-eyebrow::before, .pm-eyebrow::after { content:''; width:28px; height:1px; background:linear-gradient(90deg,transparent,var(--gold)); }
                .pm-eyebrow::after { transform:scaleX(-1); }
                .pm-h2 { font-family:'Fraunces',Georgia,serif; font-weight:500; font-size:clamp(2rem,4.6vw,3.4rem); line-height:1.08; letter-spacing:-.025em; margin:18px 0 16px; color:var(--text); }
                .pm-lead { color:var(--muted); font-size:clamp(1rem,1.6vw,1.12rem); line-height:1.75; margin:0; }
                .pm-section-head { max-width:720px; margin-bottom:clamp(40px,6vw,72px); }

                .pm-grad-text { background:linear-gradient(100deg,var(--primary) 0%,var(--accent) 45%,var(--gold) 100%); background-size:200% auto; -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; animation:pmShine 8s linear infinite; font-style:italic; }
                @keyframes pmShine { to { background-position:200% center; } }

                /* announcement */
                .pm-announce { position:relative; z-index:3; display:flex; justify-content:center; align-items:center; gap:10px; padding:11px 20px; font-size:13px; font-weight:500; color:var(--muted); border-bottom:1px solid var(--border); background:linear-gradient(90deg,transparent,var(--glow),transparent); text-align:center; }
                .pm-announce b { color:var(--text); font-weight:600; }
                .pm-dot { width:8px; height:8px; border-radius:50%; background:#22c55e; box-shadow:0 0 0 0 rgba(34,197,94,.6); animation:pmPulse 2s infinite; flex:none; }
                @keyframes pmPulse { 70% { box-shadow:0 0 0 10px rgba(34,197,94,0); } 100% { box-shadow:0 0 0 0 rgba(34,197,94,0); } }

                /* hero */
                .pm-hero { position:relative; padding:clamp(56px,8vw,110px) 0 clamp(64px,8vw,100px); isolation:isolate; }
                .pm-aurora { position:absolute; inset:0; z-index:-1; overflow:hidden; }
                .pm-orb { position:absolute; border-radius:50%; filter:blur(90px); opacity:.55; animation:pmDrift 18s ease-in-out infinite alternate; }
                .pm-orb.a { width:560px; height:560px; background:var(--primary); top:-180px; left:-120px; }
                .pm-orb.b { width:480px; height:480px; background:var(--accent); top:40px; right:-140px; opacity:.32; animation-delay:-6s; }
                .pm-orb.c { width:380px; height:380px; background:var(--gold); bottom:-160px; left:38%; opacity:.18; animation-delay:-11s; }
                @keyframes pmDrift { to { transform:translate3d(60px,40px,0) scale(1.12); } }
                .pm-gridlines { position:absolute; inset:0; z-index:-1; opacity:.5;
                    background-image:linear-gradient(var(--border) 1px,transparent 1px),linear-gradient(90deg,var(--border) 1px,transparent 1px); background-size:64px 64px;
                    -webkit-mask-image:radial-gradient(ellipse 70% 60% at 50% 30%,#000 30%,transparent 75%); mask-image:radial-gradient(ellipse 70% 60% at 50% 30%,#000 30%,transparent 75%); }

                .pm-hero-grid { display:grid; grid-template-columns:1.15fr .85fr; gap:clamp(32px,5vw,72px); align-items:center; }
                .pm-pill { display:inline-flex; align-items:center; gap:10px; padding:7px 16px 7px 8px; border-radius:999px; border:1px solid var(--border-strong); background:var(--card); backdrop-filter:blur(14px); font-size:13px; font-weight:500; color:var(--muted); margin-bottom:28px; }
                .pm-pill span.tag { background:linear-gradient(135deg,var(--primary),var(--primary-deep)); color:#fff; padding:3px 10px; border-radius:999px; font-size:11px; font-weight:700; letter-spacing:.06em; }
                .pm-h1 { font-family:'Fraunces',Georgia,serif; font-weight:500; font-size:clamp(2.6rem,6.2vw,5.4rem); line-height:1.02; letter-spacing:-.035em; margin:0 0 26px; color:var(--text); }
                .pm-hero-sub { color:var(--muted); font-size:clamp(1.02rem,1.7vw,1.2rem); line-height:1.8; max-width:560px; margin:0 0 38px; }

                .pm-btn { position:relative; display:inline-flex; align-items:center; justify-content:center; gap:10px; padding:16px 30px; border-radius:14px; font-weight:600; font-size:15px; cursor:pointer; border:1px solid transparent; transition:transform .3s cubic-bezier(.2,.8,.2,1), box-shadow .3s, background .3s, border-color .3s; font-family:inherit; text-decoration:none; }
                .pm-btn-primary { color:#fff; background:linear-gradient(135deg,var(--primary) 0%,var(--primary-deep) 100%); box-shadow:0 12px 32px -10px var(--glow), inset 0 1px 0 rgba(255,255,255,.25); overflow:hidden; }
                .pm-btn-primary::after { content:''; position:absolute; top:0; left:-120%; width:60%; height:100%; background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent); transform:skewX(-20deg); transition:left .7s; }
                .pm-btn-primary:hover { transform:translateY(-3px); box-shadow:0 20px 44px -12px var(--glow), inset 0 1px 0 rgba(255,255,255,.3); }
                .pm-btn-primary:hover::after { left:140%; }
                .pm-btn-ghost { color:var(--text); background:var(--card); border-color:var(--border-strong); backdrop-filter:blur(12px); }
                .pm-btn-ghost:hover { transform:translateY(-3px); border-color:var(--primary); background:var(--glow); }
                .pm-btn .arr { transition:transform .3s; }
                .pm-btn:hover .arr { transform:translateX(5px); }

                .pm-hero-stats { display:flex; flex-wrap:wrap; gap:clamp(20px,3.5vw,44px); margin-top:52px; padding-top:30px; border-top:1px solid var(--border); }
                .pm-hero-stat .v { font-family:'Fraunces',serif; font-size:clamp(1.8rem,3vw,2.5rem); font-weight:500; line-height:1; color:var(--text); letter-spacing:-.02em; }
                .pm-hero-stat .l { font-size:12px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin-top:8px; font-weight:600; }

                /* portal card */
                .pm-portal-wrap { position:relative; }
                .pm-portal-wrap::before { content:''; position:absolute; inset:-30px; background:radial-gradient(circle,var(--glow),transparent 65%); filter:blur(30px); z-index:-1; }
                .pm-portal { position:relative; border-radius:28px; padding:clamp(20px,3vw,30px); background:linear-gradient(160deg,var(--card),transparent); border:1px solid var(--border-strong); backdrop-filter:blur(24px); box-shadow:0 40px 80px -30px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.12); overflow:hidden; }
                .pm-portal::before { content:''; position:absolute; top:0; left:12%; right:12%; height:1px; background:linear-gradient(90deg,transparent,var(--gold),transparent); }
                .pm-logo-box { width:64px; height:64px; border-radius:18px; display:grid; place-items:center; background:#fff; box-shadow:0 10px 30px -8px var(--glow); flex:none; }
                .pm-portal-row { display:flex; align-items:center; gap:16px; padding:14px 16px; border-radius:16px; border:1px solid var(--border); background:var(--card); margin-top:12px; transition:transform .3s, border-color .3s; }
                .pm-portal-row:hover { transform:translateX(6px); border-color:var(--primary); }
                .pm-ico { width:44px; height:44px; border-radius:13px; display:grid; place-items:center; font-size:19px; flex:none; }
                .pm-chip { position:absolute; display:flex; align-items:center; gap:10px; padding:10px 16px; border-radius:14px; background:var(--card-solid); border:1px solid var(--border-strong); box-shadow:0 20px 40px -16px rgba(0,0,0,.45); font-size:12px; font-weight:600; color:var(--text); animation:pmFloat 6s ease-in-out infinite; z-index:3; }
                .pm-chip small { display:block; color:var(--muted); font-weight:500; font-size:11px; }
                .pm-chip.one { top:-22px; right:-14px; }
                .pm-chip.two { bottom:-24px; left:-18px; animation-delay:-3s; }
                @keyframes pmFloat { 50% { transform:translateY(-10px); } }

                /* marquee */
                .pm-marquee { overflow:hidden; border-block:1px solid var(--border); background:var(--surface); padding:22px 0; -webkit-mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent); mask-image:linear-gradient(90deg,transparent,#000 10%,#000 90%,transparent); }
                .pm-track { display:flex; width:max-content; animation:pmScroll 38s linear infinite; }
                .pm-marquee:hover .pm-track { animation-play-state:paused; }
                .pm-track span { display:flex; align-items:center; gap:28px; padding-right:28px; font-family:'Fraunces',serif; font-style:italic; font-size:clamp(1.2rem,2.4vw,1.7rem); color:var(--muted); white-space:nowrap; }
                .pm-track span i { width:6px; height:6px; border-radius:50%; background:var(--gold); display:inline-block; }
                @keyframes pmScroll { to { transform:translateX(-50%); } }

                /* stats band */
                .pm-stats { display:grid; grid-template-columns:repeat(4,1fr); border:1px solid var(--border); border-radius:28px; overflow:hidden; background:var(--card); backdrop-filter:blur(16px); }
                .pm-stat { padding:clamp(28px,4vw,48px) 24px; text-align:center; position:relative; transition:background .4s; }
                .pm-stat + .pm-stat { border-left:1px solid var(--border); }
                .pm-stat:hover { background:var(--glow); }
                .pm-stat .n { font-family:'Fraunces',serif; font-weight:500; font-size:clamp(2.2rem,4.5vw,3.8rem); line-height:1; letter-spacing:-.03em; background:linear-gradient(180deg,var(--text),var(--muted)); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; }
                .pm-stat .t { margin-top:12px; font-size:12px; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); font-weight:600; }
                .pm-satis { margin-top:22px; display:flex; align-items:center; justify-content:center; gap:10px; color:var(--muted); font-size:14px; }

                /* spotlight cards */
                .pm-spot { --mx:50%; --my:50%; position:relative; border-radius:24px; padding:1px; background:var(--border); height:100%; transition:transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .45s; }
                .pm-spot::before { content:''; position:absolute; inset:0; border-radius:inherit; opacity:0; transition:opacity .4s; background:radial-gradient(360px circle at var(--mx) var(--my),var(--primary),transparent 60%); }
                .pm-spot:hover { transform:translateY(-6px); box-shadow:0 30px 60px -30px var(--glow); }
                .pm-spot:hover::before { opacity:1; }
                .pm-spot-inner { position:relative; height:100%; border-radius:23px; background:var(--card-solid); padding:clamp(24px,3vw,34px); overflow:hidden; }
                .pm-spot-inner::after { content:''; position:absolute; inset:0; pointer-events:none; background:radial-gradient(260px circle at var(--mx) var(--my),var(--glow),transparent 70%); opacity:0; transition:opacity .4s; }
                .pm-spot:hover .pm-spot-inner::after { opacity:.55; }

                .pm-bento { display:grid; grid-template-columns:repeat(3,1fr); gap:20px; }
                .pm-bento .wide { grid-column:span 2; }
                .pm-feat-ico { width:58px; height:58px; border-radius:17px; display:grid; place-items:center; font-size:25px; margin-bottom:26px; position:relative; }
                .pm-feat-title { font-family:'Fraunces',serif; font-size:1.45rem; font-weight:500; letter-spacing:-.015em; margin:0 0 10px; color:var(--text); }
                .pm-feat-desc { color:var(--muted); line-height:1.75; margin:0; font-size:15px; }
                .pm-feat-num { position:absolute; top:22px; right:26px; font-family:'Fraunces',serif; font-size:13px; color:var(--muted); opacity:.6; letter-spacing:.1em; }

                /* enrollments */
                .pm-enroll-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:16px; }
                .pm-enroll { display:flex; align-items:center; gap:14px; padding:18px 20px; border-radius:18px; border:1px solid var(--border); background:var(--card); backdrop-filter:blur(14px); transition:transform .3s, border-color .3s; }
                .pm-enroll:hover { transform:translateY(-4px); border-color:var(--primary); }
                .pm-avatar { width:46px; height:46px; border-radius:50%; display:grid; place-items:center; font-weight:700; color:#fff; flex:none; background:linear-gradient(135deg,var(--primary),var(--accent)); font-size:17px; }

                /* departments */
                .pm-dept-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:20px; }
                .pm-code { font-size:11px; font-weight:700; letter-spacing:.12em; padding:5px 11px; border-radius:999px; border:1px solid var(--border-strong); color:var(--gold); }
                .pm-dept-metrics { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:22px; padding-top:20px; border-top:1px solid var(--border); }
                .pm-dept-metrics .v { font-family:'Fraunces',serif; font-size:1.7rem; font-weight:500; line-height:1; }
                .pm-dept-metrics .l { font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); margin-top:6px; font-weight:600; }

                /* steps */
                .pm-steps { display:grid; grid-template-columns:repeat(4,1fr); gap:24px; position:relative; }
                .pm-steps::before { content:''; position:absolute; top:34px; left:8%; right:8%; height:1px; background:repeating-linear-gradient(90deg,var(--border-strong) 0 6px,transparent 6px 14px); }
                .pm-step { position:relative; text-align:left; }
                .pm-step-badge { position:relative; width:68px; height:68px; border-radius:50%; display:grid; place-items:center; background:var(--bg); border:1px solid var(--border-strong); font-family:'Fraunces',serif; font-size:1.4rem; color:var(--gold); margin-bottom:26px; transition:all .4s; }
                .pm-step-badge::after { content:''; position:absolute; inset:-7px; border-radius:50%; border:1px dashed var(--border); transition:transform 1.2s; }
                .pm-step:hover .pm-step-badge { background:linear-gradient(135deg,var(--primary),var(--primary-deep)); color:#fff; border-color:transparent; box-shadow:0 14px 34px -10px var(--glow); }
                .pm-step:hover .pm-step-badge::after { transform:rotate(180deg); }
                .pm-step h4 { font-family:'Fraunces',serif; font-size:1.3rem; font-weight:500; margin:0 0 8px; color:var(--text); }
                .pm-step p { color:var(--muted); line-height:1.7; margin:0; font-size:15px; }

                /* testimonials */
                .pm-quote-wrap { display:grid; grid-template-columns:1.3fr .7fr; gap:24px; align-items:stretch; }
                .pm-quote { position:relative; border-radius:30px; padding:clamp(28px,5vw,60px); background:linear-gradient(150deg,var(--card-solid),var(--surface)); border:1px solid var(--border-strong); overflow:hidden; min-height:340px; display:flex; flex-direction:column; justify-content:space-between; }
                .pm-quote::before { content:'\\201C'; position:absolute; top:-30px; left:28px; font-family:'Fraunces',serif; font-size:16rem; line-height:1; color:var(--primary); opacity:.12; pointer-events:none; }
                .pm-quote-text { position:relative; font-family:'Fraunces',serif; font-style:italic; font-weight:400; font-size:clamp(1.25rem,2.4vw,1.85rem); line-height:1.5; letter-spacing:-.01em; color:var(--text); margin:20px 0 32px; animation:pmFade .7s ease; }
                @keyframes pmFade { from { opacity:0; transform:translateY(12px); } to { opacity:1; transform:none; } }
                .pm-quote-list { display:flex; flex-direction:column; gap:12px; }
                .pm-quote-item { text-align:left; display:flex; align-items:center; gap:14px; padding:16px 18px; border-radius:18px; border:1px solid var(--border); background:var(--card); cursor:pointer; color:var(--text); font-family:inherit; transition:all .3s; }
                .pm-quote-item:hover { border-color:var(--border-strong); transform:translateX(4px); }
                .pm-quote-item.active { border-color:var(--primary); background:var(--glow); }
                .pm-progress { height:2px; background:var(--border); border-radius:2px; overflow:hidden; margin-top:28px; }
                .pm-progress i { display:block; height:100%; background:linear-gradient(90deg,var(--primary),var(--gold)); animation:pmBar 6s linear; }
                @keyframes pmBar { from { width:0; } to { width:100%; } }

                /* FAQ */
                .pm-faq-wrap { max-width:880px; margin:0 auto; }
                .pm-faq-item { border:1px solid var(--border); border-radius:20px; background:var(--card); backdrop-filter:blur(14px); margin-bottom:12px; overflow:hidden; transition:border-color .3s, box-shadow .3s; }
                .pm-faq-item.open { border-color:var(--primary); box-shadow:0 20px 50px -30px var(--glow); }
                .pm-faq-q { width:100%; display:flex; align-items:center; gap:16px; padding:22px 26px; background:none; border:none; color:var(--text); font-family:inherit; font-size:16px; font-weight:600; cursor:pointer; text-align:left; }
                .pm-faq-q .ic { color:var(--primary); font-size:18px; }
                .pm-faq-q .pl { margin-left:auto; width:32px; height:32px; border-radius:50%; border:1px solid var(--border-strong); display:grid; place-items:center; font-size:12px; transition:transform .4s, background .3s; flex:none; color:var(--muted); }
                .pm-faq-item.open .pl { transform:rotate(135deg); background:var(--primary); color:#fff; border-color:transparent; }
                .pm-faq-a { display:grid; grid-template-rows:0fr; transition:grid-template-rows .45s cubic-bezier(.2,.8,.2,1); }
                .pm-faq-item.open .pm-faq-a { grid-template-rows:1fr; }
                .pm-faq-a > div { overflow:hidden; }
                .pm-faq-a p { margin:0; padding:0 26px 26px 68px; color:var(--muted); line-height:1.8; font-size:15px; }
                .pm-faq-search.ant-input-affix-wrapper { max-width:520px; border-radius:16px; padding:12px 18px; background:var(--card); border:1px solid var(--border-strong); box-shadow:none; }
                .pm-faq-search input { background:transparent !important; color:var(--text) !important; }
                .pm-faq-search input::placeholder { color:var(--muted); }
                .pm-faq-search.ant-input-affix-wrapper:hover, .pm-faq-search.ant-input-affix-wrapper-focused { border-color:var(--primary); }

                /* CTA */
                .pm-cta { position:relative; border-radius:36px; padding:clamp(48px,8vw,100px) clamp(24px,6vw,80px); text-align:center; overflow:hidden; isolation:isolate; border:1px solid var(--border-strong); background:linear-gradient(135deg,#14113a 0%,#2a1f7a 50%,#0d2a3a 100%); color:#fff; }
                .pm-cta::before { content:''; position:absolute; inset:0; z-index:-1; background:radial-gradient(600px circle at 20% 0%,rgba(139,125,255,.5),transparent 60%),radial-gradient(500px circle at 90% 100%,rgba(34,211,238,.35),transparent 60%); }
                .pm-cta h2 { font-family:'Fraunces',serif; font-weight:500; font-size:clamp(2rem,5vw,3.6rem); line-height:1.08; letter-spacing:-.03em; margin:18px auto 20px; max-width:760px; color:#fff; }
                .pm-cta p { color:rgba(255,255,255,.72); font-size:clamp(1rem,1.7vw,1.15rem); line-height:1.7; max-width:620px; margin:0 auto 38px; }
                .pm-cta-feats { display:flex; flex-wrap:wrap; justify-content:center; gap:14px; margin-top:44px; }
                .pm-cta-feat { display:flex; align-items:center; gap:12px; padding:14px 22px; border-radius:16px; background:rgba(255,255,255,.07); border:1px solid rgba(255,255,255,.14); backdrop-filter:blur(14px); text-align:left; }
                .pm-cta-feat b { display:block; font-size:15px; color:#fff; }
                .pm-cta-feat small { color:rgba(255,255,255,.62); font-size:12.5px; }
                .pm-btn-light { background:#fff; color:#14113a; box-shadow:0 14px 34px -12px rgba(255,255,255,.4); }
                .pm-btn-light:hover { transform:translateY(-3px); box-shadow:0 22px 44px -12px rgba(255,255,255,.5); }
                .pm-btn-outline-light { color:#fff; border-color:rgba(255,255,255,.35); background:rgba(255,255,255,.06); }
                .pm-btn-outline-light:hover { transform:translateY(-3px); background:rgba(255,255,255,.14); }

                /* news */
                .pm-news-head { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap; margin-bottom:44px; }
                .pm-news-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:24px; }
                .pm-news-card { display:flex; flex-direction:column; height:100%; border-radius:24px; overflow:hidden; border:1px solid var(--border); background:var(--card-solid); transition:transform .45s cubic-bezier(.2,.8,.2,1), box-shadow .45s, border-color .3s; }
                .pm-news-card:hover { transform:translateY(-8px); border-color:var(--border-strong); box-shadow:0 34px 60px -30px var(--glow); }
                .pm-news-media { height:210px; overflow:hidden; position:relative; background:var(--surface); }
                .pm-news-media img, .pm-news-media video { width:100%; height:100%; object-fit:cover; display:block; transition:transform .8s cubic-bezier(.2,.8,.2,1); }
                .pm-news-card:hover .pm-news-media img { transform:scale(1.07); }
                .pm-news-ph { height:100%; display:grid; place-items:center; font-family:'Fraunces',serif; font-style:italic; font-size:2.4rem; color:var(--primary); background:radial-gradient(circle at 30% 20%,var(--glow),transparent 70%); }
                .pm-news-body { padding:26px; display:flex; flex-direction:column; flex:1; }
                .pm-cat { align-self:flex-start; font-size:11px; font-weight:700; letter-spacing:.12em; text-transform:uppercase; color:var(--gold); border:1px solid var(--border-strong); padding:4px 12px; border-radius:999px; }
                .pm-news-title { font-family:'Fraunces',serif; font-size:1.35rem; font-weight:500; line-height:1.25; margin:16px 0 10px; color:var(--text); letter-spacing:-.01em; }
                .pm-news-sum { color:var(--muted); line-height:1.7; font-size:14.5px; margin:0 0 20px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
                .pm-news-foot { margin-top:auto; display:flex; justify-content:space-between; align-items:center; font-size:13px; color:var(--muted); }
                .pm-link { background:none; border:none; padding:0; cursor:pointer; color:var(--primary); font-weight:700; font-size:14px; font-family:inherit; display:inline-flex; align-items:center; gap:8px; }
                .pm-link .arr { transition:transform .3s; }
                .pm-link:hover .arr { transform:translateX(5px); }
                .pm-empty { text-align:center; padding:56px 24px; border:1px dashed var(--border-strong); border-radius:24px; color:var(--muted); }

                /* map */
                .pm-map { position:relative; border-radius:30px; overflow:hidden; border:1px solid var(--border-strong); box-shadow:0 40px 80px -40px rgba(0,0,0,.5); }
                .pm-map iframe { display:block; width:100%; height:420px; border:0; filter:${isDarkMode ? 'invert(.92) hue-rotate(180deg) saturate(.7) brightness(.95)' : 'saturate(.85)'}; }
                .pm-map-tag { position:absolute; left:20px; bottom:20px; display:flex; align-items:center; gap:12px; padding:14px 20px; border-radius:16px; background:var(--card-solid); border:1px solid var(--border-strong); box-shadow:0 20px 40px -16px rgba(0,0,0,.5); }

                /* responsive */
                @media (max-width:1024px) {
                    .pm-hero-grid { grid-template-columns:1fr; }
                    .pm-bento { grid-template-columns:repeat(2,1fr); }
                    .pm-bento .wide { grid-column:span 2; }
                    .pm-steps { grid-template-columns:repeat(2,1fr); row-gap:44px; }
                    .pm-steps::before { display:none; }
                    .pm-quote-wrap { grid-template-columns:1fr; }
                    .pm-quote-list { flex-direction:row; overflow-x:auto; padding-bottom:6px; }
                    .pm-quote-item { min-width:240px; }
                    .pm-chip.one { right:8px; } .pm-chip.two { left:8px; }
                }
                @media (max-width:720px) {
                    .pm-stats { grid-template-columns:repeat(2,1fr); }
                    .pm-stat:nth-child(3) { border-left:none; }
                    .pm-stat:nth-child(n+3) { border-top:1px solid var(--border); }
                    .pm-bento { grid-template-columns:1fr; }
                    .pm-bento .wide { grid-column:span 1; }
                    .pm-steps { grid-template-columns:1fr; }
                    .pm-faq-a p { padding-left:26px; }
                    .pm-faq-q { padding:18px 18px; font-size:15px; }
                    .pm-btn { width:100%; }
                    .pm-chip { display:none; }
                    .pm-map iframe { height:320px; }
                }
                @media (prefers-reduced-motion:reduce) {
                    .pm-root *, .pm-root *::before, .pm-root *::after { animation:none !important; transition:none !important; }
                }
            `}</style>

            {/* ANNOUNCEMENT */}
            <div className="pm-announce">
                <span className="pm-dot" />
                <BellOutlined />
                <span>
                    <b>Mekdela Amba University</b> Distance Education Portal. The 2026 Academic Session is live.
                </span>
            </div>

            {/* HERO */}
            <section className="pm-hero">
                <div className="pm-aurora">
                    <div className="pm-orb a" />
                    <div className="pm-orb b" />
                    <div className="pm-orb c" />
                </div>
                <div className="pm-gridlines" />
                <div className="pm-container">
                    <div className="pm-hero-grid">
                        <div>
                            <FadeIn>
                                <div className="pm-pill">
                                    <span className="tag">NEW</span>
                                    AI proctoring &amp; real-time analytics
                                </div>
                                <h1 className="pm-h1">
                                    Welcome to the <span className="pm-grad-text">DEMS</span> of Mekdela Amba University.
                                </h1>
                            </FadeIn>
                            <FadeIn delay={0.1}>
                                <p className="pm-hero-sub">
                                    Access your courses, study materials, online classes and examinations through one
                                    beautifully crafted learning platform. Built with AI-powered tools, secure proctoring,
                                    and real-time analytics for the modern scholar.
                                </p>
                            </FadeIn>
                            <FadeIn delay={0.2}>
                                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                                    <button type="button" className="pm-btn pm-btn-primary" onClick={() => goTo('/register')}>
                                        Get Started <ArrowRightOutlined className="arr" />
                                    </button>
                                    <button type="button" className="pm-btn pm-btn-ghost" onClick={() => goTo('/courses')}>
                                        Browse Courses
                                    </button>
                                </div>
                            </FadeIn>
                            <FadeIn delay={0.3}>
                                <div className="pm-hero-stats">
                                    {heroStats.map(stat => (
                                        <div className="pm-hero-stat" key={stat.label}>
                                            <div className="v">
                                                <AnimatedNumber value={stat.value} />
                                            </div>
                                            <div className="l">{stat.label}</div>
                                        </div>
                                    ))}
                                </div>
                            </FadeIn>
                        </div>

                        <FadeIn delay={0.2}>
                            <div className="pm-portal-wrap">
                                <div className="pm-chip one">
                                    <span className="pm-ico" style={{ width: 34, height: 34, fontSize: 15, background: 'rgba(34,197,94,.15)', color: '#22c55e' }}>
                                        <CheckCircleFilled />
                                    </span>
                                    <div>
                                        Exam submitted
                                        <small>Graded instantly</small>
                                    </div>
                                </div>
                                <div className="pm-chip two">
                                    <span className="pm-ico" style={{ width: 34, height: 34, fontSize: 15, background: 'rgba(251,191,36,.15)', color: '#fbbf24' }}>
                                        <StarFilled />
                                    </span>
                                    <div>
                                        {stats.satisfactionRate}% satisfaction
                                        <small>Student rated</small>
                                    </div>
                                </div>
                                <TiltCard intensity={10}>
                                    <div className="pm-portal">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 22 }}>
                                            <div className="pm-logo-box">
                                                <img src="/Mekdela_Amba_University_logo.jpg" alt="Mekdela Amba University logo" style={{ width: 46, height: 46, objectFit: 'contain' }} />
                                            </div>
                                            <div>
                                                <div className="pm-serif" style={{ fontSize: 22, fontWeight: 500, color: 'var(--text)', lineHeight: 1.1 }}>
                                                    Student Portal Hub
                                                </div>
                                                <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>Mekdela Amba University</div>
                                            </div>
                                        </div>
                                        <div style={{ height: 1, background: 'var(--border)' }} />
                                        {[
                                            { icon: <BookOutlined />, title: 'Enrolled Courses', desc: 'Active semester subjects', color: '#8b7dff' },
                                            { icon: <VideoCameraOutlined />, title: 'Live Classrooms', desc: 'Join online sessions instantly', color: '#c084fc' },
                                            { icon: <FileTextOutlined />, title: 'Online Assessments', desc: 'Quizzes & final tests ready', color: '#fb923c' }
                                        ].map(el => (
                                            <div className="pm-portal-row" key={el.title}>
                                                <div className="pm-ico" style={{ background: `${el.color}22`, color: el.color }}>
                                                    {el.icon}
                                                </div>
                                                <div>
                                                    <strong style={{ display: 'block', color: 'var(--text)', fontSize: 15 }}>{el.title}</strong>
                                                    <span style={{ color: 'var(--muted)', fontSize: 13 }}>{el.desc}</span>
                                                </div>
                                                <ArrowRightOutlined style={{ marginLeft: 'auto', color: 'var(--muted)', fontSize: 13 }} />
                                            </div>
                                        ))}
                                    </div>
                                </TiltCard>
                            </div>
                        </FadeIn>
                    </div>
                </div>
            </section>

            {/* MARQUEE */}
            <div className="pm-marquee" aria-hidden="true">
                <div className="pm-track">
                    {[0, 1].map(k => (
                        <span key={k}>
                            {marqueeWords.map(w => (
                                <React.Fragment key={w + k}>
                                    {w} <i />
                                </React.Fragment>
                            ))}
                        </span>
                    ))}
                </div>
            </div>

            {/* LIVE STATS */}
            {statsAvailable && (
                <section className="pm-section" style={{ paddingBottom: 0 }}>
                    <div className="pm-container">
                        <RevealOnScroll>
                            <div className="pm-stats">
                                {[
                                    { title: 'Enrolled Scholars', value: stats.totalStudents },
                                    { title: 'Active Courses', value: stats.totalCourses },
                                    { title: 'Expert Professors', value: stats.totalTeachers },
                                    { title: 'Exams Completed', value: stats.totalExams }
                                ].map(item => (
                                    <div className="pm-stat" key={item.title}>
                                        <div className="n">
                                            <AnimatedNumber value={item.value} />
                                        </div>
                                        <div className="t">{item.title}</div>
                                    </div>
                                ))}
                            </div>
                            <div className="pm-satis">
                                <StarFilled style={{ color: '#fbbf24' }} />
                                <span>
                                    <b style={{ color: 'var(--text)' }}>{stats.satisfactionRate}%</b> student satisfaction across all programmes
                                </span>
                            </div>
                        </RevealOnScroll>
                    </div>
                </section>
            )}

            {/* FEATURES */}
            <section id="features" className="pm-section">
                <div className="pm-container">
                    <SectionHeader
                        eyebrow="Powerful Capabilities"
                        title={<>Engineered for <span className="pm-grad-text">academic excellence</span></>}
                        subtitle="Tools designed to make distance learning intuitive, efficient, and deeply engaging."
                    />
                    <div className="pm-bento">
                        {features.map((feature, index) => (
                            <RevealOnScroll key={feature.title} delay={0.06 * (index % 3)}>
                                <div className={feature.wide ? 'wide' : ''} style={{ height: '100%' }}>
                                    <SpotlightCard>
                                        <span className="pm-feat-num">{String(index + 1).padStart(2, '0')}</span>
                                        <div
                                            className="pm-feat-ico"
                                            style={{
                                                background: `linear-gradient(135deg, ${feature.color}33, ${feature.color}0d)`,
                                                color: feature.color,
                                                border: `1px solid ${feature.color}44`
                                            }}
                                        >
                                            {feature.icon}
                                        </div>
                                        <h3 className="pm-feat-title">{feature.title}</h3>
                                        <p className="pm-feat-desc">{feature.description}</p>
                                    </SpotlightCard>
                                </div>
                            </RevealOnScroll>
                        ))}
                    </div>
                </div>
            </section>

            {/* RECENT ENROLLMENTS */}
            {recentEnrollments.length > 0 && (
                <section className="pm-section" style={{ paddingTop: 0 }}>
                    <div className="pm-container">
                        <SectionHeader eyebrow="Live Activity" title="Recent enrollments" subtitle="Scholars joining courses right now." />
                        <div className="pm-enroll-grid">
                            {recentEnrollments.map((enrollment, index) => (
                                <RevealOnScroll key={index} delay={0.05 * (index % 4)}>
                                    <div className="pm-enroll">
                                        <div className="pm-avatar">{enrollment.student_name?.charAt(0) || 'S'}</div>
                                        <div style={{ minWidth: 0 }}>
                                            <strong style={{ display: 'block', color: 'var(--text)', fontSize: 15 }}>{enrollment.student_name}</strong>
                                            <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 2 }}>
                                                enrolled in <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{enrollment.course_code}</span>
                                            </div>
                                            <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 6, opacity: 0.8 }}>
                                                <ClockCircleOutlined /> {enrollment.date}
                                            </div>
                                        </div>
                                    </div>
                                </RevealOnScroll>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* DEPARTMENTS */}
            {departmentStats.length > 0 && (
                <section className="pm-section" style={{ background: 'var(--surface)', borderBlock: '1px solid var(--border)' }}>
                    <div className="pm-container">
                        <SectionHeader
                            eyebrow="Academic Departments"
                            title={<>Where every discipline <span className="pm-grad-text">finds its home</span></>}
                            subtitle="Explore our departments and their real-time statistics."
                        />
                        <div className="pm-dept-grid">
                            {departmentStats.map((dept, index) => (
                                <RevealOnScroll key={index} delay={0.08 * (index % 3)}>
                                    <SpotlightCard>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                                            <h3 className="pm-feat-title" style={{ margin: 0 }}>{dept.name}</h3>
                                            <span className="pm-code">{dept.code}</span>
                                        </div>
                                        <p style={{ color: 'var(--muted)', fontSize: 14, margin: '12px 0 0' }}>
                                            <strong style={{ color: 'var(--text)' }}>Head:</strong> {dept.head_name}
                                        </p>
                                        <div className="pm-dept-metrics">
                                            <div>
                                                <div className="v" style={{ color: 'var(--primary)' }}>{dept.student_count}</div>
                                                <div className="l">Students</div>
                                            </div>
                                            <div>
                                                <div className="v" style={{ color: '#c084fc' }}>{dept.teacher_count}</div>
                                                <div className="l">Teachers</div>
                                            </div>
                                            <div>
                                                <div className="v" style={{ color: 'var(--accent)' }}>{dept.course_count}</div>
                                                <div className="l">Courses</div>
                                            </div>
                                        </div>
                                    </SpotlightCard>
                                </RevealOnScroll>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* HOW IT WORKS */}
            <section className="pm-section">
                <div className="pm-container">
                    <SectionHeader
                        eyebrow="Simple Onboarding"
                        title={<>Your journey in <span className="pm-grad-text">four steps</span></>}
                        subtitle="From registration to graduation, here is how DEMS guides you."
                    />
                    <div className="pm-steps">
                        {steps.map((step, index) => (
                            <RevealOnScroll key={step.number} delay={0.1 * index}>
                                <div className="pm-step">
                                    <div className="pm-step-badge">{step.number}</div>
                                    <h4>{step.title}</h4>
                                    <p>{step.description}</p>
                                </div>
                            </RevealOnScroll>
                        ))}
                    </div>
                </div>
            </section>

            {/* TESTIMONIALS */}
            {activeTestimonial && (
                <section className="pm-section" style={{ background: 'var(--surface)', borderBlock: '1px solid var(--border)' }}>
                    <div className="pm-container">
                        <SectionHeader
                            eyebrow="Community Voices"
                            title={<>Trusted by <span className="pm-grad-text">scholars &amp; faculty</span></>}
                            subtitle="Real feedback from students and instructors using DEMS."
                        />
                        <RevealOnScroll>
                            <div className="pm-quote-wrap">
                                <div className="pm-quote">
                                    <div key={activeTestimonialIndex}>
                                        <div style={{ display: 'flex', gap: 4, position: 'relative' }}>
                                            {[...Array(activeTestimonial.rating || 5)].map((_, i) => (
                                                <StarFilled key={i} style={{ color: '#fbbf24', fontSize: 16 }} />
                                            ))}
                                        </div>
                                        <p className="pm-quote-text">{activeTestimonial.content}</p>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, position: 'relative' }}>
                                            <div className="pm-avatar" style={{ width: 54, height: 54, background: activeTestimonial.color || undefined }}>
                                                {activeTestimonial.avatar || activeTestimonial.name?.charAt(0) || 'U'}
                                            </div>
                                            <div>
                                                <strong style={{ display: 'block', color: 'var(--text)', fontSize: 16 }}>{activeTestimonial.name}</strong>
                                                <span style={{ color: 'var(--muted)', fontSize: 13 }}>{activeTestimonial.role}</span>
                                                {activeTestimonial.type === 'teacher' && activeTestimonial.qualification && (
                                                    <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2 }}>{activeTestimonial.qualification}</div>
                                                )}
                                            </div>
                                            <span className="pm-cat" style={{ marginLeft: 'auto' }}>
                                                {activeTestimonial.type === 'teacher' ? 'Faculty' : 'Student'}
                                            </span>
                                        </div>
                                    </div>
                                    {testimonials.length > 1 && (
                                        <div className="pm-progress">
                                            <i key={activeTestimonialIndex} />
                                        </div>
                                    )}
                                </div>

                                {testimonials.length > 1 && (
                                    <div className="pm-quote-list">
                                        {testimonials.map((t, i) => (
                                            <button
                                                type="button"
                                                key={i}
                                                className={`pm-quote-item ${i === activeTestimonialIndex ? 'active' : ''}`}
                                                onClick={() => setActiveTestimonialIndex(i)}
                                            >
                                                <div className="pm-avatar" style={{ width: 42, height: 42, fontSize: 15, background: t.color || undefined }}>
                                                    {t.avatar || t.name?.charAt(0) || 'U'}
                                                </div>
                                                <div style={{ minWidth: 0 }}>
                                                    <strong style={{ display: 'block', fontSize: 14 }}>{t.name}</strong>
                                                    <span style={{ color: 'var(--muted)', fontSize: 12 }}>{t.role}</span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </RevealOnScroll>
                    </div>
                </section>
            )}

            {/* FAQ */}
            <section id="faq" className="pm-section">
                <div className="pm-container">
                    <SectionHeader eyebrow="Support Center" title="Frequently asked questions" subtitle="Everything you need to know about navigating the portal." />
                    <div className="pm-faq-wrap">
                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 36 }}>
                            <Input
                                className="pm-faq-search"
                                size="large"
                                placeholder="Search for a question..."
                                prefix={<SearchOutlined style={{ color: 'var(--muted)' }} />}
                                value={faqSearch}
                                onChange={e => setFaqSearch(e.target.value)}
                                allowClear
                                style={{ width: '100%' }}
                            />
                        </div>

                        {filteredFaq.length ? (
                            filteredFaq.map(item => {
                                const isOpen = openFaq === item.key;
                                return (
                                    <div key={item.key} className={`pm-faq-item ${isOpen ? 'open' : ''}`}>
                                        <button
                                            type="button"
                                            className="pm-faq-q"
                                            aria-expanded={isOpen}
                                            onClick={() => setOpenFaq(isOpen ? null : item.key)}
                                        >
                                            <span className="ic">{item.icon}</span>
                                            {item.question}
                                            <span className="pl"><PlusOutlined /></span>
                                        </button>
                                        <div className="pm-faq-a">
                                            <div>
                                                <p>{item.answer}</p>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="pm-empty">No questions match your search.</div>
                        )}

                        <div style={{ marginTop: 40, textAlign: 'center', padding: 'clamp(26px,4vw,40px)', borderRadius: 24, border: '1px solid var(--border-strong)', background: 'linear-gradient(150deg,var(--glow),transparent)' }}>
                            <h4 className="pm-serif" style={{ fontSize: '1.6rem', fontWeight: 500, margin: 0, color: 'var(--text)' }}>Still have questions?</h4>
                            <p style={{ color: 'var(--muted)', margin: '10px 0 22px' }}>
                                Can't find the answer you're looking for? Our friendly team is happy to help.
                            </p>
                            <button type="button" className="pm-btn pm-btn-primary" style={{ display: 'inline-flex' }} onClick={() => (window.location.href = 'mailto:sntualex@gmail.com')}>
                                <MailOutlined /> Contact Support
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section style={{ padding: '0 0 clamp(64px,9vw,120px)' }}>
                <div className="pm-container">
                    <RevealOnScroll>
                        <div className="pm-cta">
                            <span className="pm-eyebrow" style={{ color: '#e8c26b' }}>Next-Gen Learning Platform</span>
                            <h2>
                                Experience the future of <span style={{ fontStyle: 'italic', color: '#a5b4fc' }}>digital education</span>
                            </h2>
                            <p>DEMS combines cutting-edge AI, seamless live classrooms, and secure digital exams to bring the university directly to you.</p>
                            <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
                                <button type="button" className="pm-btn pm-btn-light" onClick={() => goTo('/register')}>
                                    Start Learning <ArrowRightOutlined className="arr" />
                                </button>
                                <button type="button" className="pm-btn pm-btn-outline-light" onClick={() => goTo('/courses')}>
                                    Explore Courses
                                </button>
                            </div>
                            <div className="pm-cta-feats">
                                {[
                                    { icon: <RobotOutlined />, title: 'AI-Powered', desc: 'Smart proctoring and insights' },
                                    { icon: <GlobalOutlined />, title: 'Anywhere Access', desc: 'Learn from any device' },
                                    { icon: <ThunderboltOutlined />, title: 'Instant Results', desc: 'Real-time grading and feedback' }
                                ].map(item => (
                                    <div className="pm-cta-feat" key={item.title}>
                                        <span style={{ fontSize: 24, color: '#e8c26b' }}>{item.icon}</span>
                                        <div>
                                            <b>{item.title}</b>
                                            <small>{item.desc}</small>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </RevealOnScroll>
                </div>
            </section>

            {/* NEWS */}
            <section className="pm-section" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
                <div className="pm-container">
                    <RevealOnScroll>
                        <div className="pm-news-head">
                            <div>
                                <span className="pm-eyebrow">From the DEMS Community</span>
                                <h2 className="pm-h2" style={{ marginBottom: 10 }}>Latest news</h2>
                                <p className="pm-lead" style={{ fontSize: 16 }}>Announcements, updates, and stories shared by our team.</p>
                            </div>
                            <button type="button" className="pm-link" onClick={openNewsPage}>
                                View all news <ArrowRightOutlined className="arr" />
                            </button>
                        </div>
                    </RevealOnScroll>

                    {latestNews.length ? (
                        <div className="pm-news-grid">
                            {latestNews.map((article, index) => (
                                <RevealOnScroll key={article.id} delay={0.08 * index}>
                                    <article className="pm-news-card">
                                        <div className="pm-news-media">
                                            {article.video ? (
                                                <video
                                                    src={getMediaUrl(article.video)}
                                                    controls
                                                    playsInline
                                                    preload="metadata"
                                                    aria-label={`Play video for ${article.title}`}
                                                />
                                            ) : article.image ? (
                                                <img alt="" src={getMediaUrl(article.image)} />
                                            ) : (
                                                <div className="pm-news-ph">DEMS</div>
                                            )}
                                        </div>
                                        <div className="pm-news-body">
                                            <span className="pm-cat">{article.category || 'News'}</span>
                                            <h3 className="pm-news-title">{article.title}</h3>
                                            <p className="pm-news-sum">{article.summary}</p>
                                            <div className="pm-news-foot">
                                                <span>{new Date(article.created_at).toLocaleDateString()}</span>
                                                <button type="button" className="pm-link" onClick={() => openNewsDetail(article.id)}>
                                                    View Detail <ArrowRightOutlined className="arr" />
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                </RevealOnScroll>
                            ))}
                        </div>
                    ) : (
                        <div className="pm-empty">News and announcements will appear here.</div>
                    )}
                </div>
            </section>

            {/* FIND US */}
            <section className="pm-section">
                <div className="pm-container">
                    <SectionHeader
                        eyebrow="Our Location"
                        title="Find us"
                        subtitle="Mekdela Amba University main campus, Tulu Awuliya."
                    />
                    <RevealOnScroll>
                        <div className="pm-map">
                            <iframe
                                title="Mekdela Amba University main campus"
                                src={`https://maps.google.com/maps?q=${encodeURIComponent('10.9854535,39.2631819')}&z=15&output=embed`}
                                loading="lazy"
                            />
                            <div className="pm-map-tag">
                                <span className="pm-ico" style={{ width: 40, height: 40, background: 'var(--glow)', color: 'var(--primary)' }}>
                                    <EnvironmentOutlined />
                                </span>
                                <div>
                                    <strong style={{ display: 'block', color: 'var(--text)', fontSize: 14 }}>Main Campus</strong>
                                    <span style={{ color: 'var(--muted)', fontSize: 12 }}>Tulu Awuliya</span>
                                </div>
                            </div>
                        </div>
                        <p style={{ marginTop: 22, textAlign: 'center' }}>
                            <Link to="/contact" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                                See both campuses <ArrowRightOutlined />
                            </Link>
                        </p>
                    </RevealOnScroll>
                </div>
            </section>

            <Footer />
        </div>
    );
};

export default HomePage;