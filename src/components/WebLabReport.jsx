import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/* ── Colour tokens (blue HTML/CSS palette) ── */
const BLUE = '#2563EB';
const BLUE_SUBTLE = 'rgba(37,99,235,0.10)';
const BLUE_BORDER = 'rgba(37,99,235,0.25)';
const NAVY = '#1E2D6B';

/* ── Geeta University logo (embedded base64 so no external fetch needed) ── */
const LOGO_B64 = '/geeta-university-logo.png';

/* ── Practical experiments list ── */
const PRACTICALS = [
  { n: 1, title: 'Basic Webpage Construction', desc: 'Build a basic HTML webpage using headings, paragraphs, lists, and hyperlinks.' },
  { n: 2, title: 'Text Styling & Backgrounds', desc: 'Style a webpage using CSS text properties, colours (Hex codes), and background images.' },
  { n: 3, title: 'CSS Box Model & Card Layout', desc: 'Design a card layout demonstrating the CSS Box Model with border, padding, and margin.' },
  { n: 4, title: 'Semantic HTML5 & Multimedia', desc: 'Build an HTML5 webpage using semantic elements, multimedia (video/audio), and new input types.' },
  { n: 5, title: 'Advanced CSS Selectors & Specificity', desc: 'Create a styled page using CSS selectors (class, id, pseudo-classes, combinators) and specificity rules.' },
  { n: 6, title: 'Responsive Product Listing with Flexbox', desc: 'Build a responsive product listing page using CSS Flexbox properties.' },
  { n: 7, title: 'Grid Layouts & Template Areas', desc: 'Design a magazine-style layout using CSS Grid with template areas, fr unit, and minmax.' },
  { n: 8, title: 'CSS Positioning Techniques', desc: 'Build a webpage with a sticky header and fixed sidebar using CSS positioning techniques.' },
  { n: 9, title: 'Responsive Design with Media Queries', desc: 'Develop a responsive webpage that adapts to desktop, tablet, and mobile using media queries.' },
  { n: 10, title: 'Complete Portfolio Website', desc: 'Build a complete responsive portfolio website using HTML5, CSS Flexbox, Grid, and GenAI tools.' },
];

/* ══════════════════════════════════════════════════════
   COVER PAGE BUILDER (self-contained, print-based)
   Mirrors the design from the provided HTML code.
══════════════════════════════════════════════════════ */
const COVER_FIELDS = [
  { k: 'school',  l: 'School / Department', p: 'School / Department Name', v: 'School of Computer Science and Engineering' },
  { k: 'tag',     l: 'Top label',           p: '', v: 'Practical File' },
  { k: 'heading', l: 'Main heading',        p: '', v: 'Lab Report' },
  { k: 'subject', l: 'Subject name',        p: '', v: 'Web Application Development' },
  { k: 'title',   l: 'Practical file title', p: 'e.g., Practical 1 – Basic Webpage Construction', v: '' },
  { k: 'name',    l: 'Student name',         p: 'Your Full Name', v: '' },
  { k: 'roll',    l: 'Roll number',          p: 'Your Roll Number', v: '' },
  { k: 'cls',     l: 'Class / Semester',     p: 'e.g., B.Tech CSE – 5th Semester', v: '' },
  { k: 'teacher', l: 'Submitted to',         p: "Teacher's Name, Designation", v: '' },
  { k: 'session', l: 'Academic session',     p: '', v: '2026–27' },
  { k: 'footL',   l: 'Footer, left',         p: '', v: 'Geeta University · Panipat, Delhi NCR, India' },
  { k: 'footR',   l: 'Footer, right',        p: '', v: 'Powering Education, Empowering Minds.' },
];

const COVER_TABLE_ROWS = [
  ['Student Name', 'name'],
  ['Roll Number', 'roll'],
  ['Class / Semester', 'cls'],
  ['Submitted To', 'teacher'],
  ['Academic Session', 'session'],
];

