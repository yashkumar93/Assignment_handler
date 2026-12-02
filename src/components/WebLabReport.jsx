import React, { useState, useEffect } from 'react';
import LabCoverPageBuilder from './LabCoverPageBuilder';

export const LAB_DOC_URL =
  'https://docs.google.com/document/d/17wVHX-8vgR0RaIfhEMjiGxaw6IIrRH1xXB50lCQyvUM/edit?usp=sharing';

/* ── Colour tokens (blue HTML/CSS palette) ── */
const BLUE = '#2563EB';
const BLUE_DARK = '#1D4ED8';
const BLUE_SUBTLE = 'rgba(37,99,235,0.10)';
const BLUE_BORDER = 'rgba(37,99,235,0.28)';
const NAVY = '#1E2D6B';
const EMERALD = '#10B981';
const EMERALD_SUBTLE = 'rgba(16,185,129,0.12)';
const EMERALD_BORDER = 'rgba(16,185,129,0.32)';

/* ── Clipboard helper ── */
async function copyPlainText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

async function copyRichTable(html, plain) {
  try {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return true;
    }
  } catch {
    // Fallback to plain text
  }
  return copyPlainText(plain);
}

/* ── Small crisp SVG icons ── */
function GoogleDocIcon({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#4285F4" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="8" y1="13" x2="16" y2="13" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <line x1="8" y1="17" x2="13" y2="17" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function ExternalLinkIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function CopyIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon({ size = 15, color = 'currentColor' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const DONE_STORAGE_KEY = 'web-lab-practicals-done-v1';
const CHECKLIST_STORAGE_KEY = 'web-lab-checklist-v1';

function loadSetFromStorage(key) {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

/* ══════════════════════════════════════════════════════
   PRACTICAL DETAILS (detailed assignment guide content)
══════════════════════════════════════════════════════ */
const PRACTICALS = [
  {
    n: 1,
    category: 'html',
    badge: 'HTML Basics',
    tags: ['<h1>–<h3>', '<p>', '<ol> / <ul>', '<a href>'],
    title: 'Basic Webpage Construction',
    task: 'Build a basic HTML webpage using headings, paragraphs, lists, and hyperlinks.',
    show: [
      'A proper HTML5 skeleton: <!DOCTYPE html>, <html lang="en">, <head> with <meta charset="UTF-8"> and <title>, and <body>.',
      'Headings in logical hierarchy, from <h1> down to at least <h3>.',
      'Multiple paragraphs (<p>) with meaningful content rather than placeholder text only.',
      'At least one ordered list (<ol>) and one unordered list (<ul>), each containing at least three <li> items.',
      'Hyperlinks (<a href>) to an external website (opening in a new tab with target="_blank"), an internal page section (#id), and an email link (mailto:).',
    ],
    idea: 'A personal "About Me" webpage with an introduction, ordered goals list, unordered hobbies list, and contact/reference links.',
  },
  {
    n: 2,
    category: 'css',
    badge: 'CSS Styling',
    tags: ['Hex Colours', 'Typography', 'background-image'],
    title: 'Text Styling & Backgrounds',
    task: 'Style a webpage using CSS text properties, colours (Hex codes), and background images.',
    show: [
      'CSS text properties: font-family, font-size, font-weight, font-style, text-align, text-decoration, text-transform, line-height, and letter-spacing.',
      'All colours defined using Hex codes (for example #1E2D6B or #F15A22) for text, headings, and backgrounds.',
      'A background image applied to the page or banner section using background-image, background-size, background-repeat, and background-position.',
      'Clear visual contrast so text remains easily readable over the background image (e.g., overlay or shaded container).',
    ],
    idea: 'A travel destination or food blog article featuring a styled hero banner background image and formatted typography.',
  },
  {
    n: 3,
    category: 'css',
    badge: 'Box Model',
    tags: ['border', 'padding', 'margin', 'border-box'],
    title: 'CSS Box Model & Card Layout',
    task: 'Design a card layout demonstrating the CSS Box Model with border, padding, and margin.',
    show: [
      'At least three structured cards arranged neatly side by side or in rows.',
      'Clearly visible padding (inner spacing), border (width, style, colour, and border-radius), and margin (outer spacing between cards).',
      'Explicit width/height sizing with box-sizing: border-box applied.',
      'A concise CSS comment explaining how the total rendered width/height of a card is calculated.',
    ],
    idea: 'Course cards, service plan cards, or team profile cards showing title, description, and an action button.',
  },
  {
    n: 4,
    category: 'html',
    badge: 'HTML5 & Media',
    tags: ['<header>', '<video>', '<audio>', 'Input Types'],
    title: 'Semantic HTML5 & Multimedia',
    task: 'Build an HTML5 webpage using semantic elements, multimedia (video/audio), and new input types.',
    show: [
      'Semantic HTML5 layout landmarks: <header>, <nav>, <main>, <section>, <article>, <aside>, and <footer>.',
      'An image wrapped in <figure> with a descriptive <figcaption>.',
      'Both a <video> and an <audio> player with the controls attribute and nested <source> element.',
      'An HTML5 form demonstrating new input types (email, tel, url, number, date, range, and color) along with required and placeholder attributes.',
    ],
    idea: 'A college workshop or music showcase page with an embedded promo video, audio track, and event registration form.',
  },
  {
    n: 5,
    category: 'css',
    badge: 'Selectors',
    tags: ['.class / #id', ':hover', 'Combinators', 'Specificity'],
    title: 'Advanced CSS Selectors & Specificity',
    task: 'Create a styled page using CSS selectors (class, id, pseudo-classes, combinators) and specificity rules.',
    show: [
      'Basic selectors: element selector, .class selector, #id selector, universal (*), and grouping (h1, h2).',
      'Combinators: descendant (div p), child (ul > li), adjacent sibling (h2 + p), and general sibling (h2 ~ p).',
      'Pseudo-classes: :hover, :focus, :first-child, :last-child, and :nth-child().',
      'A clear specificity demonstration where the same element is targeted by element, class, and ID rules, with a CSS comment explaining which rule wins and why.',
    ],
    idea: 'An interactive navigation bar and styled article feed highlighting different selector behaviours and hover/focus states.',
  },
  {
    n: 6,
    category: 'layout',
    badge: 'Flexbox',
    tags: ['display: flex', 'flex-wrap', 'justify-content', 'gap'],
    title: 'Responsive Product Listing with Flexbox',
    task: 'Build a responsive product listing page using CSS Flexbox properties.',
    show: [
      'A flex container using display: flex, flex-wrap: wrap, and gap.',
      'Alignment properties: justify-content and align-items.',
      'Flex item sizing using flex-grow, flex-shrink, and flex-basis (or the flex shorthand).',
      'At least six product cards, each containing an image, product title, price, and an "Add to Cart" / "Buy Now" button.',
      'Automatic wrapping into fewer columns as the viewport narrows.',
    ],
    idea: 'An e-commerce storefront grid for electronics, sneakers, or books.',
  },
  {
    n: 7,
    category: 'layout',
    badge: 'CSS Grid',
    tags: ['display: grid', 'template-areas', 'fr unit', 'minmax()'],
    title: 'Grid Layouts & Template Areas',
    task: 'Design a magazine-style layout using CSS Grid with template areas, fr unit, and minmax.',
    show: [
      'display: grid paired with grid-template-areas defining named regions (e.g., header, featured, sidebar, articles, footer).',
      'grid-area assigned to each section to place it inside its designated template region.',
      'Track sizing using the fr unit and repeat(auto-fit, minmax(..., 1fr)) for fluid columns.',
      'Consistent gap spacing and a clear editorial / magazine visual hierarchy.',
    ],
    idea: 'A digital tech magazine homepage featuring a hero lead story, sidebar highlights, and multi-column article cards.',
  },
  {
    n: 8,
    category: 'layout',
    badge: 'Positioning',
    tags: ['sticky', 'fixed', 'relative / absolute', 'z-index'],
    title: 'CSS Positioning Techniques',
    task: 'Build a webpage with a sticky header and fixed sidebar using CSS positioning techniques.',
    show: [
      'A top header using position: sticky and top: 0 that remains pinned while scrolling.',
      'A navigation sidebar using position: fixed that stays stationary on screen.',
      'Practical use of position: relative and position: absolute (for instance, a notification badge or tag pinned to a card corner).',
      'Proper z-index layering and content margins/offsets so the fixed sidebar never overlaps main text, plus enough vertical content to scroll.',
    ],
    idea: 'A documentation portal or admin dashboard layout with a fixed left menu and sticky top bar.',
  },
  {
    n: 9,
    category: 'layout',
    badge: 'Responsive',
    tags: ['@media', 'viewport', 'Desktop / Tablet / Mobile'],
    title: 'Responsive Design with Media Queries',
    task: 'Develop a responsive webpage that adapts to desktop, tablet, and mobile using media queries.',
    show: [
      'The viewport meta tag in <head>: <meta name="viewport" content="width=device-width, initial-scale=1.0">.',
      'At least two CSS breakpoints, such as @media (max-width: 1024px) for tablet and @media (max-width: 600px) for mobile.',
      'Noticeable layout adaptations across screen sizes (column count, stacked navigation, scaled font sizes, and responsive images).',
      'Recommended: include three output screenshots (Desktop, Tablet, Mobile) to demonstrate responsiveness clearly.',
    ],
    idea: 'A restaurant, startup, or department landing page that shifts from multi-column desktop layout to single-column mobile layout.',
  },
  {
    n: 10,
    category: 'layout',
    badge: 'Capstone',
    tags: ['HTML5', 'Flexbox', 'CSS Grid', 'GenAI Tools'],
    title: 'Complete Portfolio Website',
    task: 'Build a complete responsive portfolio website using HTML5, CSS Flexbox, Grid, and GenAI tools.',
    show: [
      'Complete sections: Hero / Home, About, Skills, Projects, and Contact, connected by a working navigation bar.',
      'CSS Flexbox for navigation and inner card elements, plus CSS Grid for multi-card project/skill layouts.',
      'Full mobile, tablet, and desktop responsiveness via media queries.',
      'Semantic HTML5 structure throughout.',
      'A brief note (in a CSS/HTML comment or below the question) mentioning which GenAI tool(s) you used and how they assisted your workflow.',
    ],
    idea: 'Your personal developer portfolio — you can build upon and refine your Assessment 1 portfolio project.',
  },
];

const COVER_ITEMS = [
  'College / University name',
  'Subject name',
  'Assignment / Practical file title',
  'Student name',
  'Roll number',
  'Class / Semester',
  "Submitted to (Teacher's name)",
  'Academic session',
];

const FORMAT_RULES = [
  'The cover page must be on the first page.',
  'The index must be on the second page.',
  'Questions must start from the third page.',
  'Each question should have its question number and title.',
  'HTML and CSS code must be provided after the question title.',
  'The output screenshot must appear after the code.',
  'Keep the formatting neat and consistent throughout the document.',
];

const FINAL_CHECKLIST_ITEMS = [
  'Page 1 is the Cover Page containing all 8 required details.',
  'Page 2 is the Index Page table with accurate page numbers.',
  'Question No. 1 begins on Page 3.',
  'All 10 questions are included in order, each displaying its Question No. and Question Name.',
  'Complete HTML Code and complete CSS Code appear immediately after each question title.',
  'A clean output-only screenshot appears immediately after the code for every question.',
  'Typography, spacing, and formatting remain consistent from start to finish.',
];

/* ── Readable typography helpers ── */
const TEXT = { fontSize: '0.98rem', lineHeight: 1.72, color: 'var(--color-text-secondary)' };
const MONO = "'JetBrains Mono', 'Fira Code', Consolas, 'Courier New', monospace";

function buildQuestionTemplate(p) {
  return [
    `Question No. ${p.n}`,
    `Question Name: ${p.title}`,
    '',
    'HTML Code:',
    '<!-- Complete HTML code here -->',
    '',
    'CSS Code:',
    '/* Complete CSS code here */',
    '',
    'Output Screenshot:',
    '[Insert only the final rendered output screenshot here]',
  ].join('\n');
}

function GuideSection({ id, number, title, subtitle, rightSlot, children }) {
  return (
    <section id={id} style={{ marginBottom: '2rem', scrollMarginTop: '5.5rem' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem', minWidth: 0 }}>
          <span style={{
            flexShrink: 0, width: 36, height: 36, borderRadius: 10,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: BLUE, color: '#fff', fontWeight: 800, fontSize: '0.95rem',
            boxShadow: '0 2px 8px rgba(37,99,235,0.28)',
          }}>{number}</span>
          <div>
            <h2 style={{ fontSize: 'clamp(1.2rem, 2.4vw, 1.45rem)', fontWeight: 800, color: 'var(--color-text-primary)', margin: 0, lineHeight: 1.25 }}>{title}</h2>
            {subtitle && <p style={{ ...TEXT, margin: '0.2rem 0 0', fontSize: '0.92rem' }}>{subtitle}</p>}
          </div>
        </div>
        {rightSlot}
      </div>
      {children}
    </section>
  );
}

function Panel({ children, style, className = '' }) {
  return (
    <div
      className={className}
      style={{
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border-default)',
        borderRadius: 14,
        padding: '1.25rem 1.45rem',
        boxShadow: 'var(--shadow-card)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Bullet({ children, color = BLUE }) {
  return (
    <li style={{ ...TEXT, display: 'flex', gap: '0.65rem', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
      <svg style={{ marginTop: 6, flexShrink: 0 }} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
      <span>{children}</span>
    </li>
  );
}

function PageTag({ children }) {
  return (
    <span style={{
      display: 'inline-block', background: BLUE_SUBTLE, color: BLUE, border: `1px solid ${BLUE_BORDER}`,
      borderRadius: 999, padding: '0.18rem 0.7rem', fontSize: '0.74rem', fontWeight: 800,
      letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.55rem',
    }}>{children}</span>
  );
}

function CodeBlock({ lang, children }) {
  return (
    <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid #1f2937', margin: '0.35rem 0 1rem' }}>
      <div style={{ background: '#111827', color: '#9CA3AF', fontSize: '0.73rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '0.4rem 0.9rem', borderBottom: '1px solid #1f2937' }}>{lang}</div>
      <pre style={{ margin: 0, background: '#0B1220', color: '#E5E7EB', padding: '0.85rem 1rem', fontFamily: MONO, fontSize: '0.84rem', lineHeight: 1.6, overflowX: 'auto', whiteSpace: 'pre' }}>{children}</pre>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   MAIN WebLabReport COMPONENT
══════════════════════════════════════════════════════ */
export default function WebLabReport({ studentName, onBackToAssessments }) {
  const [activeTab, setActiveTab] = useState('guide');
  const [expandedSet, setExpandedSet] = useState(() => new Set(PRACTICALS.map(p => p.n)));
  const [doneSet, setDoneSet] = useState(() => loadSetFromStorage(DONE_STORAGE_KEY));
  const [checkedSet, setCheckedSet] = useState(() => loadSetFromStorage(CHECKLIST_STORAGE_KEY));
  const [filterCat, setFilterCat] = useState('all');
  const [templateQ, setTemplateQ] = useState(1);

  const [copiedDoc, setCopiedDoc] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(false);
  const [copiedTemplateKey, setCopiedTemplateKey] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify([...doneSet]));
    } catch { /* ignore */ }
  }, [doneSet]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify([...checkedSet]));
    } catch { /* ignore */ }
  }, [checkedSet]);

  const toggleQ = (n) => {
    setExpandedSet(prev => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };

  const toggleDone = (n, e) => {
    e.stopPropagation();
    setDoneSet(prev => {
      const next = new Set(prev);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });
  };

  const toggleChecklist = (idx) => {
    setCheckedSet(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const visiblePracticals = PRACTICALS.filter(p => {
    if (filterCat === 'all') return true;
    if (filterCat === 'remaining') return !doneSet.has(p.n);
    return p.category === filterCat;
  });

  const allVisibleExpanded = visiblePracticals.length > 0 && visiblePracticals.every(p => expandedSet.has(p.n));
  const toggleAllVisible = () => {
    setExpandedSet(prev => {
      const next = new Set(prev);
      if (allVisibleExpanded) {
        visiblePracticals.forEach(p => next.delete(p.n));
      } else {
        visiblePracticals.forEach(p => next.add(p.n));
      }
      return next;
    });
  };

  const handleCopyDocLink = async () => {
    const ok = await copyPlainText(LAB_DOC_URL);
    if (ok) {
      setCopiedDoc(true);
      setTimeout(() => setCopiedDoc(false), 2200);
    }
  };

  const handleCopyIndexTable = async () => {
    const plainRows = [
      'Serial No.\tQuestion No.\tQuestion Name\tPage No.',
      ...PRACTICALS.map((p, i) => `${i + 1}\tQuestion No. ${p.n}\t${p.title}\t`),
    ].join('\n');

    const htmlRows = PRACTICALS.map((p, i) =>
      `<tr><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">${i + 1}</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">Question No. ${p.n}</td><td style="border:1px solid #cbd5e1;padding:6px 10px;">${p.title}</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;"></td></tr>`
    ).join('');

    const html = `<table style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:11pt;"><thead><tr style="background:#1E2D6B;color:#ffffff;"><th style="border:1px solid #1E2D6B;padding:8px 10px;">Serial No.</th><th style="border:1px solid #1E2D6B;padding:8px 10px;">Question No.</th><th style="border:1px solid #1E2D6B;padding:8px 10px;text-align:left;">Question Name</th><th style="border:1px solid #1E2D6B;padding:8px 10px;">Page No.</th></tr></thead><tbody>${htmlRows}</tbody></table>`;

    const ok = await copyRichTable(html, plainRows);
    if (ok) {
      setCopiedIndex(true);
      setTimeout(() => setCopiedIndex(false), 2400);
    }
  };

  const handleCopyQuestionTemplate = async (p, key) => {
    const ok = await copyPlainText(buildQuestionTemplate(p));
    if (ok) {
      setCopiedTemplateKey(key);
      setTimeout(() => setCopiedTemplateKey(null), 2200);
    }
  };

  const jumpTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openCover = () => {
    setActiveTab('cover');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const doneCount = doneSet.size;
  const donePct = Math.round((doneCount / PRACTICALS.length) * 100);
  const checkedCount = checkedSet.size;
  const activeTemplatePractical = PRACTICALS.find(p => p.n === templateQ) || PRACTICALS[0];

  const TOC = [
    ['lab-doc-card', 'Google Doc Reference'],
    ['lab-overview', 'Overview'],
    ['lab-practicals', 'The 10 Practicals'],
    ['lab-structure', 'Document Format'],
    ['lab-page1', 'Page 1 – Cover'],
    ['lab-page2', 'Page 2 – Index'],
    ['lab-page3', 'Page 3+ – Questions'],
    ['lab-rules', 'Formatting Rules'],
    ['lab-checklist', 'Final Checklist'],
  ];

  const FILTER_OPTIONS = [
    { id: 'all', label: `All (${PRACTICALS.length})` },
    { id: 'html', label: 'HTML & HTML5' },
    { id: 'css', label: 'CSS & Box Model' },
    { id: 'layout', label: 'Layout & Responsive' },
    { id: 'remaining', label: `Remaining (${PRACTICALS.length - doneCount})` },
  ];

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '1.25rem 1rem 3rem' }}>
      <style>{`
        .wlr-pill-btn {
          background: var(--color-bg-surface-alt);
          border: 1px solid var(--color-border-default);
          border-radius: 999px;
          padding: 0.34rem 0.82rem;
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--color-text-primary);
          cursor: pointer;
          transition: border-color 150ms ease, background-color 150ms ease, color 150ms ease, transform 150ms ease;
        }
        .wlr-pill-btn:hover {
          border-color: ${BLUE};
          color: ${BLUE};
          transform: translateY(-1px);
        }
        .wlr-structure-card {
          text-align: left;
          cursor: pointer;
          background: var(--color-bg-surface);
          border: 1px solid var(--color-border-default);
          border-radius: 14px;
          padding: 1.15rem 1.25rem;
          position: relative;
          box-shadow: var(--shadow-card);
          transition: border-color 160ms ease, box-shadow 160ms ease, transform 160ms ease;
        }
        .wlr-structure-card:hover {
          border-color: ${BLUE};
          box-shadow: var(--shadow-card-hover);
          transform: translateY(-2px);
        }
        .wlr-hero-primary {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: #ffffff;
          color: ${NAVY};
          border: none;
          border-radius: 10px;
          padding: 0.65rem 1.15rem;
          font-weight: 700;
          font-size: 0.9rem;
          text-decoration: none;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(0,0,0,0.18);
          transition: transform 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
        }
        .wlr-hero-primary:hover {
          background: #EFF6FF;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(0,0,0,0.24);
        }
        .wlr-hero-secondary {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          background: rgba(255,255,255,0.12);
          color: #ffffff;
          border: 1px solid rgba(255,255,255,0.28);
          border-radius: 10px;
          padding: 0.63rem 1.05rem;
          font-weight: 600;
          font-size: 0.88rem;
          cursor: pointer;
          transition: background-color 150ms ease, border-color 150ms ease, transform 150ms ease;
        }
        .wlr-hero-secondary:hover {
          background: rgba(255,255,255,0.22);
          border-color: rgba(255,255,255,0.45);
          transform: translateY(-1px);
        }
        .wlr-doc-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: ${BLUE};
          color: #ffffff;
          border: none;
          border-radius: 9px;
          padding: 0.62rem 1.1rem;
          font-weight: 700;
          font-size: 0.88rem;
          text-decoration: none;
          cursor: pointer;
          transition: background-color 150ms ease, transform 150ms ease;
        }
        .wlr-doc-cta:hover {
          background: ${BLUE_DARK};
          transform: translateY(-1px);
        }
        .wlr-subtle-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.42rem;
          background: var(--color-bg-surface-alt);
          color: var(--color-text-primary);
          border: 1px solid var(--color-border-default);
          border-radius: 9px;
          padding: 0.56rem 0.9rem;
          font-weight: 600;
          font-size: 0.84rem;
          cursor: pointer;
          transition: border-color 150ms ease, color 150ms ease, background-color 150ms ease;
        }
        .wlr-subtle-btn:hover {
          border-color: ${BLUE};
          color: ${BLUE};
        }
        .wlr-practical-body {
          padding: 0 1.2rem 1.15rem calc(1.2rem + 42px + 1rem);
        }
        @media (max-width: 640px) {
          .wlr-practical-body {
            padding: 0 1rem 1.1rem 1rem;
          }
        }
      `}</style>

      {/* ── Back button ── */}
      <button
        onClick={onBackToAssessments}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
          background: 'none', border: 'none', cursor: 'pointer',
          color: BLUE, fontWeight: 600, fontSize: '0.9rem',
          padding: '0.25rem 0', marginBottom: '0.95rem',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back to Assessments
      </button>

      {/* ── Hero Banner ── */}
      <div style={{
        background: `linear-gradient(135deg, ${NAVY} 0%, #1d3d85 58%, #2563EB 100%)`,
        borderRadius: 18, padding: 'clamp(1.4rem, 3.8vw, 2.25rem)', marginBottom: '1.15rem',
        color: '#fff', position: 'relative', overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(30,45,107,0.22)',
      }}>
        <div style={{ position: 'absolute', top: -60, right: -40, width: 240, height: 240, borderRadius: '50%', background: 'rgba(147,197,253,0.16)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -80, right: 120, width: 180, height: 180, borderRadius: '50%', background: 'rgba(241,90,34,0.14)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
            background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)',
            borderRadius: 999, padding: '0.28rem 0.85rem', fontSize: '0.76rem', fontWeight: 700,
            letterSpacing: '0.06em', textTransform: 'uppercase', color: '#DBEAFE', marginBottom: '0.85rem',
          }}>
            Web Dev Lab Report · HTML &amp; CSS Track
          </div>

          <h1 style={{ fontSize: 'clamp(1.7rem, 4.2vw, 2.5rem)', fontWeight: 800, margin: '0 0 0.35rem', lineHeight: 1.15, color: '#fff' }}>
            Web Development Lab Assignments
          </h1>
          <p style={{ fontSize: '1.06rem', color: '#DBEAFE', margin: '0 0 1rem', fontWeight: 500, maxWidth: 680 }}>
            Practical Course Assignments &amp; Experiments — Complete 10-practical handbook, formatting template, Google Docs reference, and A4 Cover Page Builder.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1.25rem' }}>
            {[
              '10 Practicals',
              'Web Application Development',
              'Page 1 Cover → Page 2 Index → Page 3+ Questions',
              'HTML + CSS + Output Screenshot',
            ].map(t => (
              <span key={t} style={{
                background: 'rgba(255,255,255,0.11)', border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: 999, padding: '0.3rem 0.75rem', fontSize: '0.81rem', color: '#EFF6FF', fontWeight: 500,
              }}>
                {t}
              </span>
            ))}
          </div>

          {/* Primary Hero Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <a
              href={LAB_DOC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wlr-hero-primary"
            >
              <GoogleDocIcon size={18} />
              <span>Open Lab Google Doc</span>
              <ExternalLinkIcon size={14} />
            </a>

            <button onClick={handleCopyDocLink} className="wlr-hero-secondary" type="button">
              {copiedDoc ? <CheckIcon size={15} color="#86EFAC" /> : <CopyIcon size={15} />}
              <span>{copiedDoc ? 'Doc Link Copied!' : 'Copy Doc Link'}</span>
            </button>

            <button onClick={openCover} className="wlr-hero-secondary" type="button">
              <span>Build Cover Page (Page 1) →</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Tabs & Quick Doc Link Row ── */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.15rem',
      }}>
        <div style={{
          display: 'inline-flex', gap: '0.25rem', flexWrap: 'wrap',
          background: 'var(--color-bg-surface)', border: '1px solid var(--color-border-default)',
          borderRadius: 10, padding: '0.28rem',
        }}>
          <button
            onClick={() => setActiveTab('guide')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.5rem 1.05rem', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: '0.88rem',
              background: activeTab === 'guide' ? BLUE : 'transparent',
              color: activeTab === 'guide' ? '#fff' : 'var(--color-text-secondary)',
            }}
          >
            <span>Detailed Lab Guide</span>
            <span style={{
              fontSize: '0.72rem', fontWeight: 800, padding: '0.1rem 0.48rem', borderRadius: 999,
              background: activeTab === 'guide' ? 'rgba(255,255,255,0.22)' : BLUE_SUBTLE,
              color: activeTab === 'guide' ? '#fff' : BLUE,
            }}>
              {doneCount}/10
            </span>
          </button>

          <button
            onClick={() => setActiveTab('cover')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.5rem 1.05rem', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: '0.88rem',
              background: activeTab === 'cover' ? BLUE : 'transparent',
              color: activeTab === 'cover' ? '#fff' : 'var(--color-text-secondary)',
            }}
          >
            <span>Cover Page Builder (Page 1)</span>
          </button>
        </div>

        <a
          href={LAB_DOC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="wlr-subtle-btn"
          style={{ textDecoration: 'none' }}
        >
          <GoogleDocIcon size={16} />
          <span>Lab Reference Doc</span>
          <ExternalLinkIcon size={13} />
        </a>
      </div>

      {activeTab === 'guide' && (
        <div>
          {/* ── Prominent Google Docs Reference & Template Card ── */}
          <div
            id="lab-doc-card"
            style={{
              scrollMarginTop: '5.5rem',
              background: 'var(--color-bg-surface)',
              border: `1.5px solid ${BLUE_BORDER}`,
              borderLeft: `5px solid ${BLUE}`,
              borderRadius: 14,
              padding: '1.15rem 1.35rem',
              marginBottom: '1.15rem',
              boxShadow: 'var(--shadow-card)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem', flex: '1 1 320px' }}>
              <div style={{
                width: 44, height: 44, borderRadius: 11, flexShrink: 0,
                background: BLUE_SUBTLE, color: BLUE, border: `1px solid ${BLUE_BORDER}`,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <GoogleDocIcon size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.02rem', color: 'var(--color-text-primary)' }}>
                    Official Lab Assignment Document (Google Docs)
                  </span>
                  <span style={{
                    fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                    padding: '0.14rem 0.55rem', borderRadius: 999,
                    background: BLUE_SUBTLE, color: BLUE, border: `1px solid ${BLUE_BORDER}`,
                  }}>
                    Reference / Template
                  </span>
                </div>
                <p style={{ ...TEXT, margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>
                  Open the shared Google Doc to view the lab assignment document directly. To prepare your own copy, click <strong>File → Make a copy</strong> inside Google Docs and follow the exact Page 1 → Page 2 → Page 3+ sequence below.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <a
                href={LAB_DOC_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="wlr-doc-cta"
              >
                <GoogleDocIcon size={16} />
                <span>Open in Google Docs</span>
                <ExternalLinkIcon size={14} />
              </a>
              <button onClick={handleCopyDocLink} className="wlr-subtle-btn" type="button">
                {copiedDoc ? <CheckIcon size={14} color={EMERALD} /> : <CopyIcon size={14} />}
                <span>{copiedDoc ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* ── Quick Navigation ── */}
          <Panel style={{ marginBottom: '1.75rem', padding: '0.95rem 1.2rem' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '0.55rem' }}>
              Quick Navigation
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {TOC.map(([id, label]) => (
                <button key={id} onClick={() => jumpTo(id)} className="wlr-pill-btn" type="button">
                  {label}
                </button>
              ))}
            </div>
          </Panel>

          {/* ── 1. Overview ── */}
          <GuideSection id="lab-overview" number="1" title="Overview" subtitle="What this lab file covers and how your final document should be structured.">
            <Panel>
              <p style={{ ...TEXT, marginTop: 0, marginBottom: '0.75rem' }}>
                This lab manual covers <strong>10 Practical Course Assignments &amp; Experiments</strong> for the subject <strong>Web Application Development</strong>.
                Starting with fundamental HTML document structure, each practical builds a core web development skill until you complete a full, responsive portfolio website.
              </p>
              <p style={{ ...TEXT, margin: 0 }}>
                For every experiment, you must include your complete <strong>HTML Code</strong>, complete <strong>CSS Code</strong>, and a clean <strong>Output Screenshot</strong> of the rendered webpage. All 10 practicals must be compiled into <strong>one single neat document</strong> following this exact three-part page order:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.7rem', marginTop: '1rem' }}>
                {[
                  ['Page 1', 'Cover Page', 'lab-page1'],
                  ['Page 2', 'Index Page', 'lab-page2'],
                  ['Page 3 Onwards', 'Questions 1 – 10', 'lab-page3'],
                ].map(([k, v, target]) => (
                  <button
                    key={k}
                    onClick={() => jumpTo(target)}
                    type="button"
                    style={{
                      textAlign: 'left', cursor: 'pointer',
                      background: BLUE_SUBTLE, border: `1px solid ${BLUE_BORDER}`,
                      borderRadius: 10, padding: '0.8rem 1rem',
                    }}
                  >
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: BLUE, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{k}</div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.15rem' }}>{v} →</div>
                  </button>
                ))}
              </div>
            </Panel>
          </GuideSection>

          {/* ── 2. The 10 Practicals (with interactive progress tracker & filters) ── */}
          <GuideSection
            id="lab-practicals"
            number="2"
            title="Practical Course Assignments & Experiments"
            subtitle="Detailed requirements, suggested topics, and personal progress tracker for all 10 lab questions."
          >
            {/* Progress Bar Card */}
            <Panel style={{ marginBottom: '0.85rem', padding: '1rem 1.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--color-text-primary)' }}>
                    Your Lab Progress
                  </span>
                  <span style={{
                    fontSize: '0.78rem', fontWeight: 700, padding: '0.15rem 0.6rem', borderRadius: 999,
                    background: doneCount === 10 ? EMERALD_SUBTLE : BLUE_SUBTLE,
                    color: doneCount === 10 ? '#059669' : BLUE,
                    border: `1px solid ${doneCount === 10 ? EMERALD_BORDER : BLUE_BORDER}`,
                  }}>
                    {doneCount} / {PRACTICALS.length} completed ({donePct}%)
                  </span>
                </div>
                {doneCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setDoneSet(new Set())}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-tertiary)',
                    }}
                  >
                    Reset progress
                  </button>
                )}
              </div>
              <div style={{
                width: '100%', height: 8, borderRadius: 999,
                background: 'var(--color-bg-surface-alt)', overflow: 'hidden',
                border: '1px solid var(--color-border-subtle)',
              }}>
                <div style={{
                  width: `${donePct}%`, height: '100%', borderRadius: 999,
                  background: doneCount === 10 ? EMERALD : `linear-gradient(90deg, ${BLUE}, #3B82F6)`,
                  transition: 'width 260ms ease',
                }} />
              </div>
            </Panel>

            {/* Filter & Expand Toolbar */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.85rem',
            }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {FILTER_OPTIONS.map(opt => {
                  const active = filterCat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFilterCat(opt.id)}
                      style={{
                        padding: '0.35rem 0.78rem', borderRadius: 999, fontSize: '0.81rem', fontWeight: 600, cursor: 'pointer',
                        background: active ? BLUE : 'var(--color-bg-surface)',
                        color: active ? '#fff' : 'var(--color-text-secondary)',
                        border: `1px solid ${active ? BLUE : 'var(--color-border-default)'}`,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={toggleAllVisible}
                className="wlr-subtle-btn"
                style={{ padding: '0.38rem 0.82rem', fontSize: '0.81rem' }}
              >
                {allVisibleExpanded ? 'Collapse All' : `Expand All (${visiblePracticals.length})`}
              </button>
            </div>

            {visiblePracticals.length === 0 ? (
              <Panel style={{ textAlign: 'center', padding: '2rem 1.25rem' }}>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#059669', marginBottom: '0.35rem' }}>
                  All 10 Practicals Marked Complete!
                </div>
                <p style={{ ...TEXT, margin: '0 0 0.85rem', fontSize: '0.92rem' }}>
                  Switch back to &ldquo;All (10)&rdquo; to review any question or move down to the Final Checklist.
                </p>
                <button type="button" onClick={() => setFilterCat('all')} className="wlr-doc-cta">
                  Show All 10 Practicals
                </button>
              </Panel>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {visiblePracticals.map(p => {
                  const open = expandedSet.has(p.n);
                  const isDone = doneSet.has(p.n);
                  const copyKey = `card-${p.n}`;
                  const isCopied = copiedTemplateKey === copyKey;

                  return (
                    <div key={p.n} style={{
                      background: 'var(--color-bg-surface)',
                      border: `1px solid ${isDone ? EMERALD_BORDER : open ? BLUE_BORDER : 'var(--color-border-default)'}`,
                      borderLeft: `4px solid ${isDone ? EMERALD : BLUE}`,
                      borderRadius: 12,
                      overflow: 'hidden',
                      boxShadow: 'var(--shadow-card)',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', paddingRight: '0.85rem' }}>
                        <button
                          type="button"
                          onClick={() => toggleQ(p.n)}
                          aria-expanded={open}
                          style={{
                            flex: 1, display: 'flex', alignItems: 'flex-start', gap: '0.9rem',
                            padding: '0.95rem 0.75rem 0.95rem 1.1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                          }}
                        >
                          <span style={{
                            flexShrink: 0, width: 40, height: 40, borderRadius: '50%',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            background: isDone ? EMERALD_SUBTLE : BLUE_SUBTLE,
                            color: isDone ? '#059669' : BLUE,
                            border: `1.5px solid ${isDone ? EMERALD_BORDER : BLUE_BORDER}`,
                            fontWeight: 800, fontSize: '0.9rem', marginTop: 2,
                          }}>
                            {isDone ? <CheckIcon size={18} color="#059669" /> : String(p.n).padStart(2, '0')}
                          </span>
                          <span style={{ flex: 1, minWidth: 0 }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.74rem', fontWeight: 800, color: isDone ? '#059669' : BLUE, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                                Question No. {p.n}
                              </span>
                              <span style={{
                                fontSize: '0.7rem', fontWeight: 700, padding: '0.1rem 0.5rem', borderRadius: 999,
                                background: 'var(--color-bg-surface-alt)', color: 'var(--color-text-secondary)',
                                border: '1px solid var(--color-border-default)',
                              }}>
                                {p.badge}
                              </span>
                            </span>
                            <span style={{
                              display: 'block', fontSize: '1.05rem', fontWeight: 700,
                              color: 'var(--color-text-primary)', marginTop: 2,
                            }}>
                              {p.title}
                            </span>
                            <span style={{ display: 'block', fontSize: '0.92rem', color: 'var(--color-text-secondary)', marginTop: 2, lineHeight: 1.55 }}>
                              {p.task}
                            </span>
                          </span>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                            style={{ flexShrink: 0, marginTop: 10, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </button>

                        {/* Mark Done toggle button */}
                        <button
                          type="button"
                          onClick={(e) => toggleDone(p.n, e)}
                          title={isDone ? 'Mark as incomplete' : 'Mark practical as done'}
                          style={{
                            flexShrink: 0,
                            display: 'inline-flex', alignItems: 'center', gap: '0.35rem',
                            padding: '0.38rem 0.7rem', borderRadius: 8, cursor: 'pointer',
                            fontSize: '0.78rem', fontWeight: 700,
                            background: isDone ? EMERALD_SUBTLE : 'var(--color-bg-surface-alt)',
                            color: isDone ? '#059669' : 'var(--color-text-secondary)',
                            border: `1px solid ${isDone ? EMERALD_BORDER : 'var(--color-border-default)'}`,
                          }}
                        >
                          <span style={{
                            width: 14, height: 14, borderRadius: 4,
                            border: `1.5px solid ${isDone ? EMERALD : 'var(--color-border-strong)'}`,
                            background: isDone ? EMERALD : 'transparent',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            {isDone && <CheckIcon size={10} color="#fff" />}
                          </span>
                          <span>{isDone ? 'Done' : 'Mark Done'}</span>
                        </button>
                      </div>

                      {open && (
                        <div className="wlr-practical-body">
                          {/* Key concept tags */}
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.7rem' }}>
                            {p.tags.map(tag => (
                              <code key={tag} style={{
                                fontFamily: MONO, fontSize: '0.76rem', fontWeight: 600,
                                background: BLUE_SUBTLE, color: BLUE,
                                border: `1px solid ${BLUE_BORDER}`,
                                borderRadius: 6, padding: '0.14rem 0.5rem',
                              }}>
                                {tag}
                              </code>
                            ))}
                          </div>

                          <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-text-primary)', marginBottom: '0.45rem' }}>
                            What your code must demonstrate
                          </div>
                          <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 0.85rem' }}>
                            {p.show.map((s, i) => <Bullet key={i} color={isDone ? EMERALD : BLUE}>{s}</Bullet>)}
                          </ul>

                          <div style={{
                            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                            gap: '0.75rem', flexWrap: 'wrap',
                            background: 'var(--color-bg-surface-alt)',
                            border: '1px dashed var(--color-border-strong)',
                            borderRadius: 10, padding: '0.7rem 0.9rem',
                          }}>
                            <div style={{ ...TEXT, fontSize: '0.9rem', flex: '1 1 260px' }}>
                              <strong>Suggested topic:</strong> {p.idea}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyQuestionTemplate(p, copyKey)}
                              className="wlr-subtle-btn"
                              style={{ padding: '0.38rem 0.72rem', fontSize: '0.78rem', background: 'var(--color-bg-surface)' }}
                            >
                              {isCopied ? <CheckIcon size={13} color={EMERALD} /> : <CopyIcon size={13} />}
                              <span>{isCopied ? 'Copied Q' + p.n + ' Template!' : 'Copy Q' + p.n + ' Template'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </GuideSection>

          {/* ── 3. Exact Document Format ── */}
          <GuideSection id="lab-structure" number="3" title="Exact Document Format" subtitle="Your submission must follow this exact page-by-page structure.">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
              {[
                { tag: 'Page 1', title: 'Cover Page', body: 'College/University name, Subject name, File title, Student name, Roll number, Class/Semester, Submitted to, and Academic session.', target: 'lab-page1' },
                { tag: 'Page 2', title: 'Index Page', body: 'A structured index table containing Serial number, Question number, Question name, and Page number.', target: 'lab-page2' },
                { tag: 'Page 3 Onwards', title: 'Questions', body: 'Each question in sequence: Question number, Question name, HTML Code, CSS Code, and Output Screenshot.', target: 'lab-page3' },
              ].map((c, i) => (
                <button key={c.tag} type="button" onClick={() => jumpTo(c.target)} className="wlr-structure-card">
                  <PageTag>{c.tag}</PageTag>
                  <div style={{ fontSize: '1.12rem', fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: '0.3rem' }}>{c.title}</div>
                  <div style={{ ...TEXT, fontSize: '0.91rem', lineHeight: 1.58 }}>{c.body}</div>
                  {i < 2 && <span aria-hidden="true" style={{ position: 'absolute', right: 14, top: 14, color: 'var(--color-text-tertiary)', fontWeight: 800 }}>→</span>}
                </button>
              ))}
            </div>
          </GuideSection>

          {/* ── 4. Page 1 – Cover Page ── */}
          <GuideSection id="lab-page1" number="4" title="Page 1 – Cover Page" subtitle="Must appear on the very first page of your submission.">
            <Panel>
              <p style={{ ...TEXT, marginTop: 0, marginBottom: '0.85rem' }}>
                Your Cover Page must clearly present these <strong>8 required details</strong>:
              </p>
              <ol style={{ margin: '0 0 1rem', paddingLeft: 0, listStyle: 'none', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.5rem' }}>
                {COVER_ITEMS.map((c, i) => (
                  <li key={c} style={{
                    display: 'flex', alignItems: 'center', gap: '0.7rem',
                    background: 'var(--color-bg-surface-alt)',
                    border: '1px solid var(--color-border-default)',
                    borderRadius: 10, padding: '0.62rem 0.85rem',
                  }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: '50%', background: BLUE, color: '#fff',
                      fontSize: '0.78rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>{i + 1}</span>
                    <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>{c}</span>
                  </li>
                ))}
              </ol>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
                background: BLUE_SUBTLE, border: `1px solid ${BLUE_BORDER}`, borderRadius: 12, padding: '0.9rem 1.1rem',
              }}>
                <span style={{ ...TEXT, fontSize: '0.92rem', color: 'var(--color-text-primary)', flex: '1 1 280px' }}>
                  <strong>Save time:</strong> Use the built-in Cover Page Builder tab to generate an A4 Geeta University cover page with all 8 fields ready to print or save as PDF.
                </span>
                <button type="button" onClick={openCover} className="wlr-doc-cta">
                  Open Cover Page Builder →
                </button>
              </div>
            </Panel>
          </GuideSection>

          {/* ── 5. Page 2 – Index Page ── */}
          <GuideSection
            id="lab-page2"
            number="5"
            title="Page 2 – Index Page"
            subtitle="Must appear exclusively on the second page."
            rightSlot={
              <button type="button" onClick={handleCopyIndexTable} className="wlr-subtle-btn">
                {copiedIndex ? <CheckIcon size={14} color={EMERALD} /> : <CopyIcon size={14} />}
                <span>{copiedIndex ? 'Index Table Copied!' : 'Copy Table for Google Docs'}</span>
              </button>
            }
          >
            <Panel>
              <p style={{ ...TEXT, marginTop: 0, marginBottom: '0.9rem' }}>
                Create an index table containing four columns: <strong>Serial number</strong>, <strong>Question number</strong>, <strong>Question name</strong>, and <strong>Page number</strong>. Click <em>Copy Table for Google Docs</em> above to paste this exact table straight into your document, then fill in page numbers after assembling Questions 1–10.
              </p>
              <div style={{ overflowX: 'auto', border: '1px solid var(--color-border-default)', borderRadius: 10 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560, fontSize: '0.93rem' }}>
                  <thead>
                    <tr style={{ background: NAVY, color: '#fff' }}>
                      {['Serial No.', 'Question No.', 'Question Name', 'Page No.'].map(h => (
                        <th key={h} style={{ padding: '0.72rem 0.9rem', textAlign: h === 'Question Name' ? 'left' : 'center', fontWeight: 700, fontSize: '0.84rem', letterSpacing: '0.04em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {PRACTICALS.map((p, i) => (
                      <tr key={p.n} style={{ background: i % 2 ? 'var(--color-bg-surface-alt)' : 'var(--color-bg-surface)', borderTop: '1px solid var(--color-border-default)' }}>
                        <td style={{ padding: '0.6rem 0.9rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>{i + 1}</td>
                        <td style={{ padding: '0.6rem 0.9rem', textAlign: 'center', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Question No. {p.n}</td>
                        <td style={{ padding: '0.6rem 0.9rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>{p.title}</td>
                        <td style={{ padding: '0.6rem 0.9rem', textAlign: 'center', color: 'var(--color-text-tertiary)' }}>____</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </GuideSection>

          {/* ── 6. Page 3 Onwards – Questions ── */}
          <GuideSection id="lab-page3" number="6" title="Page 3 Onwards – Questions" subtitle="Questions must start from the third page and follow this exact sequence.">
            <Panel style={{ marginBottom: '0.85rem', padding: '0.95rem 1.2rem' }}>
              <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                {['Question No.', 'Question Name', 'HTML Code', 'CSS Code', 'Output Screenshot'].map((s, i) => (
                  <li key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ background: BLUE_SUBTLE, color: BLUE, border: `1px solid ${BLUE_BORDER}`, borderRadius: 999, padding: '0.32rem 0.8rem', fontWeight: 700, fontSize: '0.86rem' }}>{i + 1}. {s}</span>
                    {i < 4 && <span aria-hidden="true" style={{ color: 'var(--color-text-tertiary)', fontWeight: 800 }}>→</span>}
                  </li>
                ))}
              </ol>
            </Panel>

            {/* Interactive Sample Template Card */}
            <div style={{
              background: '#fff', color: '#1B2340', border: '1px solid #D5DAE6',
              borderRadius: 12, boxShadow: '0 6px 24px rgba(15,23,42,0.09)',
              padding: 'clamp(1.15rem, 3.2vw, 2rem)',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.9rem',
                paddingBottom: '0.75rem', borderBottom: '1px solid #E2E8F0',
              }}>
                <div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B' }}>
                    Required Question Layout Template
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <select
                    aria-label="Preview question template"
                    value={templateQ}
                    onChange={(e) => setTemplateQ(Number(e.target.value))}
                    style={{
                      padding: '0.38rem 0.65rem', borderRadius: 7,
                      border: '1px solid #CBD5E1', background: '#F8FAFC',
                      color: '#1E293B', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    {PRACTICALS.map(p => (
                      <option key={p.n} value={p.n}>Q{p.n}: {p.title}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleCopyQuestionTemplate(activeTemplatePractical, 'main-template')}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                      padding: '0.4rem 0.8rem', borderRadius: 7, border: 'none',
                      background: BLUE, color: '#fff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    {copiedTemplateKey === 'main-template' ? <CheckIcon size={13} color="#fff" /> : <CopyIcon size={13} />}
                    <span>{copiedTemplateKey === 'main-template' ? 'Template Copied!' : 'Copy Template'}</span>
                  </button>
                </div>
              </div>

              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: NAVY, margin: '0 0 0.25rem' }}>
                Question No. {activeTemplatePractical.n}
              </h3>
              <p style={{ fontSize: '1.02rem', margin: '0 0 1.1rem', color: '#1B2340' }}>
                <strong>Question Name:</strong> {activeTemplatePractical.title}
              </p>

              <div style={{ fontWeight: 800, color: NAVY, fontSize: '0.96rem' }}>HTML Code:</div>
              <CodeBlock lang="HTML">{`<!-- Complete HTML code for Question No. ${activeTemplatePractical.n} here -->`}</CodeBlock>

              <div style={{ fontWeight: 800, color: NAVY, fontSize: '0.96rem' }}>CSS Code:</div>
              <CodeBlock lang="CSS">{`/* Complete CSS code for Question No. ${activeTemplatePractical.n} here */`}</CodeBlock>

              <div style={{ fontWeight: 800, color: NAVY, fontSize: '0.96rem', marginBottom: '0.4rem' }}>Output Screenshot:</div>
              <div style={{
                border: '2px dashed #CBD5E1', borderRadius: 10, padding: '1.6rem 1rem',
                textAlign: 'center', color: '#475569', background: '#F8FAFC', fontSize: '0.94rem', lineHeight: 1.6,
              }}>
                Insert <strong>only</strong> the final output screen screenshot here.<br />
                <span style={{ fontSize: '0.85rem', color: '#64748B' }}>
                  Do not include code editor screenshots, browser toolbars, or unnecessary images.
                </span>
              </div>
            </div>

            {/* Screenshot Do / Don't */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem', marginTop: '0.9rem' }}>
              <Panel style={{ borderTop: '4px solid #10B981' }}>
                <div style={{ fontWeight: 800, color: '#059669', marginBottom: '0.55rem', fontSize: '0.98rem' }}>Output Screenshot: Do</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  <Bullet color="#10B981">Insert only the final rendered webpage output screen screenshot.</Bullet>
                  <Bullet color="#10B981">Crop tightly to the webpage viewport so the result is crisp and legible.</Bullet>
                  <Bullet color="#10B981">For Question 9 (Media Queries), capture desktop, tablet, and mobile views.</Bullet>
                </ul>
              </Panel>
              <Panel style={{ borderTop: '4px solid #EF4444' }}>
                <div style={{ fontWeight: 800, color: '#DC2626', marginBottom: '0.55rem', fontSize: '0.98rem' }}>Output Screenshot: Don&apos;t</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  <Bullet color="#EF4444">Do not include code editor (VS Code) screenshots.</Bullet>
                  <Bullet color="#EF4444">Do not include browser toolbars, tabs, bookmarks bar, or OS taskbar.</Bullet>
                  <Bullet color="#EF4444">Do not insert unnecessary or unrelated images.</Bullet>
                </ul>
              </Panel>
            </div>
          </GuideSection>

          {/* ── 7. Important Formatting Instructions ── */}
          <GuideSection id="lab-rules" number="7" title="Important Formatting Instructions" subtitle="Strictly follow these formatting rules before submitting your file.">
            <Panel>
              <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
                {FORMAT_RULES.map((r, i) => (
                  <li key={r} style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start', padding: '0.62rem 0', borderTop: i ? '1px solid var(--color-border-default)' : 'none' }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: 8, background: BLUE_SUBTLE, color: BLUE,
                      fontWeight: 800, fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>{i + 1}</span>
                    <span style={{ ...TEXT, color: 'var(--color-text-primary)', paddingTop: 1 }}>{r}</span>
                  </li>
                ))}
              </ol>
            </Panel>
          </GuideSection>

          {/* ── 8. Interactive Final Checklist ── */}
          <GuideSection
            id="lab-checklist"
            number="8"
            title="Final Checklist Before Submitting"
            subtitle="Click each item as you verify it in your compiled Google Doc or PDF."
            rightSlot={
              <span style={{
                alignSelf: 'center',
                fontSize: '0.8rem', fontWeight: 700, padding: '0.25rem 0.72rem', borderRadius: 999,
                background: checkedCount === FINAL_CHECKLIST_ITEMS.length ? EMERALD_SUBTLE : BLUE_SUBTLE,
                color: checkedCount === FINAL_CHECKLIST_ITEMS.length ? '#059669' : BLUE,
                border: `1px solid ${checkedCount === FINAL_CHECKLIST_ITEMS.length ? EMERALD_BORDER : BLUE_BORDER}`,
              }}>
                {checkedCount} / {FINAL_CHECKLIST_ITEMS.length} verified
              </span>
            }
          >
            <Panel>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {FINAL_CHECKLIST_ITEMS.map((item, idx) => {
                  const isChecked = checkedSet.has(idx);
                  return (
                    <li key={item} style={{ borderTop: idx ? '1px solid var(--color-border-subtle)' : 'none' }}>
                      <button
                        type="button"
                        onClick={() => toggleChecklist(idx)}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
                          padding: '0.65rem 0.25rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                        }}
                      >
                        <span style={{
                          marginTop: 3, width: 20, height: 20, borderRadius: 6, flexShrink: 0,
                          border: `2px solid ${isChecked ? EMERALD : 'var(--color-border-strong)'}`,
                          background: isChecked ? EMERALD : 'transparent',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'all 150ms ease',
                        }}>
                          {isChecked && <CheckIcon size={12} color="#fff" />}
                        </span>
                        <span style={{
                          ...TEXT,
                          color: isChecked ? 'var(--color-text-tertiary)' : 'var(--color-text-primary)',
                          textDecoration: isChecked ? 'line-through' : 'none',
                        }}>
                          {item}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {checkedCount === FINAL_CHECKLIST_ITEMS.length && (
                <div style={{
                  marginTop: '0.9rem', padding: '0.8rem 1rem', borderRadius: 10,
                  background: EMERALD_SUBTLE, border: `1px solid ${EMERALD_BORDER}`,
                  color: '#059669', fontWeight: 700, fontSize: '0.92rem',
                  display: 'flex', alignItems: 'center', gap: '0.5rem',
                }}>
                  <CheckIcon size={17} color="#059669" />
                  <span>All 7 formatting requirements verified — your lab report is ready to submit!</span>
                </div>
              )}

              {/* Bottom Quick Actions */}
              <div style={{
                marginTop: '1.1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border-default)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap',
              }}>
                <span style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                  Need the official document or Page 1 cover sheet?
                </span>
                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <a
                    href={LAB_DOC_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wlr-doc-cta"
                  >
                    <GoogleDocIcon size={16} />
                    <span>Open Lab Google Doc</span>
                    <ExternalLinkIcon size={14} />
                  </a>
                  <button type="button" onClick={openCover} className="wlr-subtle-btn">
                    Cover Page Builder →
                  </button>
                </div>
              </div>
            </Panel>
          </GuideSection>
        </div>
      )}

      {activeTab === 'cover' && (
        <div>
          <Panel style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 320px' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--color-text-primary)', margin: '0 0 0.25rem' }}>
                Cover Page Builder (Page 1)
              </h3>
              <p style={{ ...TEXT, fontSize: '0.92rem', margin: 0 }}>
                Fill in the details on the left. The A4 preview updates live. Click <strong>Print / Save PDF</strong> and choose
                &ldquo;Save as PDF&rdquo; (with <em>Background graphics</em> enabled) to export Page 1 of your lab file.
              </p>
            </div>
            <a
              href={LAB_DOC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wlr-subtle-btn"
              style={{ textDecoration: 'none' }}
            >
              <GoogleDocIcon size={15} />
              <span>Open Lab Google Doc</span>
              <ExternalLinkIcon size={13} />
            </a>
          </Panel>
          <LabCoverPageBuilder
            studentName={studentName}
            storageKey="web-lab-cover-v1"
            defaultSubject="Web Application Development"
            defaultTitle="Web Development Lab Assignments"
            titlePlaceholder="e.g., Web Development Lab Assignments (Practicals 1–10)"
            accentColor={BLUE}
          />
        </div>
      )}
    </div>
  );
}
