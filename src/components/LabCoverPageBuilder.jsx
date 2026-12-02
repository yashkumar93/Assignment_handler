import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';

const LOGO_SRC = '/geeta-university-logo.png';

const COVER_TABLE_ROWS = [
  ['Student Name', 'name'],
  ['Roll Number', 'roll'],
  ['Class / Semester', 'cls'],
  ['Submitted To', 'teacher'],
  ['Academic Session', 'session'],
];

function buildCoverFields({
  defaultSubject = 'Web Application Development',
  defaultTitle = 'Web Development Lab Assignments',
  titlePlaceholder = 'e.g., Web Development Lab Assignments (Practicals 1–10)',
} = {}) {
  return [
    { k: 'school',  l: 'College / University / School',     p: 'School / Department Name', v: 'Geeta University · School of Computer Science & Engineering' },
    { k: 'tag',     l: 'Top label',                         p: '', v: 'Practical File' },
    { k: 'heading', l: 'Main heading',                      p: '', v: 'Lab Report' },
    { k: 'subject', l: 'Subject name',                      p: '', v: defaultSubject },
    { k: 'title',   l: 'Assignment / Practical file title', p: titlePlaceholder, v: defaultTitle },
    { k: 'name',    l: 'Student name',                      p: 'Your Full Name', v: '' },
    { k: 'roll',    l: 'Roll number',                       p: 'Your Roll Number', v: '' },
    { k: 'cls',     l: 'Class / Semester',                  p: 'e.g., B.Tech CSE – 1st Semester', v: '' },
    { k: 'teacher', l: "Submitted to (Teacher's name)",     p: "Teacher's Name, Designation", v: '' },
    { k: 'session', l: 'Academic session',                  p: '', v: '2026–27' },
    { k: 'footL',   l: 'Footer, left',                      p: '', v: 'Geeta University · Panipat, Delhi NCR, India' },
    { k: 'footR',   l: 'Footer, right',                     p: '', v: 'Powering Education, Empowering Minds.' },
  ];
}

function createDefaultState(fields) {
  const s = {};
  fields.forEach(f => { s[f.k] = f.v; });
  s.navy = '#1E2D6B';
  s.orange = '#F15A22';
  s.logo = LOGO_SRC;
  return s;
}

function loadCoverState(storageKey, fields) {
  const def = createDefaultState(fields);
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    return { ...def, ...saved };
  } catch {
    return def;
  }
}