const COVER_STORAGE_KEY = 'web-lab-cover-v1';

function defaultCoverState() {
  const s = {};
  COVER_FIELDS.forEach(f => { s[f.k] = f.v; });
  s.navy = '#1E2D6B';
  s.orange = '#F15A22';
  s.logo = LOGO_B64;
  return s;
}

function loadCoverState() {
  const def = defaultCoverState();
  try {
    const saved = JSON.parse(localStorage.getItem(COVER_STORAGE_KEY) || '{}');
    return { ...def, ...saved };
  } catch { return def; }
}

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function CoverPreview({ state }) {
  const v = k => {
    const field = COVER_FIELDS.find(f => f.k === k);
    const trimmed = (state[k] || '').trim();
    if (trimmed) return esc(trimmed);
    return field?.p ? `<span style="opacity:0.4;font-style:italic">[ ${esc(field.p)} ]</span>` : '';
  };

  const navy = state.navy || '#1E2D6B';
  const orange = state.orange || '#F15A22';

  const html = `
    <div style="height:10px;background:${orange};flex:none"></div>
    <div style="padding:34px 56px 0;display:flex;justify-content:center">
      <img src="${state.logo}" alt="logo" style="height:120px;width:auto;display:block">
    </div>
    <div style="margin:26px 56px 0;height:3px;background:${orange}"></div>
    <div style="margin:5px 56px 0;height:1px;background:${navy}"></div>
    <div style="margin-top:18px;text-align:center;font-size:15px;font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:${navy}">${v('school')}</div>
    <div style="margin-top:42px;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 56px">
      <div style="border:1.5px solid ${navy};padding:6px 20px 5px;font-size:13px;font-weight:600;letter-spacing:.34em;text-transform:uppercase;color:${navy}">${v('tag')}</div>
      <h1 style="margin:22px 0 0;font-size:94px;line-height:1;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${navy}">${v('heading')}</h1>
      <div style="margin:22px 0 0;width:64px;height:4px;background:${orange}"></div>
      <div style="margin-top:22px;font-size:13px;font-weight:600;letter-spacing:.34em;text-transform:uppercase;color:${orange}">Subject</div>
      <div style="margin-top:6px;font-family:'Source Serif 4',Georgia,serif;font-size:34px;font-weight:600;color:${navy}">${v('subject')}</div>
    </div>
    <div style="margin:38px 56px 0;border:1px solid #D5DAE6">
      <div style="background:${navy};padding:12px 22px 11px;font-size:13px;font-weight:600;letter-spacing:.26em;text-transform:uppercase;color:#F4C998">Practical File Title</div>
      <div style="background:#F6F8FC;padding:22px 22px 24px;font-family:'Source Serif 4',Georgia,serif;font-size:24px;line-height:1.3;color:#4A5468">${v('title')}</div>
    </div>
    <div style="margin:26px 56px 0;border:1px solid #D5DAE6">
      ${COVER_TABLE_ROWS.map(([label, k], i) => `
        <div style="display:flex;min-height:52px;${i > 0 ? 'border-top:1px solid #E3E7F0' : ''}${i % 2 === 1 ? ';background:#F6F8FC' : ''}">
          <div style="width:210px;flex:none;background:${navy};padding:0 22px;display:flex;align-items:center;color:#fff;font-size:14px;font-weight:600;letter-spacing:.2em;text-transform:uppercase">${label}</div>
          <div style="flex:1;padding:12px 22px;display:flex;align-items:center;font-family:'Source Serif 4',Georgia,serif;font-size:17px;color:${k === 'session' ? navy : '#4A5468'};${k === 'session' ? 'font-weight:600' : ''}">${v(k)}</div>
        </div>`).join('')}
    </div>
    <div style="margin-top:auto;flex:none;background:${navy};min-height:62px;padding:0 56px;display:flex;align-items:center;justify-content:space-between;gap:16px">
      <div style="color:#fff;font-size:15px;font-weight:500;letter-spacing:.1em">${v('footL')}</div>
      <div style="color:#F4C998;font-size:13px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;text-align:right">${v('footR')}</div>
    </div>
    <div style="height:10px;background:${orange};flex:none"></div>`;

  return (
    <div
      style={{
        width: '100%', height: '100%',
        fontFamily: "'Barlow Condensed','Arial Narrow',sans-serif",
        color: navy, background: '#fff',
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact',
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function CoverPageBuilderSection({ studentName }) {
  const [state, setState] = useState(() => {
    const loaded = loadCoverState();
    if (studentName && !loaded.name) loaded.name = studentName;
    return loaded;
  });
  const stageRef = useRef(null);
  const [scale, setScale] = useState(0.6);

  // Scale the fixed 794×1122 A4 sheet to fit the preview column
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, Math.max(0.25, (el.clientWidth - 8) / 794)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // persist (without logo)
  useEffect(() => {
    try {
      const { logo, ...rest } = state;
      localStorage.setItem(COVER_STORAGE_KEY, JSON.stringify(rest));
    } catch {}
  }, [state]);

  const update = (k, v) => setState(prev => ({ ...prev, [k]: v }));

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update('logo', reader.result);
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setState(defaultCoverState());
    try { localStorage.removeItem(COVER_STORAGE_KEY); } catch {}
  };

  const handlePrint = () => window.print();

  const inputStyle = {
    width: '100%', padding: '8px 10px',
    border: '1px solid var(--color-border-default)',
    borderRadius: 6, fontSize: '0.875rem',
    background: 'var(--color-bg-base)',
    color: 'var(--color-text-primary)',
    fontFamily: 'inherit', boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block', fontSize: '0.8rem', fontWeight: 600,
    color: 'var(--color-text-secondary)', marginBottom: '0.3rem',
  };

  return (
    <>
      {/* Print-only styles injected globally */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Source+Serif+4:wght@400;600&display=swap');
        #lab-cover-print-root { display: none; }
        .lab-cover-grid { display: grid; grid-template-columns: minmax(260px, 320px) 1fr; gap: 1.25rem; align-items: flex-start; }
        @media (max-width: 860px) {
          .lab-cover-grid { grid-template-columns: 1fr; }
          .lab-cover-panel { position: static !important; max-height: none !important; }
        }
        @media print {
          @page { size: A4; margin: 0; }
          html, body { background: #fff !important; margin: 0 !important; }
          body > *:not(#lab-cover-print-root) { display: none !important; }
          #lab-cover-print-root { display: block !important; }
          #lab-cover-print-root * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      {/* Hidden print layer, portalled to <body> so print CSS can isolate it */}
      {createPortal(
        <div id="lab-cover-print-root">
          <div style={{ width: '794px', height: '1122px' }}>
            <CoverPreview state={state} />
          </div>
        </div>,
        document.body
      )}

      <div className="lab-cover-grid">
        {/* ── Left Panel: Controls ── */}
        <div className="lab-cover-panel" style={{
          background: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border-default)',
          borderRadius: 12, padding: '1.1rem',
          position: 'sticky', top: '5rem', maxHeight: 'calc(100vh - 7rem)', overflowY: 'auto',
        }}>
          <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--color-text-primary)', marginBottom: '0.2rem' }}>
            Cover Page Builder
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-tertiary)', margin: '0 0 0.9rem', lineHeight: 1.4 }}>
            Fill in the fields — the A4 preview updates live. Use Print to save as PDF.
          </p>

          {COVER_FIELDS.map(f => (
            <div key={f.k} style={{ marginBottom: '0.65rem' }}>
              <label style={labelStyle}>{f.l}</label>
              <input
                type="text"
                value={state[f.k]}
                placeholder={f.p}
                onChange={e => update(f.k, e.target.value)}
                style={inputStyle}
              />
            </div>
          ))}

          {/* Colour pickers */}
          <div style={{ display: 'flex', gap: '1rem', margin: '0.5rem 0 0.65rem' }}>
            <div>
              <label style={labelStyle}>Main colour</label>
              <input type="color" value={state.navy} onChange={e => update('navy', e.target.value)}
                style={{ width: 44, height: 32, padding: 0, border: '1px solid var(--color-border-default)', borderRadius: 6, background: 'var(--color-bg-base)', cursor: 'pointer' }} />
            </div>
            <div>
              <label style={labelStyle}>Accent colour</label>
              <input type="color" value={state.orange} onChange={e => update('orange', e.target.value)}
                style={{ width: 44, height: 32, padding: 0, border: '1px solid var(--color-border-default)', borderRadius: 6, background: 'var(--color-bg-base)', cursor: 'pointer' }} />
            </div>
          </div>

          {/* Logo upload */}
          <div style={{ marginBottom: '0.9rem' }}>
            <label style={labelStyle}>Logo (PNG, JPG or SVG)</label>
            <input type="file" accept="image/*" onChange={handleLogoChange}
              style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', width: '100%' }} />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              onClick={handlePrint}
              style={{
                flex: 1, background: BLUE, color: '#fff', border: 'none',
                borderRadius: 7, padding: '0.6rem 0', fontWeight: 700,
                fontSize: '0.875rem', cursor: 'pointer',
              }}
            >
              🖨️ Print / Save PDF
            </button>
            <button
              onClick={handleReset}
              style={{
                background: 'var(--color-bg-surface)',
                color: 'var(--color-text-primary)',
                border: '1px solid var(--color-border-default)',
                borderRadius: 7, padding: '0.6rem 0.9rem',
                fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
              }}
            >
              Reset
            </button>
          </div>
        </div>

        {/* ── Right Panel: A4 Preview ── */}
        <div ref={stageRef} style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '0.5rem 0', minWidth: 0 }}>
          <div style={{
            width: 794 * scale, height: 1122 * scale,
            boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
            borderRadius: 4, overflow: 'hidden', flexShrink: 0,
          }}>
            <div style={{ width: 794, height: 1122, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <CoverPreview state={state} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/* ══════════════════════════════════════════════════════
   MAIN WebLabReport COMPONENT
══════════════════════════════════════════════════════ */
export default function WebLabReport({ studentName, onBackToAssessments }) {
  const [activeTab, setActiveTab] = useState('practicals');

  const card = {
    background: 'var(--color-bg-surface)',
    border: '1px solid var(--color-border-default)',
    borderRadius: 12,
    padding: '1.25rem 1.5rem',
    marginBottom: '1rem',
  };

  return (
    <div style={{ maxWidth: 980, margin: '0 auto', padding: '1.5rem 1rem 3rem' }}>

      {/* ── Back button ── */}
      <button
        onClick={onBackToAssessments}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          background: 'none', border: 'none', cursor: 'pointer',
          color: BLUE, fontWeight: 600, fontSize: '0.9rem',
          padding: '0.3rem 0', marginBottom: '1.25rem',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back to Assessments
      </button>

      {/* ── Hero ── */}
      <div style={{
        background: `linear-gradient(135deg, ${NAVY} 0%, #1a3a7a 100%)`,
        borderRadius: 16, padding: '2rem 2rem 1.75rem', marginBottom: '1.5rem',
        color: '#fff', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 180, height: 180, borderRadius: '50%', background: 'rgba(37,99,235,0.15)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -30, left: '40%', width: 120, height: 120, borderRadius: '50%', background: 'rgba(37,99,235,0.10)', pointerEvents: 'none' }} />

        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          background: 'rgba(37,99,235,0.3)', borderRadius: 20,
          padding: '0.3rem 0.85rem', fontSize: '0.78rem', fontWeight: 700,
          letterSpacing: '0.04em', textTransform: 'uppercase', color: '#93C5FD',
          marginBottom: '1rem',
        }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
          Web Dev Lab Report · HTML &amp; CSS Track
        </div>

        <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: 800, margin: '0 0 0.3rem', lineHeight: 1.15, color: '#fff' }}>
          Practical Course Assignments &amp; Experiments
        </h1>
        <p style={{ fontSize: '1.0625rem', color: '#93C5FD', margin: '0 0 1.25rem', fontWeight: 500 }}>
          Web Application Development · 10 Practicals
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {['📂 10 Practicals', '🌐 Web Application Development', '🎨 HTML5 + CSS3', '📄 Cover Page Builder'].map(t => (
            <span key={t} style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
              background: 'rgba(255,255,255,0.10)', borderRadius: 20,
              padding: '0.3rem 0.75rem', fontSize: '0.8rem', color: '#BFDBFE',
            }}>{t}</span>
          ))}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div style={{
        display: 'flex', gap: '0.25rem',
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border-default)',
        borderRadius: 10, padding: '0.3rem', marginBottom: '1.25rem',
        width: 'fit-content',
      }}>
        {[
          { id: 'practicals', label: '📋 Practicals List' },
          { id: 'cover', label: '📄 Cover Page Builder' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '0.5rem 1rem', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: '0.875rem',
              background: activeTab === tab.id ? BLUE : 'transparent',
              color: activeTab === tab.id ? '#fff' : 'var(--color-text-secondary)',
              transition: 'all 0.15s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Practicals Tab ── */}
      {activeTab === 'practicals' && (
        <div>
          <div style={card}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 7, background: BLUE_SUBTLE, color: BLUE }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
              </span>
              Course Practicals Overview
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', lineHeight: 1.65, margin: 0 }}>
              This lab report covers <strong>10 practical experiments</strong> for the <strong>Web Application Development</strong> subject. Each experiment builds on the previous one, taking you from basic HTML structure all the way to a complete responsive portfolio website.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0.75rem' }}>
            {PRACTICALS.map(({ n, title, desc }) => (
              <div key={n} style={{
                background: 'var(--color-bg-surface)',
                border: '1px solid var(--color-border-default)',
                borderLeft: `4px solid ${BLUE}`,
                borderRadius: 10, padding: '1rem 1.1rem',
                display: 'flex', gap: '0.85rem', alignItems: 'flex-start',
              }}>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                  background: BLUE_SUBTLE, color: BLUE,
                  fontWeight: 800, fontSize: '0.9rem',
                  border: `1.5px solid ${BLUE_BORDER}`,
                }}>
                  {String(n).padStart(2, '0')}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-text-primary)', marginBottom: '0.25rem' }}>
                    {title}
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>
                    {desc}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Switch to cover builder CTA */}
          <div style={{
            marginTop: '1.25rem',
            background: BLUE_SUBTLE,
            border: `1px solid ${BLUE_BORDER}`,
            borderRadius: 12, padding: '1.1rem 1.25rem',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
          }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: BLUE, marginBottom: '0.2rem' }}>
                📄 Need a cover page?
              </div>
              <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                Use the Cover Page Builder to generate a professional Geeta University lab report cover.
              </div>
            </div>
            <button
              onClick={() => setActiveTab('cover')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                background: BLUE, color: '#fff', border: 'none',
                borderRadius: 7, padding: '0.6rem 1.1rem',
                fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer', flexShrink: 0,
              }}
            >
              Open Cover Builder →
            </button>
          </div>
        </div>
      )}

      {/* ── Cover Page Builder Tab ── */}
      {activeTab === 'cover' && (
        <div>
          <div style={{ ...card, marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '0.35rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: 7, background: BLUE_SUBTLE, color: BLUE }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </span>
              Cover Page Builder
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', lineHeight: 1.6, margin: 0 }}>
              Fill in the details on the left. The A4 preview updates live. Click <strong>Print / Save PDF</strong> to download your cover page.
            </p>
          </div>
          <CoverPageBuilderSection studentName={studentName} />
        </div>
      )}
    </div>
  );
}
