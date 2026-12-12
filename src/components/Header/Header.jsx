import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Menu,
  X,
  User,
  LogOut,
  BookOpen,
  Home,
  Sun,
  Moon,
  LogIn,
  UserPlus,
  Video,
  FileText,
  LayoutDashboard,
  ChevronDown,
  Info,
  ClipboardList,
  CreditCard,
  Shield,
  Newspaper,
  ArrowRight
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import NotificationBell from '../common/NotificationBell';
import { useDarkMode } from '../../context/DarkModeContext';
import { getMediaUrl } from '../../api/api';

const Header = ({ isDarkMode: propDarkMode, toggleDarkMode: propToggleDarkMode }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const darkModeContext = useDarkMode();

  const isDarkMode = propDarkMode !== undefined ? propDarkMode : darkModeContext.isDarkMode;
  const toggleDarkMode = propToggleDarkMode || darkModeContext.toggleDarkMode || (() => {});

  const role = user?.role?.toUpperCase();

  const dashboardPaths = {
    STUDENT: '/dashboard',
    TEACHER: '/teacher/dashboard',
    ADMIN: '/admin/dashboard',
    FINANCE: '/finance/dashboard',
    REGISTRAR: '/registrar/dashboard',
    DEPT_HEAD: '/dept/dashboard',
  };
  const dashboardPath = dashboardPaths[role] || '/dashboard';

  const publicLinks = [
    { name: 'Home', path: '/', icon: <Home size={16} /> },
    { name: 'About', path: '/terms-and-policy', icon: <Info size={16} /> },
  ];

  const getRoleLinks = () => {
    if (!isAuthenticated) return [];
    switch (role) {
      case 'STUDENT':
        return [
          { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
          { name: 'My Courses', path: '/courses', icon: <BookOpen size={18} /> },
          { name: 'Exams', path: '/exams', icon: <FileText size={18} /> },
          { name: 'Results', path: '/assignment-results', icon: <ClipboardList size={18} /> },
          { name: 'Live Classes', path: '/live-classes', icon: <Video size={18} /> },
          { name: 'Payments', path: '/payments', icon: <CreditCard size={18} /> },
        ];
      case 'TEACHER':
        return [
          { name: 'Dashboard', path: '/teacher/dashboard', icon: <LayoutDashboard size={18} /> },
          { name: 'My Courses', path: '/teacher/courses', icon: <BookOpen size={18} /> },
          { name: 'Exams', path: '/teacher/exams', icon: <FileText size={18} /> },
        ];
      case 'ADMIN':
        return [
          { name: 'Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard size={18} /> },
          { name: 'Proctoring', path: '/admin/proctoring-review', icon: <Shield size={18} /> },
        ];
      case 'FINANCE':
        return [{ name: 'Dashboard', path: '/finance/dashboard', icon: <LayoutDashboard size={18} /> }];
      case 'REGISTRAR':
        return [{ name: 'Dashboard', path: '/registrar/dashboard', icon: <LayoutDashboard size={18} /> }];
      case 'DEPT_HEAD':
        return [{ name: 'Dashboard', path: '/dept/dashboard', icon: <LayoutDashboard size={18} /> }];
      default:
        return [{ name: 'Dashboard', path: dashboardPath, icon: <LayoutDashboard size={18} /> }];
    }
  };
  const roleLinks = getRoleLinks();

  const theme = isDarkMode
    ? {
        bar: 'rgba(5, 6, 13, 0.72)',
        barSolid: '#0a0c18',
        panel: '#0b0d1a',
        card: 'rgba(255,255,255,0.04)',
        border: 'rgba(255,255,255,0.09)',
        borderStrong: 'rgba(255,255,255,0.18)',
        text: '#f5f5fa',
        muted: '#9aa0b8',
        primary: '#8b7dff',
        primaryDeep: '#5b4dff',
        accent: '#22d3ee',
        gold: '#e8c26b',
        glow: 'rgba(139,125,255,0.28)',
      }
    : {
        bar: 'rgba(251, 250, 247, 0.74)',
        barSolid: '#ffffff',
        panel: '#ffffff',
        card: 'rgba(15,23,42,0.03)',
        border: 'rgba(15,23,42,0.09)',
        borderStrong: 'rgba(15,23,42,0.18)',
        text: '#0b1020',
        muted: '#5b6479',
        primary: '#4f46e5',
        primaryDeep: '#3730a3',
        accent: '#0891b2',
        gold: '#a87b1e',
        glow: 'rgba(79,70,229,0.16)',
      };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 16);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setIsProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  // Close profile dropdown when clicking outside
  useEffect(() => {
    if (!isProfileOpen) return undefined;
    const handleClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isProfileOpen]);

  // Lock page scroll while the mobile menu is open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = isMenuOpen ? 'hidden' : previous;
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isMenuOpen]);

  const handleLogout = () => {
    setIsMenuOpen(false);
    setIsProfileOpen(false);
    dispatch(logout());
    navigate('/login');
  };

  const closeMobileMenu = () => setIsMenuOpen(false);

  const getInitials = () => {
    const name = user?.full_name || user?.username || 'User';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  };

  const profileImage = user?.profile_picture ? getMediaUrl(user.profile_picture) : null;

  const handleThemeToggle = () => {
    toggleDarkMode();
    setIsSpinning(true);
    setTimeout(() => setIsSpinning(false), 700);
  };

  const Avatar = ({ size = 38, fontSize = 13 }) => (
    <span className="mh-avatar" style={{ width: size, height: size, fontSize }}>
      {getInitials()}
      {profileImage && (
        <img
          src={profileImage}
          alt="Profile"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
    </span>
  );

  return (
    <div
      style={{
        display: 'contents',
        '--bar': theme.bar,
        '--bar-solid': theme.barSolid,
        '--panel': theme.panel,
        '--card': theme.card,
        '--border': theme.border,
        '--border-strong': theme.borderStrong,
        '--text': theme.text,
        '--muted': theme.muted,
        '--primary': theme.primary,
        '--primary-deep': theme.primaryDeep,
        '--accent': theme.accent,
        '--gold': theme.gold,
        '--glow': theme.glow,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;1,9..144,400&family=Inter:wght@400;500;600;700;800&display=swap');

        .mh-header { position:fixed; top:0; left:0; right:0; z-index:1000; height:76px; padding:0 clamp(16px,3vw,32px); background:var(--bar); backdrop-filter:blur(22px) saturate(1.6); -webkit-backdrop-filter:blur(22px) saturate(1.6); border-bottom:0; font-family:'Inter',system-ui,sans-serif; transition:height .4s cubic-bezier(.2,.8,.2,1), box-shadow .4s, background .4s; }
        .mh-header.scrolled { height:68px; background:var(--bar-solid); color:var(--text); box-shadow:0 18px 40px -22px rgba(0,0,0,.45); }
        .mh-header::before { content:''; position:absolute; left:0; right:0; top:0; height:1px; background:linear-gradient(90deg,transparent,var(--gold),transparent); opacity:.7; }
        .mh-progress { position:absolute; left:0; bottom:-1px; height:2px; background:linear-gradient(90deg,var(--primary),var(--accent),var(--gold)); transition:width .12s linear; border-radius:0 2px 2px 0; box-shadow:0 0 12px var(--glow); }
        .mh-inner { max-width:1440px; height:100%; margin:0 auto; display:flex; align-items:center; gap:20px; }

        /* brand */
        .mh-brand { display:flex; align-items:center; gap:13px; text-decoration:none; flex-shrink:0; }
        .mh-logo { position:relative; width:46px; height:46px; border-radius:15px; background:#fff; display:grid; place-items:center; box-shadow:0 0 0 1px var(--border-strong), 0 10px 24px -10px var(--glow); transition:transform .5s cubic-bezier(.2,.8,.2,1), box-shadow .4s; }
        .mh-logo::after { content:''; position:absolute; inset:-4px; border-radius:18px; border:1px solid transparent; background:linear-gradient(135deg,var(--gold),transparent 50%,var(--primary)) border-box; -webkit-mask:linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0); mask:linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0); opacity:.6; }
        .mh-brand:hover .mh-logo { transform:rotate(-6deg) scale(1.06); }
        .mh-logo img { width:36px; height:36px; object-fit:contain; border-radius:10px; }
        .mh-title { color:var(--text); font-size:13.5px; font-weight:800; letter-spacing:.16em; line-height:1.15; text-transform:uppercase; }
        .mh-sub { font-family:'Fraunces',Georgia,serif; font-style:italic; color:var(--gold); font-size:13.5px; margin-top:3px; letter-spacing:.01em; }

        /* nav */
        .mh-nav { flex:1; display:flex; justify-content:center; align-items:center; gap:6px; }
        .mh-link { position:relative; display:flex; align-items:center; gap:8px; padding:10px 18px; border-radius:999px; text-decoration:none; font-size:14px; font-weight:600; color:var(--muted); transition:color .3s, background .3s, transform .3s; }
        .mh-link:hover { color:var(--text); background:var(--card); transform:translateY(-1px); }
        .mh-link.active { color:var(--text); background:linear-gradient(180deg,var(--glow),transparent); box-shadow:inset 0 0 0 1px var(--border-strong); }
        .mh-link.active::after { content:''; position:absolute; left:50%; bottom:3px; width:18px; height:2px; transform:translateX(-50%); border-radius:2px; background:linear-gradient(90deg,var(--gold),var(--accent)); }
        .mh-link svg { transition:transform .3s; }
        .mh-link:hover svg { transform:scale(1.15) rotate(-6deg); }

        /* actions */
        .mh-actions { display:flex; align-items:center; gap:10px; margin-left:auto; }
        .mh-desktop { display:flex; align-items:center; gap:10px; }
        .mh-icon-btn { position:relative; width:42px; height:42px; border-radius:50%; border:1px solid var(--border-strong); background:var(--card); color:var(--text); display:grid; place-items:center; cursor:pointer; text-decoration:none; transition:transform .35s cubic-bezier(.2,.8,.2,1), border-color .3s, box-shadow .3s, background .3s; overflow:hidden; }
        .mh-icon-btn:hover { transform:translateY(-2px); border-color:var(--primary); box-shadow:0 12px 26px -12px var(--glow); background:var(--glow); }
        .mh-icon-btn.spin svg { animation:mhSpin .7s cubic-bezier(.2,.8,.2,1); }
        @keyframes mhSpin { from { transform:rotate(-120deg) scale(.4); opacity:0; } to { transform:none; opacity:1; } }

        .mh-btn { position:relative; overflow:hidden; display:inline-flex; align-items:center; gap:9px; padding:11px 20px; border-radius:999px; font-size:14px; font-weight:600; text-decoration:none; font-family:inherit; cursor:pointer; border:1px solid transparent; transition:transform .3s cubic-bezier(.2,.8,.2,1), box-shadow .3s, background .3s, border-color .3s; }
        .mh-btn-ghost { color:var(--text); background:transparent; border-color:var(--border-strong); }
        .mh-btn-ghost:hover { background:var(--card); border-color:var(--primary); transform:translateY(-2px); }
        .mh-btn-primary { color:#fff; background:linear-gradient(135deg,var(--primary),var(--primary-deep)); box-shadow:0 12px 28px -10px var(--glow), inset 0 1px 0 rgba(255,255,255,.28); }
        .mh-btn-primary::after { content:''; position:absolute; top:0; left:-120%; width:60%; height:100%; background:linear-gradient(100deg,transparent,rgba(255,255,255,.4),transparent); transform:skewX(-20deg); transition:left .7s; }
        .mh-btn-primary:hover { transform:translateY(-2px); box-shadow:0 18px 34px -10px var(--glow), inset 0 1px 0 rgba(255,255,255,.35); }
        .mh-btn-primary:hover::after { left:140%; }

        /* profile */
        .mh-profile { position:relative; }
        .mh-profile-btn { display:flex; align-items:center; gap:10px; padding:5px 14px 5px 5px; border:1px solid var(--border-strong); background:var(--card); border-radius:999px; cursor:pointer; font-family:inherit; transition:border-color .3s, box-shadow .3s, transform .3s; }
        .mh-profile-btn:hover { border-color:var(--primary); box-shadow:0 12px 26px -14px var(--glow); transform:translateY(-1px); }
        .mh-avatar { position:relative; display:grid; place-items:center; border-radius:50%; overflow:hidden; color:#fff; font-weight:700; flex:none; background:linear-gradient(135deg,var(--primary),var(--accent)); box-shadow:0 0 0 2px var(--bar-solid), 0 0 0 3px var(--gold); }
        .mh-avatar img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
        .mh-name { color:var(--text); font-size:13px; font-weight:600; max-width:110px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .mh-dropdown { position:absolute; top:calc(100% + 14px); right:0; width:268px; background:var(--panel); border:1px solid var(--border-strong); border-radius:20px; padding:10px; box-shadow:0 34px 70px -24px rgba(0,0,0,.55); z-index:1001; animation:mhDrop .28s cubic-bezier(.16,1,.3,1); transform-origin:top right; }
        .mh-dropdown::before { content:''; position:absolute; top:0; left:18%; right:18%; height:1px; background:linear-gradient(90deg,transparent,var(--gold),transparent); }
        @keyframes mhDrop { from { opacity:0; transform:translateY(-10px) scale(.96); } to { opacity:1; transform:none; } }
        .mh-dd-head { display:flex; align-items:center; gap:12px; padding:14px; margin-bottom:6px; border-radius:14px; background:linear-gradient(150deg,var(--glow),transparent); }
        .mh-role { display:inline-block; margin-top:5px; font-size:10px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--gold); border:1px solid var(--border-strong); padding:3px 10px; border-radius:999px; }
        .mh-dd-item { display:flex; align-items:center; gap:12px; width:100%; padding:12px 14px; border-radius:12px; text-decoration:none; color:var(--text); font-size:13.5px; font-weight:500; background:transparent; border:none; cursor:pointer; font-family:inherit; text-align:left; transition:background .25s, transform .25s, color .25s; }
        .mh-dd-item:hover { background:var(--card); transform:translateX(4px); color:var(--primary); }
        .mh-dd-item.danger { color:#ef4444; font-weight:600; }
        .mh-dd-item.danger:hover { background:rgba(239,68,68,.1); color:#ef4444; }
        .mh-dd-sep { height:1px; background:var(--border); margin:6px 4px; }

        .mh-burger { display:none; }

        /* mobile menu */
        .mh-mobile { position:fixed; top:76px; left:0; right:0; bottom:0; z-index:999; overflow-y:auto; background:var(--panel); padding:22px clamp(16px,4vw,28px) 40px; border-top:1px solid var(--border); font-family:'Inter',system-ui,sans-serif; animation:mhSlide .35s cubic-bezier(.16,1,.3,1); }
        .mh-mobile::before { content:''; position:absolute; inset:0 0 auto 0; height:260px; background:radial-gradient(420px circle at 80% 0%,var(--glow),transparent 70%); pointer-events:none; }
        @keyframes mhSlide { from { opacity:0; transform:translateY(-14px); } to { opacity:1; transform:none; } }
        .mh-m-user { position:relative; display:flex; align-items:center; gap:14px; padding:16px; border-radius:20px; background:var(--card); border:1px solid var(--border-strong); margin-bottom:22px; }
        .mh-m-label { position:relative; color:var(--gold); font-size:11px; font-weight:700; letter-spacing:.2em; text-transform:uppercase; margin:18px 8px 10px; }
        .mh-m-link { position:relative; display:flex; align-items:center; gap:14px; padding:15px 18px; border-radius:16px; text-decoration:none; font-size:15.5px; font-weight:600; color:var(--text); border:1px solid transparent; transition:background .25s, transform .25s, border-color .25s; animation:mhItem .5s cubic-bezier(.16,1,.3,1) backwards; background:none; width:100%; cursor:pointer; font-family:inherit; text-align:left; }
        .mh-m-link:hover { background:var(--card); transform:translateX(4px); }
        .mh-m-link.active { background:linear-gradient(90deg,var(--glow),transparent); border-color:var(--border-strong); color:var(--primary); }
        .mh-m-link .go { margin-left:auto; opacity:.4; }
        @keyframes mhItem { from { opacity:0; transform:translateX(-14px); } to { opacity:1; transform:none; } }
        .mh-m-cta { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:14px; position:relative; }
        .mh-m-cta .mh-btn { justify-content:center; padding:15px 18px; border-radius:16px; }

        .mh-mobile-auth-link { display:none; }
        @media (max-width:860px) {
          .mh-nav, .mh-desktop { display:none !important; }
          .mh-inner { gap:4px; }
          .mh-nav { display:flex !important; flex:1; justify-content:space-around; gap:0; min-width:0; }
          .mh-link { gap:0; padding:8px 3px; font-size:clamp(10px,3.2vw,12px); }
          .mh-link svg { display:none; }
          .mh-mobile-auth-link { display:flex; }
          .mh-actions { gap:4px; margin-left:0; }
          .mh-icon-btn { width:36px; height:36px; }
          .mh-burger { display:grid; }
          .mh-burger-guest { display:none !important; }
          .mh-hide-mobile { display:none !important; }
          .mh-header, .mh-header.scrolled { height:68px; }
          .mh-mobile { top:68px; }
        }
        @media (min-width:861px) { .mh-mobile { display:none !important; } }
        @media (prefers-reduced-motion:reduce) { .mh-header *, .mh-mobile * { animation:none !important; transition:none !important; } }
      `}</style>

      <header className={`mh-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="mh-inner">
          {/* Brand */}
          <Link to="/" onClick={closeMobileMenu} className="mh-brand">
            <span className="mh-logo">
              <img src="/Mekdela_Amba_University_logo.jpg" alt="Mekdela Amba University" />
            </span>
            <span className="mh-hide-mobile">
              <div className="mh-title">Mekdela Amba University</div>
              <div className="mh-sub">Distance Education Portal</div>
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav className="mh-nav" aria-label="Primary">
            {publicLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === '/'}
                className={({ isActive }) => `mh-link ${isActive ? 'active' : ''}`}
              >
                {link.icon}
                {link.name}
              </NavLink>
            ))}
            {!isAuthenticated && (
              <>
                <Link to="/login" className="mh-link mh-mobile-auth-link">Login</Link>
                <Link to="/register" className="mh-link mh-mobile-auth-link">Register</Link>
              </>
            )}
          </nav>

          {/* Actions */}
          <div className="mh-actions">
            {isAuthenticated && (
              <div className="mh-desktop">
                <NotificationBell />
                {role !== 'ADMIN' && (
                  <Link to="/news" aria-label="News" title="News" className="mh-icon-btn">
                    <Newspaper size={17} />
                  </Link>
                )}
              </div>
            )}

            <div className="mh-desktop">
              {isAuthenticated ? (
                <div className="mh-profile" ref={profileRef}>
                  <button
                    type="button"
                    className="mh-profile-btn"
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    aria-expanded={isProfileOpen}
                    aria-haspopup="menu"
                  >
                    <Avatar size={36} />
                    <span className="mh-name">{user?.full_name?.split(' ')[0] || 'Account'}</span>
                    <ChevronDown
                      size={15}
                      color={theme.muted}
                      style={{
                        transform: isProfileOpen ? 'rotate(180deg)' : 'rotate(0)',
                        transition: 'transform 0.3s ease',
                      }}
                    />
                  </button>

                  {isProfileOpen && (
                    <div className="mh-dropdown" role="menu">
                      <div className="mh-dd-head">
                        <Avatar size={44} fontSize={15} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ color: theme.text, fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {user?.full_name || 'User'}
                          </div>
                          <span className="mh-role">{role?.replace('_', ' ') || 'Scholar'}</span>
                        </div>
                      </div>
                      <Link to="/profile" onClick={() => setIsProfileOpen(false)} className="mh-dd-item" role="menuitem">
                        <User size={17} /> My Profile
                      </Link>
                      <Link to={dashboardPath} onClick={() => setIsProfileOpen(false)} className="mh-dd-item" role="menuitem">
                        <LayoutDashboard size={17} /> Dashboard Hub
                      </Link>
                      <div className="mh-dd-sep" />
                      <button type="button" onClick={handleLogout} className="mh-dd-item danger" role="menuitem">
                        <LogOut size={17} /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <Link to="/login" className="mh-btn mh-btn-ghost">
                    <LogIn size={16} /> Login
                  </Link>
                  <Link to="/register" className="mh-btn mh-btn-primary">
                    <UserPlus size={16} /> Register
                  </Link>
                </>
              )}
            </div>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={handleThemeToggle}
              title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle dark mode"
              className={`mh-icon-btn ${isSpinning ? 'spin' : ''}`}
            >
              {isDarkMode ? <Sun size={18} color={theme.gold} /> : <Moon size={18} color={theme.primary} />}
            </button>

            {/* Mobile burger */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className={`mh-icon-btn mh-burger ${!isAuthenticated ? 'mh-burger-guest' : ''}`}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <div className="mh-progress" style={{ width: `${progress}%` }} />
      </header>

      {/* Mobile menu (kept outside the header so it can overlay the page) */}
      {isMenuOpen && (
        <div className="mh-mobile">
          {isAuthenticated && (
            <div className="mh-m-user">
              <Avatar size={52} fontSize={16} />
              <div style={{ minWidth: 0 }}>
                <div style={{ color: theme.text, fontSize: 16, fontWeight: 700 }}>{user?.full_name || 'User'}</div>
                <span className="mh-role">{role?.replace('_', ' ') || 'Scholar'}</span>
              </div>
            </div>
          )}

          <div className="mh-m-label">Navigation</div>
          {publicLinks.map((link, i) => (
            <NavLink
              key={link.path}
              to={link.path}
              end={link.path === '/'}
              onClick={closeMobileMenu}
              className={({ isActive }) => `mh-m-link ${isActive ? 'active' : ''}`}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              {link.icon}
              {link.name}
              <ArrowRight size={16} className="go" />
            </NavLink>
          ))}

          {!isAuthenticated && (
            <div className="mh-m-cta">
              <Link to="/login" onClick={closeMobileMenu} className="mh-btn mh-btn-ghost">
                <LogIn size={17} /> Login
              </Link>
              <Link to="/register" onClick={closeMobileMenu} className="mh-btn mh-btn-primary">
                <UserPlus size={17} /> Register
              </Link>
            </div>
          )}

          {isAuthenticated && (
            <>
              <div className="mh-m-label">Portal Workspace</div>
              {roleLinks.map((link, i) => (
                <NavLink
                  key={link.name}
                  to={link.path}
                  onClick={closeMobileMenu}
                  className={({ isActive }) => `mh-m-link ${isActive ? 'active' : ''}`}
                  style={{ animationDelay: `${(i + 2) * 50}ms` }}
                >
                  {link.icon}
                  {link.name}
                  <ArrowRight size={16} className="go" />
                </NavLink>
              ))}
              <NavLink
                to="/profile"
                onClick={closeMobileMenu}
                className={({ isActive }) => `mh-m-link ${isActive ? 'active' : ''}`}
              >
                <User size={18} />
                My Profile
                <ArrowRight size={16} className="go" />
              </NavLink>
              {role !== 'ADMIN' && (
                <NavLink
                  to="/news"
                  onClick={closeMobileMenu}
                  className={({ isActive }) => `mh-m-link ${isActive ? 'active' : ''}`}
                >
                  <Newspaper size={18} />
                  News
                  <ArrowRight size={16} className="go" />
                </NavLink>
              )}

              <div className="mh-dd-sep" style={{ margin: '18px 4px' }} />

              <button
                type="button"
                onClick={handleLogout}
                className="mh-m-link"
                style={{ background: 'rgba(239,68,68,.09)', color: '#ef4444', justifyContent: 'flex-start' }}
              >
                <LogOut size={19} />
                Sign Out
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Header;