export function CoverPreview({ state, fields }) {
  const navy = state.navy || '#1E2D6B';
  const orange = state.orange || '#F15A22';

  const val = (k) => {
    const field = fields.find(f => f.k === k);
    const trimmed = (state[k] || '').trim();
    if (trimmed) return trimmed;
    return field?.p ? (
      <span style={{ opacity: 0.4, fontStyle: 'italic' }}>[ {field.p} ]</span>
    ) : '';
  };

  const subjectLen = (state.subject || '').trim().length;
  const subjectFontSize = subjectLen > 40 ? 26 : 32;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        fontFamily: "'Barlow Condensed', 'Arial Narrow', sans-serif",
        color: navy,
        background: '#fff',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        WebkitPrintColorAdjust: 'exact',
        printColorAdjust: 'exact',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ height: 10, background: orange, flex: 'none' }} />
      <div style={{ padding: '34px 56px 0', display: 'flex', justifyContent: 'center' }}>
        <img src={state.logo} alt="University logo" style={{ height: 120, width: 'auto', display: 'block', objectFit: 'contain' }} />
      </div>
      <div style={{ margin: '26px 56px 0', height: 3, background: orange }} />
      <div style={{ margin: '5px 56px 0', height: 1, background: navy }} />
      <div style={{
        marginTop: 18, textAlign: 'center', fontSize: 15, fontWeight: 600,
        letterSpacing: '.28em', textTransform: 'uppercase', color: navy, padding: '0 56px',
      }}>
        {val('school')}
      </div>

      <div style={{
        marginTop: 38, display: 'flex', flexDirection: 'column',
        alignItems: 'center', textAlign: 'center', padding: '0 56px',
      }}>
        <div style={{
          border: `1.5px solid ${navy}`, padding: '6px 20px 5px',
          fontSize: 13, fontWeight: 600, letterSpacing: '.34em',
          textTransform: 'uppercase', color: navy,
        }}>
          {val('tag')}
        </div>
        <h1 style={{
          margin: '20px 0 0', fontSize: 90, lineHeight: 1, fontWeight: 700,
          letterSpacing: '.16em', paddingLeft: '.16em', textTransform: 'uppercase', color: navy,
        }}>
          {val('heading')}
        </h1>
        <div style={{ margin: '20px 0 0', width: 64, height: 4, background: orange }} />
        <div style={{
          marginTop: 20, fontSize: 13, fontWeight: 600, letterSpacing: '.34em',
          textTransform: 'uppercase', color: `color-mix(in srgb, ${orange} 78%, #000)`,
        }}>
          Subject
        </div>
        <div style={{
          marginTop: 6, fontFamily: "'Source Serif 4', Georgia, serif",
          fontSize: subjectFontSize, fontWeight: 600, lineHeight: 1.25,
          letterSpacing: '-.01em', color: navy, maxWidth: 660,
        }}>
          {val('subject')}
        </div>
      </div>

      <div style={{ margin: '32px 56px 0', border: '1px solid #D5DAE6' }}>
        <div style={{
          background: navy, padding: '12px 22px 11px', fontSize: 13, fontWeight: 600,
          letterSpacing: '.26em', textTransform: 'uppercase',
          color: `color-mix(in srgb, ${orange} 55%, #fff)`,
        }}>
          Practical File Title
        </div>
        <div style={{
          background: '#F6F8FC', padding: '20px 22px 22px',
          fontFamily: "'Source Serif 4', Georgia, serif", fontSize: 23,
          lineHeight: 1.3, color: '#4A5468',
        }}>
          {val('title')}
        </div>
      </div>

      <div style={{ margin: '24px 56px 0', border: '1px solid #D5DAE6' }}>
        {COVER_TABLE_ROWS.map(([label, k], i) => (
          <div key={k} style={{
            display: 'flex', minHeight: 50,
            borderTop: i > 0 ? '1px solid #E3E7F0' : 'none',
            background: i % 2 === 1 ? '#F6F8FC' : '#fff',
          }}>
            <div style={{
              width: 210, flex: 'none', background: navy, padding: '0 22px',
              display: 'flex', alignItems: 'center', color: '#fff', fontSize: 14,
              fontWeight: 600, letterSpacing: '.2em', textTransform: 'uppercase',
            }}>
              {label}
            </div>
            <div style={{
              flex: 1, padding: '10px 22px', display: 'flex', alignItems: 'center',
              fontFamily: "'Source Serif 4', Georgia, serif", fontSize: 17,
              color: k === 'session' ? navy : '#4A5468',
              fontWeight: k === 'session' ? 600 : 400,
            }}>
              {val(k)}
            </div>
          </div>
        ))}
      </div>

      <div style={{
        marginTop: 'auto', flex: 'none', background: navy, minHeight: 62,
        padding: '0 56px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', gap: 16,
      }}>
        <div style={{ color: '#fff', fontSize: 15, fontWeight: 500, letterSpacing: '.1em' }}>
          {val('footL')}
        </div>
        <div style={{
          color: `color-mix(in srgb, ${orange} 55%, #fff)`, fontSize: 13,
          fontWeight: 600, letterSpacing: '.2em', textTransform: 'uppercase', textAlign: 'right',
        }}>
          {val('footR')}
        </div>
      </div>
      <div style={{ height: 10, background: orange, flex: 'none' }} />
    </div>
  );
}

/**
 * Shared A4 Cover Page Builder used by both WebLabReport and GenAiLabReport.
 */
