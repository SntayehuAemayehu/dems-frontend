import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { message } from 'antd';
import {
  FacebookOutlined,
  YoutubeOutlined,
  LinkedinOutlined,
  MailOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  ArrowUpOutlined,
  ArrowRightOutlined,
  BookOutlined,
  HomeOutlined,
  ReadOutlined,
  FileTextOutlined,
  VideoCameraOutlined,
  UserOutlined,
  QuestionCircleOutlined,
  SendOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import { useDarkMode } from '../../context/DarkModeContext';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { isDarkMode } = useDarkMode();
  const [email, setEmail] = useState('');

  const theme = isDarkMode
    ? {
        bg: '#05060d',
        surface: '#0a0c18',
        card: 'rgba(255,255,255,0.04)',
        border: 'rgba(255,255,255,0.08)',
        borderStrong: 'rgba(255,255,255,0.18)',
        heading: '#f5f5fa',
        text: '#a4a9c0',
        muted: '#6f7690',
        primary: '#8b7dff',
        primaryDeep: '#5b4dff',
        accent: '#22d3ee',
        gold: '#e8c26b',
        glow: 'rgba(139,125,255,0.3)',
      }
    : {
        bg: '#f4f2ec',
        surface: '#ffffff',
        card: 'rgba(255,255,255,0.8)',
        border: 'rgba(15,23,42,0.09)',
        borderStrong: 'rgba(15,23,42,0.18)',
        heading: '#0b1020',
        text: '#4b5469',
        muted: '#7a8296',
        primary: '#4f46e5',
        primaryDeep: '#3730a3',
        accent: '#0891b2',
        gold: '#a87b1e',
        glow: 'rgba(79,70,229,0.18)',
      };

  const quickLinks = [
    { name: 'Home Portal', path: '/', icon: <HomeOutlined /> },
    { name: 'Available Courses', path: '/courses', icon: <BookOutlined /> },
    { name: 'About University', path: '/about', icon: <ReadOutlined /> },
    { name: 'Help & Support', path: '/support', icon: <QuestionCircleOutlined /> },
    { name: 'Campus Location', path: '/contact', icon: <EnvironmentOutlined /> },
  ];

  const studentLinks = [
    { name: 'Student Dashboard', path: '/dashboard', icon: <UserOutlined /> },
    { name: 'Online Examinations', path: '/exams', icon: <FileTextOutlined /> },
    { name: 'Live Video Classes', path: '/live-classes', icon: <VideoCameraOutlined /> },
    { name: 'Learning Modules', path: '/courses', icon: <ReadOutlined /> },
  ];

  const socialLinks = [
    { name: 'Website', url: 'https://mkau.edu.et/', icon: <GlobalOutlined /> },
    { name: 'Facebook', url: 'https://www.facebook.com/Mekdela.Amba.University/', icon: <FacebookOutlined /> },
    { name: 'YouTube', url: 'https://lnkd.in/gakMRDpG', icon: <YoutubeOutlined /> },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/mekdela-amba-university-mau', icon: <LinkedinOutlined /> },
    { name: 'Telegram', url: 'https://lnkd.in/dYc8da4i', icon: <SendOutlined /> },
  ];

  const handleSubscribe = (e) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!valid) {
      message.error('Please enter a valid email address.');
      return;
    }
    message.success('Subscribed successfully to DEMS updates!');
    setEmail('');
  };

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      className="mf-root"
      style={{
        '--bg': theme.bg,
        '--surface': theme.surface,
        '--card': theme.card,
        '--border': theme.border,
        '--border-strong': theme.borderStrong,
        '--heading': theme.heading,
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

        .mf-root { position:relative; width:100%; margin-top:40px; background:var(--bg); color:var(--text); font-family:'Inter',system-ui,sans-serif; overflow:hidden; isolation:isolate; -webkit-font-smoothing:antialiased; }
        .mf-root *, .mf-root *::before, .mf-root *::after { box-sizing:border-box; }
        .mf-root::before { content:''; position:absolute; top:0; left:0; right:0; height:1px; background:linear-gradient(90deg,transparent,var(--gold),var(--primary),transparent); }
        .mf-orb { position:absolute; border-radius:50%; filter:blur(110px); z-index:-1; pointer-events:none; }
        .mf-orb.a { width:520px; height:520px; background:var(--primary); opacity:.2; top:-220px; left:-140px; }
        .mf-orb.b { width:440px; height:440px; background:var(--accent); opacity:.14; bottom:-200px; right:-120px; }
        .mf-container { position:relative; max-width:1340px; margin:0 auto; padding:clamp(56px,7vw,92px) clamp(18px,4vw,32px) 28px; }

        /* newsletter */
        .mf-news { position:relative; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:28px; padding:clamp(28px,4vw,48px); border-radius:30px; margin-bottom:clamp(48px,6vw,80px); border:1px solid var(--border-strong); background:linear-gradient(135deg,var(--card),transparent); backdrop-filter:blur(18px); overflow:hidden; }
        .mf-news::before { content:''; position:absolute; inset:0; z-index:-1; background:radial-gradient(520px circle at 0% 0%,var(--glow),transparent 65%),radial-gradient(420px circle at 100% 100%,rgba(34,211,238,.14),transparent 65%); }
        .mf-news::after { content:''; position:absolute; top:0; left:10%; right:10%; height:1px; background:linear-gradient(90deg,transparent,var(--gold),transparent); }
        .mf-eyebrow { display:inline-block; font-size:11.5px; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--gold); margin-bottom:12px; }
        .mf-news h4 { font-family:'Fraunces',Georgia,serif; font-weight:500; font-size:clamp(1.6rem,3vw,2.3rem); line-height:1.12; letter-spacing:-.02em; margin:0; color:var(--heading); }
        .mf-news h4 em { font-style:italic; background:linear-gradient(100deg,var(--primary),var(--accent),var(--gold)); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; }
        .mf-news p { margin:12px 0 0; max-width:480px; font-size:14.5px; line-height:1.7; color:var(--text); }
        .mf-form { display:flex; gap:0; width:100%; max-width:470px; padding:6px; border-radius:999px; background:var(--surface); border:1px solid var(--border-strong); transition:border-color .3s, box-shadow .3s; }
        .mf-form:focus-within { border-color:var(--primary); box-shadow:0 0 0 4px var(--glow); }
        .mf-form input { flex:1; min-width:0; border:none; outline:none; background:transparent; color:var(--heading); font-size:14.5px; padding:0 20px; font-family:inherit; }
        .mf-form input::placeholder { color:var(--muted); }
        .mf-submit { position:relative; overflow:hidden; display:inline-flex; align-items:center; gap:9px; padding:14px 26px; border-radius:999px; border:none; cursor:pointer; color:#fff; font-weight:600; font-size:14.5px; font-family:inherit; background:linear-gradient(135deg,var(--primary),var(--primary-deep)); box-shadow:0 10px 26px -10px var(--glow), inset 0 1px 0 rgba(255,255,255,.28); transition:transform .3s cubic-bezier(.2,.8,.2,1), box-shadow .3s; flex:none; }
        .mf-submit::after { content:''; position:absolute; top:0; left:-120%; width:60%; height:100%; background:linear-gradient(100deg,transparent,rgba(255,255,255,.4),transparent); transform:skewX(-20deg); transition:left .7s; }
        .mf-submit:hover { transform:translateY(-2px); box-shadow:0 16px 32px -10px var(--glow), inset 0 1px 0 rgba(255,255,255,.35); }
        .mf-submit:hover::after { left:140%; }

        /* grid */
        .mf-grid { display:grid; grid-template-columns:1.7fr 1fr 1.1fr 1.4fr; gap:clamp(28px,4vw,56px); margin-bottom:56px; }
        .mf-brand { display:flex; align-items:center; gap:16px; margin-bottom:22px; }
        .mf-logo { width:60px; height:60px; border-radius:18px; background:#fff; display:grid; place-items:center; box-shadow:0 0 0 1px var(--border-strong), 0 14px 30px -12px var(--glow); position:relative; flex:none; }
        .mf-logo::after { content:''; position:absolute; inset:-5px; border-radius:22px; border:1px solid var(--gold); opacity:.4; }
        .mf-logo img { width:48px; height:48px; object-fit:contain; border-radius:12px; }
        .mf-brand-name { font-family:'Fraunces',Georgia,serif; font-size:1.9rem; font-weight:500; letter-spacing:.02em; color:var(--heading); line-height:1; }
        .mf-brand-sub { font-size:12px; font-weight:600; color:var(--muted); letter-spacing:.1em; text-transform:uppercase; margin-top:6px; }
        .mf-desc { font-size:14.5px; line-height:1.85; max-width:360px; margin:0 0 22px; color:var(--text); }
        .mf-status { display:inline-flex; align-items:center; gap:10px; padding:7px 16px; border-radius:999px; font-size:12px; font-weight:600; color:#10b981; background:rgba(16,185,129,.1); border:1px solid rgba(16,185,129,.28); margin-bottom:24px; }
        .mf-status i { width:8px; height:8px; border-radius:50%; background:#10b981; animation:mfPulse 2s infinite; }
        @keyframes mfPulse { 70% { box-shadow:0 0 0 9px rgba(16,185,129,0); } 0% { box-shadow:0 0 0 0 rgba(16,185,129,.6); } 100% { box-shadow:0 0 0 0 rgba(16,185,129,0); } }
        .mf-socials { display:flex; flex-wrap:wrap; gap:10px; }
        .mf-social { width:44px; height:44px; display:grid; place-items:center; border-radius:50%; border:1px solid var(--border-strong); background:var(--card); color:var(--text); font-size:18px; text-decoration:none; transition:transform .35s cubic-bezier(.2,.8,.2,1), background .3s, color .3s, border-color .3s, box-shadow .3s; }
        .mf-social:hover { transform:translateY(-4px) rotate(-6deg); color:#fff; border-color:transparent; background:linear-gradient(135deg,var(--primary),var(--primary-deep)); box-shadow:0 14px 26px -10px var(--glow); }

        .mf-col h5 { display:flex; align-items:center; gap:12px; margin:0 0 26px; font-size:12px; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--heading); }
        .mf-col h5::after { content:''; flex:1; max-width:44px; height:1px; background:linear-gradient(90deg,var(--gold),transparent); }
        .mf-links { display:flex; flex-direction:column; gap:6px; }
        .mf-link { display:flex; align-items:center; gap:12px; padding:7px 0; color:var(--text); text-decoration:none; font-size:14.5px; font-weight:500; transition:color .25s, transform .3s cubic-bezier(.2,.8,.2,1); }
        .mf-link .ic { width:30px; height:30px; display:grid; place-items:center; border-radius:10px; font-size:14px; color:var(--primary); background:var(--card); border:1px solid var(--border); transition:background .3s, color .3s, border-color .3s; flex:none; }
        .mf-link:hover { color:var(--heading); transform:translateX(6px); }
        .mf-link:hover .ic { background:var(--primary); color:#fff; border-color:transparent; }

        .mf-contact { display:flex; flex-direction:column; gap:18px; }
        .mf-contact-item { display:flex; align-items:flex-start; gap:14px; color:var(--text); font-size:14.5px; line-height:1.65; }
        .mf-contact-item .ic { width:40px; height:40px; display:grid; place-items:center; border-radius:13px; font-size:17px; color:var(--gold); background:var(--card); border:1px solid var(--border-strong); flex:none; transition:transform .3s; }
        .mf-contact-item:hover .ic { transform:scale(1.08) rotate(-6deg); }
        .mf-contact-item a { color:var(--text); text-decoration:none; transition:color .25s; }
        .mf-contact-item a:hover { color:var(--primary); }
        .mf-map-link { color:var(--primary); font-weight:700; display:inline-flex; align-items:center; gap:6px; margin-top:4px; }

        /* watermark */
        .mf-mark { position:relative; text-align:center; font-family:'Fraunces',Georgia,serif; font-weight:500; font-size:clamp(5rem,20vw,17rem); line-height:.82; letter-spacing:-.04em; user-select:none; pointer-events:none; margin:0 0 -.12em; background:linear-gradient(180deg,var(--border-strong),transparent 85%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; }

        /* bottom */
        .mf-bottom { position:relative; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:18px; padding-top:26px; border-top:1px solid var(--border); font-size:13px; color:var(--muted); }
        .mf-bottom-right { display:flex; align-items:center; gap:22px; flex-wrap:wrap; }
        .mf-bottom a { color:var(--muted); text-decoration:none; transition:color .25s; }
        .mf-bottom a:hover { color:var(--primary); }
        .mf-top { width:46px; height:46px; display:grid; place-items:center; border-radius:50%; cursor:pointer; color:var(--heading); background:var(--card); border:1px solid var(--border-strong); padding:0; transition:transform .35s cubic-bezier(.2,.8,.2,1), background .3s, color .3s, border-color .3s, box-shadow .3s; }
        .mf-top:hover { transform:translateY(-5px); background:linear-gradient(135deg,var(--primary),var(--primary-deep)); color:#fff; border-color:transparent; box-shadow:0 16px 30px -10px var(--glow); }

        @media (max-width:1024px) { .mf-grid { grid-template-columns:1fr 1fr; } }
        @media (max-width:640px) {
          .mf-grid { grid-template-columns:1fr; }
          .mf-news { border-radius:24px; }
          .mf-form { flex-direction:column; border-radius:24px; padding:10px; gap:8px; }
          .mf-form input { padding:12px 14px; }
          .mf-submit { justify-content:center; }
          .mf-bottom { flex-direction:column; align-items:flex-start; }
        }
        @media (prefers-reduced-motion:reduce) { .mf-root *, .mf-root *::before { animation:none !important; transition:none !important; } }
      `}</style>

      <div className="mf-orb a" />
      <div className="mf-orb b" />

      <div className="mf-container">
        {/* Newsletter */}
        <div className="mf-news">
          <div>
            <span className="mf-eyebrow">Newsletter</span>
            <h4>
              Stay connected with <em>DEMS</em> updates
            </h4>
            <p>Receive instant notifications regarding examination timetables, grade uploads, and announcements.</p>
          </div>
          <form onSubmit={handleSubscribe} className="mf-form">
            <input
              type="email"
              placeholder="Enter your university email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Email address"
            />
            <button type="submit" className="mf-submit">
              Subscribe <SendOutlined />
            </button>
          </form>
        </div>

        {/* Main grid */}
        <div className="mf-grid">
          <div>
            <div className="mf-brand">
              <div className="mf-logo">
                <img src="/Mekdela_Amba_University_logo.jpg" alt="Mekdela Amba University Logo" />
              </div>
              <div>
                <div className="mf-brand-name">DEMS</div>
                <div className="mf-brand-sub">Distance Education Management</div>
              </div>
            </div>
            <p className="mf-desc">
              Mekdela Amba University's official distance learning portal providing world-class online education
              management and resources.
            </p>
            <div className="mf-status">
              <i /> System Operational &amp; Secure
            </div>
            <div className="mf-socials">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
                  title={social.name}
                  className="mf-social"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          <div className="mf-col">
            <h5>Quick Links</h5>
            <div className="mf-links">
              {quickLinks.map((link) => (
                <Link key={link.name} to={link.path} className="mf-link">
                  <span className="ic">{link.icon}</span>
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="mf-col">
            <h5>Student Hub</h5>
            <div className="mf-links">
              {studentLinks.map((link) => (
                <Link key={link.name} to={link.path} className="mf-link">
                  <span className="ic">{link.icon}</span>
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="mf-col">
            <h5>Contact Support</h5>
            <div className="mf-contact">
              <div className="mf-contact-item">
                <span className="ic"><MailOutlined /></span>
                <a href="mailto:sntualex@gmail.com" style={{ alignSelf: 'center' }}>sntualex@gmail.com</a>
              </div>
              <div className="mf-contact-item">
                <span className="ic"><PhoneOutlined /></span>
                <a href="tel:+251918116960" style={{ alignSelf: 'center' }}>+251 918 116 960</a>
              </div>
              <div className="mf-contact-item">
                <span className="ic"><EnvironmentOutlined /></span>
                <Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>
                  Mekdela Amba University,
                  <br />
                  Tulu Awuliya, South Wollo,
                  <br />
                  Amhara Region, Ethiopia
                  <br />
                  <span className="mf-map-link">
                    View on map <ArrowRightOutlined />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mf-mark" aria-hidden="true">DEMS</div>

        {/* Bottom bar */}
        <div className="mf-bottom">
          <span>© {currentYear} Mekdela Amba University - DEMS. All rights reserved.</span>
          <div className="mf-bottom-right">
            <span>Distance Education Portal</span>
            <Link to="/terms-and-policy">Terms &amp; Policy</Link>
            <button
              type="button"
              onClick={handleBackToTop}
              title="Back to top"
              aria-label="Back to top"
              className="mf-top"
            >
              <ArrowUpOutlined style={{ fontSize: 18 }} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;