export default function LabCoverPageBuilder({
  studentName,
  storageKey = 'web-lab-cover-v1',
  defaultSubject = 'Web Application Development',
  defaultTitle = 'Web Development Lab Assignments',
  titlePlaceholder = 'e.g., Web Development Lab Assignments (Practicals 1–10)',
  accentColor = '#2563EB',
}) {
  const fields = useMemo(
    () => buildCoverFields({ defaultSubject, defaultTitle, titlePlaceholder }),
    [defaultSubject, defaultTitle, titlePlaceholder],
  );

  const [state, setState] = useState(() => {
    const loaded = loadCoverState(storageKey, fields);
    if (studentName && !loaded.name) loaded.name = studentName;
    return loaded;
  });
  const stageRef = useRef(null);
  const [scale, setScale] = useState(0.6);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, Math.max(0.25, (el.clientWidth - 8) / 794)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    try {
      const { logo, ...rest } = state;
      localStorage.setItem(storageKey, JSON.stringify(rest));
    } catch { /* ignore storage quota errors */ }
  }, [state, storageKey]);

  const update = (k, v) => setState(prev => ({ ...prev, [k]: v }));

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update('logo', reader.result);
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    const fresh = createDefaultState(fields);
    if (studentName) fresh.name = studentName;
    setState(fresh);
    try { localStorage.removeItem(storageKey); } catch { /* ignore */ }
  };

  const handlePrint = () => window.print();

  const inputStyle = {
    width: '100%', padding: '8px 10px',
    border: '1px solid var(--color-border-default)',
    borderRadius: 6, fontSize: '0.875rem',
    background: 'var(--color-bg-canvas)',
    color: 'var(--color-text-primary)',
    fontFamily: 'inherit', boxSizing: 'border-box',
  };

  const labelStyle = {
    display: 'block', fontSize: '0.8rem', fontWeight: 600,
    color: 'var(--color-text-secondary)', marginBottom: '0.3rem',
  };

  return (
    <>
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

      {createPortal(
        <div id="lab-cover-print-root">
          <div style={{ width: '794px', height: '1122px' }}>
            <CoverPreview state={state} fields={fields} />
          </div>
        </div>,
        document.body
      )}

      <div className="lab-cover-grid">
        <div className="lab-cover-panel" style={{
          background: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border-default)',
          borderRadius: 12, padding: '1.1rem',
          position: 'sticky', top: '5rem', maxHeight: 'calc(100vh - 7rem)', overflowY: 'auto',
        }}>
          <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--color-text-primary)', marginBottom: '0.2rem' }}>
            Cover Page Details
          </div>
          <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-tertiary)', margin: '0 0 0.9rem', lineHeight: 1.4 }}>
            Fill in the fields — the A4 preview updates live. Use Print / Save PDF to export Page 1.
          </p>

          {fields.map(f => (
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

          <div style={{ display: 'flex', gap: '1rem', margin: '0.5rem 0 0.65rem' }}>
            <div>
              <label style={labelStyle}>Main colour</label>
              <input type="color" value={state.navy} onChange={e => update('navy', e.target.value)}
                style={{ width: 44, height: 32, padding: 0, border: '1px solid var(--color-border-default)', borderRadius: 6, background: 'var(--color-bg-canvas)', cursor: 'pointer' }} />
            </div>
            <div>
              <label style={labelStyle}>Accent colour</label>
              <input type="color" value={state.orange} onChange={e => update('orange', e.target.value)}
                style={{ width: 44, height: 32, padding: 0, border: '1px solid var(--color-border-default)', borderRadius: 6, background: 'var(--color-bg-canvas)', cursor: 'pointer' }} />
            </div>
          </div>

          <div style={{ marginBottom: '0.9rem' }}>
            <label style={labelStyle}>Logo (PNG, JPG or SVG)</label>
            <input type="file" accept="image/*" onChange={handleLogoChange}
              style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', width: '100%' }} />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={handlePrint}
              style={{
                flex: 1, background: accentColor, color: '#fff', border: 'none',
                borderRadius: 7, padding: '0.6rem 0', fontWeight: 700,
                fontSize: '0.875rem', cursor: 'pointer',
              }}
            >
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleReset}
              style={{
                background: 'var(--color-bg-surface-alt)',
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

        <div ref={stageRef} style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '0.5rem 0', minWidth: 0 }}>
          <div style={{
            width: 794 * scale, height: 1122 * scale,
            boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
            borderRadius: 4, overflow: 'hidden', flexShrink: 0,
          }}>
            <div style={{ width: 794, height: 1122, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <CoverPreview state={state} fields={fields} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
