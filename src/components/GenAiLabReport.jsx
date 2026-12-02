import React, { useState, useEffect } from 'react';
import LabCoverPageBuilder from './LabCoverPageBuilder';

export const GENAI_LAB_DOC_URL =
  'https://docs.google.com/document/d/1Kx2gDMRdKCZig70UIOW8gpbAZ-kvxO8tpKqhRpvVv0c/edit?usp=sharing';

/* ── Colour tokens (purple GenAI palette) ── */
const PURPLE = '#8B5CF6';
const PURPLE_DARK = '#7C3AED';
const PURPLE_SUBTLE = 'rgba(139,92,246,0.10)';
const PURPLE_BORDER = 'rgba(139,92,246,0.28)';
const INDIGO_DEEP = '#1E1B4B';
const NAVY = '#1E2D6B';
const EMERALD = '#10B981';
const EMERALD_SUBTLE = 'rgba(16,185,129,0.12)';
const EMERALD_BORDER = 'rgba(16,185,129,0.32)';

/* ── Clipboard helpers ── */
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#8B5CF6" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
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

const DONE_STORAGE_KEY = 'genai-lab-experiments-done-v1';
const CHECKLIST_STORAGE_KEY = 'genai-lab-checklist-v1';

function loadSetFromStorage(key) {
  try {
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(arr) ? new Set(arr) : new Set();
  } catch {
    return new Set();
  }
}

/* ══════════════════════════════════════════════════════
   PRACTICAL EXPERIMENTS (CAI3143 GenAI & AI Lab)
══════════════════════════════════════════════════════ */
const EXPERIMENTS = [
  {
    n: 1,
    shortTitle: 'Zero-Shot, One-Shot & Few-Shot Prompting Comparison',
    badge: 'Prompt Engineering',
    tags: ['Zero-Shot', 'One-Shot', 'Few-Shot', 'LLM Classification', 'n8n'],
    statement:
      'Compare zero-shot, one-shot, and few-shot prompting techniques on a chosen Large Language Model (LLM) for a specific text classification task. Analyze accuracy, consistency, and formatting adherence across techniques.',
    deliverables: [
      'Choose a clear text classification task (e.g., customer support ticket routing, sentiment polarity, or spam vs. ham detection) with a consistent test dataset.',
      'Build an n8n workflow that evaluates Zero-Shot, One-Shot, and Few-Shot prompts against the same LLM backend.',
      'Capture the complete n8n Workflow Diagram screenshot and the Execution Output screenshot showing classified results.',
      'Analyze and compare accuracy, output consistency across repeated runs, and JSON/label formatting adherence across all three techniques.',
    ],
    nodes: [
      {
        name: 'Webhook / Manual Trigger Node',
        desc: 'Serves as the entry point to initiate the execution flow when raw text data is submitted for classification analysis.',
      },
      {
        name: 'Edit Fields (Set) Node',
        desc: 'Prepares and formats the input dataset by defining zero-shot, one-shot, and few-shot prompt templates to be evaluated.',
      },
      {
        name: 'Basic LLM Chain / OpenAI Model Node',
        desc: 'Sends the crafted prompts sequentially to the LLM backend to process the text and generate classification responses.',
      },
      {
        name: 'Code / Structured Output Parser Node',
        desc: 'Parses the response payloads, evaluates structural formatting compliance, and logs metrics for comparison.',
      },
    ],
  },
  {
    n: 2,
    shortTitle: 'Automated AI Podcast Prototype (LLM + Voice Synthesis)',
    badge: 'Audio & Voice AI',
    tags: ['LLM Script', 'ElevenLabs / Murf AI', 'TTS API', 'n8n'],
    statement:
      'Build an automated AI podcast prototype combining an LLM for conversational script generation and ElevenLabs or Murf AI for realistic voice synthesis.',
    deliverables: [
      'Accept a topic or source article as input and generate a structured, engaging conversational podcast script using an LLM.',
      'Connect an HTTP Request / TTS node to ElevenLabs or Murf AI API to convert the generated script into realistic spoken audio.',
      'Capture the complete n8n Workflow Diagram and Execution Output showing both the generated script and synthesized audio payload/file.',
      'Document every node clearly in the Node-by-Node Explanation section.',
    ],
    nodes: [
      {
        name: 'Form / Manual Trigger Node',
        desc: 'Captures the podcast topic, tone, and target episode duration to kick off the automated workflow.',
      },
      {
        name: 'Basic LLM Chain / OpenAI Model Node',
        desc: 'Generates a natural conversational podcast script with intro, key talking points, and outro formatted for speech.',
      },
      {
        name: 'Code / Edit Fields Node',
        desc: 'Cleans stage directions and formats the script text into API-ready JSON payload segments for voice synthesis.',
      },
      {
        name: 'HTTP Request Node (ElevenLabs / Murf AI)',
        desc: 'Sends the script to the ElevenLabs or Murf AI text-to-speech endpoint and returns the synthesized MP3/WAV audio output.',
      },
    ],
  },
  {
    n: 3,
    shortTitle: 'Complete AI News Summarizer (Multi-Source Digest)',
    badge: 'Data & Summarization',
    tags: ['RSS / News API', 'Multi-Source', 'LLM Digest', 'n8n'],
    statement:
      'Design and build a complete AI News Summarizer that ingests multi-source news data, synthesizes key points using an LLM, and presents structured digests.',
    deliverables: [
      'Ingest live articles from multiple news sources (e.g., RSS Feed Read nodes, NewsAPI, or HTTP Request nodes) and merge them cleanly.',
      'Deduplicate, clean, and pass article titles/snippets to an LLM chain to synthesize concise, categorized takeaways.',
      'Format the output as a clean structured digest (headline, key points, source link, and category) delivered to email, Slack, Telegram, or structured JSON output.',
      'Include clear n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.',
    ],
    nodes: [
      {
        name: 'Schedule / Manual Trigger Node',
        desc: 'Triggers the news aggregation pipeline on demand or on a recurring daily schedule.',
      },
      {
        name: 'RSS Feed Read / HTTP Request Nodes',
        desc: 'Fetches recent headlines and article summaries simultaneously from multiple news feeds or APIs.',
      },
      {
        name: 'Merge & Aggregate / Code Node',
        desc: 'Combines articles from all sources, removes duplicates, and structures the text into a unified context block.',
      },
      {
        name: 'Basic LLM Chain + Output Delivery Node',
        desc: 'Synthesizes key takeaways into a structured daily news digest and outputs or delivers the final summary.',
      },
    ],
  },
  {
    n: 4,
    shortTitle: 'Interactive Learning Path Generator',
    badge: 'EdTech AI',
    tags: ['User Profiling', 'Curriculum Design', 'Structured Schedule', 'n8n'],
    statement:
      'Develop an interactive Learning Path Generator that creates tailored, step-by-step educational curricula and schedules based on user skill levels and objectives.',
    deliverables: [
      'Collect structured learner inputs: target topic/goal, current skill level (Beginner/Intermediate/Advanced), weekly hours available, and timeline.',
      'Prompt an LLM with structured output constraints to build a week-by-week curriculum with milestones, resources, and practice projects.',
      'Verify that changing the user skill level or schedule dynamically adapts the generated roadmap.',
      'Capture the complete n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.',
    ],
    nodes: [
      {
        name: 'n8n Form / Webhook Trigger Node',
        desc: 'Collects interactive user inputs including learning goal, current proficiency level, and available weekly study hours.',
      },
      {
        name: 'Edit Fields (Set) Node',
        desc: 'Normalizes user parameters and builds the dynamic prompt context tailored to the learner profile.',
      },
      {
        name: 'AI Agent / Basic LLM Chain Node',
        desc: 'Designs a step-by-step curriculum with weekly modules, learning objectives, curated resources, and hands-on checkpoints.',
      },
      {
        name: 'Structured Output Parser / Respond Node',
        desc: 'Formats the generated learning roadmap into a neat week-by-week schedule and returns it to the user.',
      },
    ],
  },
  {
    n: 5,
    shortTitle: 'Autonomous AI Shopping Assistant',
    badge: 'AI Agents',
    tags: ['AI Agent', 'Catalog Query', 'Tool Calling', 'Recommendations'],
    statement:
      'Build an autonomous AI Shopping Assistant capable of processing user preference inputs, querying product catalogs, and recommending tailored products.',
    deliverables: [
      'Process natural-language user preferences (category, budget, features, brand preferences) via a Chat Trigger or Form/Webhook input.',
      'Attach a product catalog data source (Google Sheets, Airtable, JSON dataset, or HTTP API tool) that the AI Agent queries dynamically.',
      'Generate ranked, tailored product recommendations with clear reasoning, prices, and trade-offs grounded in the catalog data.',
      'Include the complete n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.',
    ],
    nodes: [
      {
        name: 'Chat Trigger / Webhook Node',
        desc: 'Receives the shopper query containing preferences such as product type, budget ceiling, and must-have features.',
      },
      {
        name: 'AI Agent Node (with Memory)',
        desc: 'Interprets user intent, decides which catalog filters to apply, and orchestrates tool calls autonomously.',
      },
      {
        name: 'Catalog Tool Node (Google Sheets / HTTP / Code)',
        desc: 'Queries the product catalog dataset to retrieve matching items with specs, ratings, and pricing.',
      },
      {
        name: 'LLM Chat Model + Response Formatter',
        desc: 'Ranks the top matching products and presents personalized recommendations explaining why each item fits the user.',
      },
    ],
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
  'The cover page must be on the first page (Page 1) with all 8 required details.',
  'The index table must be exclusively on the second page (Page 2).',
  'Practical Questions 1–5 must start from the third page (Page 3 onwards).',
  'Each question must state the full Question Number and Question Statement at the top.',
  'Include a crisp n8n Workflow Diagram screenshot followed immediately by the Execution Output screenshot.',
  'Provide a clear Node-by-Node Explanation describing the role of every key node in your workflow.',
  'Keep typography, spacing, and formatting neat and consistent across the entire document.',
];

const FINAL_CHECKLIST_ITEMS = [
  'Page 1 is the Cover Page with subject "Introduction to Generative AI, Principles of Artificial Intelligence" and all 8 details.',
  'Page 2 is the Index Page table containing Serial No., Question No., Question Name, and accurate Page Numbers.',
  'Experiment 1 begins cleanly on Page 3.',
  'All 5 Practical Experiments are included in exact numerical order (1 to 5).',
  'Every experiment has a legible n8n Workflow Diagram screenshot (showing all connected nodes clearly).',
  'Every experiment has a clear Execution Output screenshot verifying that the workflow ran successfully.',
  'Every experiment includes a complete Node-by-Node Explanation covering triggers, processing, LLM/API, and output nodes.',
];

/* ── Readable typography helpers ── */
const TEXT = { fontSize: '0.98rem', lineHeight: 1.72, color: 'var(--color-text-secondary)' };
const MONO = "'JetBrains Mono', 'Fira Code', Consolas, 'Courier New', monospace";

function buildExperimentTemplate(exp) {
  const nodeLines = exp.nodes.map(nd => `${nd.name}: ${nd.desc}`).join('\n');
  return [
    `${exp.n}. ${exp.statement}`,
    '',
    'n8n Workflow Diagram',
    '[Insert n8n Workflow Screenshot Here]',
    '',
    'Execution Output',
    '[Insert Execution Output Screenshot Here]',
    '',
    'Node-by-Node Explanation',
    nodeLines,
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
            background: PURPLE, color: '#fff', fontWeight: 800, fontSize: '0.95rem',
            boxShadow: '0 2px 8px rgba(139,92,246,0.32)',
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

function Bullet({ children, color = PURPLE }) {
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
      display: 'inline-block', background: PURPLE_SUBTLE, color: PURPLE, border: `1px solid ${PURPLE_BORDER}`,
      borderRadius: 999, padding: '0.18rem 0.7rem', fontSize: '0.74rem', fontWeight: 800,
      letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.55rem',
    }}>{children}</span>
  );
}

/* ══════════════════════════════════════════════════════
   MAIN GenAiLabReport COMPONENT
══════════════════════════════════════════════════════ */
export default function GenAiLabReport({ studentName, onBackToAssessments }) {
  const [activeTab, setActiveTab] = useState('guide');
  const [expandedSet, setExpandedSet] = useState(() => new Set(EXPERIMENTS.map(e => e.n)));
  const [doneSet, setDoneSet] = useState(() => loadSetFromStorage(DONE_STORAGE_KEY));
  const [checkedSet, setCheckedSet] = useState(() => loadSetFromStorage(CHECKLIST_STORAGE_KEY));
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

  const toggleExp = (n) => {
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

  const allExpanded = expandedSet.size === EXPERIMENTS.length;
  const toggleAll = () => {
    setExpandedSet(allExpanded ? new Set() : new Set(EXPERIMENTS.map(e => e.n)));
  };

  const handleCopyDocLink = async () => {
    const ok = await copyPlainText(GENAI_LAB_DOC_URL);
    if (ok) {
      setCopiedDoc(true);
      setTimeout(() => setCopiedDoc(false), 2200);
    }
  };

  const handleCopyIndexTable = async () => {
    const plainRows = [
      'Serial No.\tQuestion No.\tQuestion Name\tPage No.',
      ...EXPERIMENTS.map((exp, i) => `${i + 1}\tQuestion No. ${exp.n}\t${exp.shortTitle}\t`),
    ].join('\n');

    const htmlRows = EXPERIMENTS.map((exp, i) =>
      `<tr><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">${i + 1}</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;">Question No. ${exp.n}</td><td style="border:1px solid #cbd5e1;padding:6px 10px;">${exp.shortTitle}</td><td style="border:1px solid #cbd5e1;padding:6px 10px;text-align:center;"></td></tr>`
    ).join('');

    const html = `<table style="border-collapse:collapse;width:100%;font-family:Arial,sans-serif;font-size:11pt;"><thead><tr style="background:#1E2D6B;color:#ffffff;"><th style="border:1px solid #1E2D6B;padding:8px 10px;">Serial No.</th><th style="border:1px solid #1E2D6B;padding:8px 10px;">Question No.</th><th style="border:1px solid #1E2D6B;padding:8px 10px;text-align:left;">Question Name</th><th style="border:1px solid #1E2D6B;padding:8px 10px;">Page No.</th></tr></thead><tbody>${htmlRows}</tbody></table>`;

    const ok = await copyRichTable(html, plainRows);
    if (ok) {
      setCopiedIndex(true);
      setTimeout(() => setCopiedIndex(false), 2400);
    }
  };

  const handleCopyTemplate = async (exp, key) => {
    const ok = await copyPlainText(buildExperimentTemplate(exp));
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
  const donePct = Math.round((doneCount / EXPERIMENTS.length) * 100);
  const checkedCount = checkedSet.size;
  const activeTemplateExp = EXPERIMENTS.find(e => e.n === templateQ) || EXPERIMENTS[0];

  const TOC = [
    ['genai-lab-doc', 'Google Doc Reference'],
    ['genai-lab-overview', 'Overview'],
    ['genai-lab-experiments', 'The 5 Experiments'],
    ['genai-lab-structure', 'Document Format'],
    ['genai-lab-page1', 'Page 1 – Cover'],
    ['genai-lab-page2', 'Page 2 – Index'],
    ['genai-lab-page3', 'Page 3+ – Example Format'],
    ['genai-lab-rules', 'Formatting Rules'],
    ['genai-lab-checklist', 'Final Checklist'],
  ];

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '1.25rem 1rem 3rem' }}>
      <style>{`
        .glr-pill-btn {
          background: var(--color-bg-surface-alt);
          border: 1px solid var(--color-border-default);
          border-radius: 999px;
          padding: 0.34rem 0.82rem;
          font-size: 0.84rem;
          font-weight: 600;
          color: var(--color-text-primary);
          cursor: pointer;
          transition: border-color 150ms ease, color 150ms ease, transform 150ms ease;
        }
        .glr-pill-btn:hover {
          border-color: ${PURPLE};
          color: ${PURPLE};
          transform: translateY(-1px);
        }
        .glr-structure-card {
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
        .glr-structure-card:hover {
          border-color: ${PURPLE};
          box-shadow: var(--shadow-card-hover);
          transform: translateY(-2px);
        }
        .glr-hero-primary {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: #ffffff;
          color: ${INDIGO_DEEP};
          border: none;
          border-radius: 10px;
          padding: 0.65rem 1.15rem;
          font-weight: 700;
          font-size: 0.9rem;
          text-decoration: none;
          cursor: pointer;
          box-shadow: 0 4px 14px rgba(0,0,0,0.2);
          transition: transform 150ms ease, box-shadow 150ms ease, background-color 150ms ease;
        }
        .glr-hero-primary:hover {
          background: #F5F3FF;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(0,0,0,0.26);
        }
        .glr-hero-secondary {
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
        .glr-hero-secondary:hover {
          background: rgba(255,255,255,0.22);
          border-color: rgba(255,255,255,0.45);
          transform: translateY(-1px);
        }
        .glr-doc-cta {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          background: ${PURPLE};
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
        .glr-doc-cta:hover {
          background: ${PURPLE_DARK};
          transform: translateY(-1px);
        }
        .glr-subtle-btn {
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
          transition: border-color 150ms ease, color 150ms ease;
        }
        .glr-subtle-btn:hover {
          border-color: ${PURPLE};
          color: ${PURPLE};
        }
        .glr-exp-body {
          padding: 0 1.2rem 1.15rem calc(1.2rem + 40px + 0.9rem);
        }
        @media (max-width: 640px) {
          .glr-exp-body {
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
          color: PURPLE, fontWeight: 600, fontSize: '0.9rem',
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
        background: `linear-gradient(135deg, ${INDIGO_DEEP} 0%, #3B1D8A 56%, ${PURPLE_DARK} 100%)`,
        borderRadius: 18, padding: 'clamp(1.4rem, 3.8vw, 2.25rem)', marginBottom: '1.15rem',
        color: '#fff', position: 'relative', overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(30,27,75,0.28)',
      }}>
        <div style={{ position: 'absolute', top: -60, right: -40, width: 240, height: 240, borderRadius: '50%', background: 'rgba(196,181,253,0.16)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -80, right: 120, width: 180, height: 180, borderRadius: '50%', background: 'rgba(241,90,34,0.14)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
            background: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.22)',
            borderRadius: 999, padding: '0.28rem 0.85rem', fontSize: '0.76rem', fontWeight: 700,
            letterSpacing: '0.06em', textTransform: 'uppercase', color: '#EDE9FE', marginBottom: '0.85rem',
          }}>
            Lab Assignment · Generative AI Track
          </div>

          <h1 style={{ fontSize: 'clamp(1.65rem, 4.1vw, 2.45rem)', fontWeight: 800, margin: '0 0 0.4rem', lineHeight: 1.15, color: '#fff' }}>
            Generative AI &amp; Artificial Intelligence Lab
          </h1>
          <p style={{ fontSize: '1.03rem', color: '#DDD6FE', margin: '0 0 1rem', fontWeight: 500, maxWidth: 740, lineHeight: 1.55 }}>
            <strong>Course:</strong> CAI3143 — Introduction to Generative AI, Principles of Artificial Intelligence Lab
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1.25rem' }}>
            {[
              '5 Practical Experiments',
              'Course Code: CAI3143',
              'n8n Workflow + Output + Node Explanation',
              'Page 1 Cover → Page 2 Index → Page 3+ Questions',
            ].map(t => (
              <span key={t} style={{
                background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.16)',
                borderRadius: 999, padding: '0.3rem 0.75rem', fontSize: '0.81rem', color: '#F5F3FF', fontWeight: 500,
              }}>
                {t}
              </span>
            ))}
          </div>

          {/* Hero CTA Row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <a
              href={GENAI_LAB_DOC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="glr-hero-primary"
            >
              <GoogleDocIcon size={18} />
              <span>Open Lab Google Doc</span>
              <ExternalLinkIcon size={14} />
            </a>

            <button onClick={handleCopyDocLink} className="glr-hero-secondary" type="button">
              {copiedDoc ? <CheckIcon size={15} color="#86EFAC" /> : <CopyIcon size={15} />}
              <span>{copiedDoc ? 'Doc Link Copied!' : 'Copy Doc Link'}</span>
            </button>

            <button onClick={openCover} className="glr-hero-secondary" type="button">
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
              background: activeTab === 'guide' ? PURPLE : 'transparent',
              color: activeTab === 'guide' ? '#fff' : 'var(--color-text-secondary)',
            }}
          >
            <span>Detailed Lab Guide</span>
            <span style={{
              fontSize: '0.72rem', fontWeight: 800, padding: '0.1rem 0.48rem', borderRadius: 999,
              background: activeTab === 'guide' ? 'rgba(255,255,255,0.22)' : PURPLE_SUBTLE,
              color: activeTab === 'guide' ? '#fff' : PURPLE,
            }}>
              {doneCount}/{EXPERIMENTS.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('cover')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '0.45rem',
              padding: '0.5rem 1.05rem', borderRadius: 7, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: '0.88rem',
              background: activeTab === 'cover' ? PURPLE : 'transparent',
              color: activeTab === 'cover' ? '#fff' : 'var(--color-text-secondary)',
            }}
          >
            <span>Cover Page Builder (Page 1)</span>
          </button>
        </div>

        <a
          href={GENAI_LAB_DOC_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="glr-subtle-btn"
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
            id="genai-lab-doc"
            style={{
              scrollMarginTop: '5.5rem',
              background: 'var(--color-bg-surface)',
              border: `1.5px solid ${PURPLE_BORDER}`,
              borderLeft: `5px solid ${PURPLE}`,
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
                background: PURPLE_SUBTLE, color: PURPLE, border: `1px solid ${PURPLE_BORDER}`,
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <GoogleDocIcon size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '1.02rem', color: 'var(--color-text-primary)' }}>
                    Official GenAI Lab Assignment Document (Google Docs)
                  </span>
                  <span style={{
                    fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                    padding: '0.14rem 0.55rem', borderRadius: 999,
                    background: PURPLE_SUBTLE, color: PURPLE, border: `1px solid ${PURPLE_BORDER}`,
                  }}>
                    Reference / Template
                  </span>
                </div>
                <p style={{ ...TEXT, margin: 0, fontSize: '0.9rem', lineHeight: 1.55 }}>
                  Open the shared Google Doc for <strong>CAI3143</strong>. Use <strong>File → Make a copy</strong> inside Google Docs to create your own editable lab report following the exact Page 1 → Page 2 → Page 3+ layout below.
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <a
                href={GENAI_LAB_DOC_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="glr-doc-cta"
              >
                <GoogleDocIcon size={16} />
                <span>Open in Google Docs</span>
                <ExternalLinkIcon size={14} />
              </a>
              <button onClick={handleCopyDocLink} className="glr-subtle-btn" type="button">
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
                <button key={id} onClick={() => jumpTo(id)} className="glr-pill-btn" type="button">
                  {label}
                </button>
              ))}
            </div>
          </Panel>

          {/* ── 1. Overview ── */}
          <GuideSection id="genai-lab-overview" number="1" title="Overview" subtitle="Course scope and required 3-part lab file structure for CAI3143.">
            <Panel>
              <p style={{ ...TEXT, marginTop: 0, marginBottom: '0.75rem' }}>
                This lab assignment covers <strong>5 Practical Experiments</strong> for <strong>CAI3143 — Introduction to Generative AI, Principles of Artificial Intelligence Lab</strong>.
                You will design, automate, and evaluate real-world AI workflows using Large Language Models (LLMs), voice synthesis tools (ElevenLabs / Murf AI), multi-source data ingestion, and autonomous n8n AI agents.
              </p>
              <p style={{ ...TEXT, margin: 0 }}>
                For every experiment, document your <strong>n8n Workflow Diagram</strong> screenshot, <strong>Execution Output</strong> screenshot, and a clear <strong>Node-by-Node Explanation</strong> inside one neatly formatted file following this exact page sequence:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.7rem', marginTop: '1rem' }}>
                {[
                  ['Page 1', 'Cover Page', 'genai-lab-page1'],
                  ['Page 2', 'Index Page', 'genai-lab-page2'],
                  ['Page 3 Onwards', 'Questions 1 – 5', 'genai-lab-page3'],
                ].map(([k, v, target]) => (
                  <button
                    key={k}
                    onClick={() => jumpTo(target)}
                    type="button"
                    style={{
                      textAlign: 'left', cursor: 'pointer',
                      background: PURPLE_SUBTLE, border: `1px solid ${PURPLE_BORDER}`,
                      borderRadius: 10, padding: '0.8rem 1rem',
                    }}
                  >
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: PURPLE, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{k}</div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: '0.15rem' }}>{v} →</div>
                  </button>
                ))}
              </div>
            </Panel>
          </GuideSection>

          {/* ── 2. The 5 Practical Experiments ── */}
          <GuideSection
            id="genai-lab-experiments"
            number="2"
            title="Practical Experiments (1 – 5)"
            subtitle="Complete experiment statements, implementation checklist, suggested n8n nodes, and progress tracker."
            rightSlot={
              <button
                type="button"
                onClick={toggleAll}
                className="glr-subtle-btn"
                style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}
              >
                {allExpanded ? 'Collapse All' : `Expand All (${EXPERIMENTS.length})`}
              </button>
            }
          >
            {/* Progress Bar */}
            <Panel style={{ marginBottom: '0.85rem', padding: '1rem 1.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.55rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--color-text-primary)' }}>
                    Your Lab Progress
                  </span>
                  <span style={{
                    fontSize: '0.78rem', fontWeight: 700, padding: '0.15rem 0.6rem', borderRadius: 999,
                    background: doneCount === EXPERIMENTS.length ? EMERALD_SUBTLE : PURPLE_SUBTLE,
                    color: doneCount === EXPERIMENTS.length ? '#059669' : PURPLE,
                    border: `1px solid ${doneCount === EXPERIMENTS.length ? EMERALD_BORDER : PURPLE_BORDER}`,
                  }}>
                    {doneCount} / {EXPERIMENTS.length} completed ({donePct}%)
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
                  background: doneCount === EXPERIMENTS.length ? EMERALD : `linear-gradient(90deg, ${PURPLE_DARK}, #A78BFA)`,
                  transition: 'width 260ms ease',
                }} />
              </div>
            </Panel>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
              {EXPERIMENTS.map(exp => {
                const open = expandedSet.has(exp.n);
                const isDone = doneSet.has(exp.n);
                const copyKey = `exp-${exp.n}`;
                const isCopied = copiedTemplateKey === copyKey;

                return (
                  <div key={exp.n} style={{
                    background: 'var(--color-bg-surface)',
                    border: `1px solid ${isDone ? EMERALD_BORDER : open ? PURPLE_BORDER : 'var(--color-border-default)'}`,
                    borderLeft: `4px solid ${isDone ? EMERALD : PURPLE}`,
                    borderRadius: 12,
                    overflow: 'hidden',
                    boxShadow: 'var(--shadow-card)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', paddingRight: '0.85rem' }}>
                      <button
                        type="button"
                        onClick={() => toggleExp(exp.n)}
                        aria-expanded={open}
                        style={{
                          flex: 1, display: 'flex', alignItems: 'flex-start', gap: '0.9rem',
                          padding: '1rem 0.75rem 1rem 1.1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                        }}
                      >
                        <span style={{
                          flexShrink: 0, width: 40, height: 40, borderRadius: '50%',
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          background: isDone ? EMERALD_SUBTLE : PURPLE_SUBTLE,
                          color: isDone ? '#059669' : PURPLE,
                          border: `1.5px solid ${isDone ? EMERALD_BORDER : PURPLE_BORDER}`,
                          fontWeight: 800, fontSize: '0.9rem', marginTop: 2,
                        }}>
                          {isDone ? <CheckIcon size={18} color="#059669" /> : String(exp.n).padStart(2, '0')}
                        </span>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.74rem', fontWeight: 800, color: isDone ? '#059669' : PURPLE, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                              Experiment {exp.n}
                            </span>
                            <span style={{
                              fontSize: '0.7rem', fontWeight: 700, padding: '0.1rem 0.5rem', borderRadius: 999,
                              background: 'var(--color-bg-surface-alt)', color: 'var(--color-text-secondary)',
                              border: '1px solid var(--color-border-default)',
                            }}>
                              {exp.badge}
                            </span>
                          </span>
                          <span style={{ display: 'block', fontSize: '1.05rem', fontWeight: 700, color: 'var(--color-text-primary)', marginTop: 2 }}>
                            {exp.shortTitle}
                          </span>
                          <span style={{ display: 'block', fontSize: '0.93rem', color: 'var(--color-text-secondary)', marginTop: 4, lineHeight: 1.6 }}>
                            {exp.statement}
                          </span>
                        </span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-tertiary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                          style={{ flexShrink: 0, marginTop: 10, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => toggleDone(exp.n, e)}
                        title={isDone ? 'Mark as incomplete' : 'Mark experiment as done'}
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
                      <div className="glr-exp-body">
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.75rem' }}>
                          {exp.tags.map(tag => (
                            <code key={tag} style={{
                              fontFamily: MONO, fontSize: '0.75rem', fontWeight: 600,
                              background: PURPLE_SUBTLE, color: PURPLE,
                              border: `1px solid ${PURPLE_BORDER}`,
                              borderRadius: 6, padding: '0.14rem 0.5rem',
                            }}>
                              {tag}
                            </code>
                          ))}
                        </div>

                        <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--color-text-primary)', marginBottom: '0.45rem' }}>
                          What to build &amp; include in your report
                        </div>
                        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 0.85rem' }}>
                          {exp.deliverables.map((d, i) => <Bullet key={i} color={isDone ? EMERALD : PURPLE}>{d}</Bullet>)}
                        </ul>

                        <div style={{
                          background: 'var(--color-bg-surface-alt)',
                          border: '1px solid var(--color-border-default)',
                          borderRadius: 10, padding: '0.85rem 1rem', marginBottom: '0.75rem',
                        }}>
                          <div style={{ fontSize: '0.76rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: PURPLE, marginBottom: '0.45rem' }}>
                            Sample n8n Node Architecture
                          </div>
                          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                            {exp.nodes.map((nd) => (
                              <li key={nd.name} style={{ ...TEXT, fontSize: '0.89rem', lineHeight: 1.58, marginBottom: '0.32rem' }}>
                                <strong style={{ color: 'var(--color-text-primary)' }}>{nd.name}:</strong> {nd.desc}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            onClick={() => handleCopyTemplate(exp, copyKey)}
                            className="glr-subtle-btn"
                            style={{ padding: '0.4rem 0.78rem', fontSize: '0.8rem' }}
                          >
                            {isCopied ? <CheckIcon size={13} color={EMERALD} /> : <CopyIcon size={13} />}
                            <span>{isCopied ? `Copied Q${exp.n} Format!` : `Copy Q${exp.n} Doc Format`}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </GuideSection>

          {/* ── 3. Exact Document Format ── */}
          <GuideSection id="genai-lab-structure" number="3" title="Exact Document Format" subtitle="Your lab report must follow this exact page-by-page layout.">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.85rem' }}>
              {[
                { tag: 'Page 1', title: 'Cover Page', body: 'College/University name, Subject name, File title, Student name, Roll number, Class/Semester, Submitted to, and Academic session.', target: 'genai-lab-page1' },
                { tag: 'Page 2', title: 'Index Page', body: 'An index table containing Serial number, Question number, Question name, and Page number.', target: 'genai-lab-page2' },
                { tag: 'Page 3 Onwards', title: 'Questions (1–5)', body: 'Each question followed by n8n Workflow Diagram, Execution Output screenshot, and Node-by-Node Explanation.', target: 'genai-lab-page3' },
              ].map((c, i) => (
                <button key={c.tag} type="button" onClick={() => jumpTo(c.target)} className="glr-structure-card">
                  <PageTag>{c.tag}</PageTag>
                  <div style={{ fontSize: '1.12rem', fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: '0.3rem' }}>{c.title}</div>
                  <div style={{ ...TEXT, fontSize: '0.91rem', lineHeight: 1.58 }}>{c.body}</div>
                  {i < 2 && <span aria-hidden="true" style={{ position: 'absolute', right: 14, top: 14, color: 'var(--color-text-tertiary)', fontWeight: 800 }}>→</span>}
                </button>
              ))}
            </div>
          </GuideSection>

          {/* ── 4. Page 1 – Cover Page ── */}
          <GuideSection id="genai-lab-page1" number="4" title="Page 1 – Cover Page" subtitle="Must appear on the very first page of your submission.">
            <Panel>
              <p style={{ ...TEXT, marginTop: 0, marginBottom: '0.85rem' }}>
                Your Cover Page must include these <strong>8 required fields</strong> (with subject name <strong>Introduction to Generative AI, Principles of Artificial Intelligence</strong>):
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
                      width: 26, height: 26, borderRadius: '50%', background: PURPLE, color: '#fff',
                      fontSize: '0.78rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>{i + 1}</span>
                    <span style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>{c}</span>
                  </li>
                ))}
              </ol>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap',
                background: PURPLE_SUBTLE, border: `1px solid ${PURPLE_BORDER}`, borderRadius: 12, padding: '0.9rem 1.1rem',
              }}>
                <span style={{ ...TEXT, fontSize: '0.92rem', color: 'var(--color-text-primary)', flex: '1 1 280px' }}>
                  <strong>Pre-filled for CAI3143:</strong> Open the built-in Cover Page Builder tab — the course name and Geeta University template are already set up and ready to save as PDF.
                </span>
                <button type="button" onClick={openCover} className="glr-doc-cta">
                  Open Cover Page Builder →
                </button>
              </div>
            </Panel>
          </GuideSection>

          {/* ── 5. Page 2 – Index Page ── */}
          <GuideSection
            id="genai-lab-page2"
            number="5"
            title="Page 2 – Index Page"
            subtitle="Must appear exclusively on the second page."
            rightSlot={
              <button type="button" onClick={handleCopyIndexTable} className="glr-subtle-btn">
                {copiedIndex ? <CheckIcon size={14} color={EMERALD} /> : <CopyIcon size={14} />}
                <span>{copiedIndex ? 'Index Table Copied!' : 'Copy Table for Google Docs'}</span>
              </button>
            }
          >
            <Panel>
              <p style={{ ...TEXT, marginTop: 0, marginBottom: '0.9rem' }}>
                Create an index table containing four columns: <strong>Serial number</strong>, <strong>Question number</strong>, <strong>Question name</strong>, and <strong>Page number</strong>. Click <em>Copy Table for Google Docs</em> to paste this table directly into your document and fill in the page numbers once all 5 experiments are compiled.
              </p>
              <div style={{ overflowX: 'auto', border: '1px solid var(--color-border-default)', borderRadius: 10 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560, fontSize: '0.93rem' }}>
                  <thead>
                    <tr style={{ background: INDIGO_DEEP, color: '#fff' }}>
                      {['Serial No.', 'Question No.', 'Question Name', 'Page No.'].map(h => (
                        <th key={h} style={{ padding: '0.72rem 0.9rem', textAlign: h === 'Question Name' ? 'left' : 'center', fontWeight: 700, fontSize: '0.84rem', letterSpacing: '0.04em' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {EXPERIMENTS.map((exp, i) => (
                      <tr key={exp.n} style={{ background: i % 2 ? 'var(--color-bg-surface-alt)' : 'var(--color-bg-surface)', borderTop: '1px solid var(--color-border-default)' }}>
                        <td style={{ padding: '0.62rem 0.9rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>{i + 1}</td>
                        <td style={{ padding: '0.62rem 0.9rem', textAlign: 'center', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Question No. {exp.n}</td>
                        <td style={{ padding: '0.62rem 0.9rem', fontWeight: 600, color: 'var(--color-text-primary)' }}>{exp.shortTitle}</td>
                        <td style={{ padding: '0.62rem 0.9rem', textAlign: 'center', color: 'var(--color-text-tertiary)' }}>____</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </GuideSection>

          {/* ── 6. Page 3 Onwards – Question (Example Format) ── */}
          <GuideSection id="genai-lab-page3" number="6" title="Page 3 Onwards – Question (Example Format)" subtitle="Questions must start from Page 3 and follow this exact n8n documentation structure.">
            <Panel style={{ marginBottom: '0.85rem', padding: '0.95rem 1.2rem' }}>
              <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                {['Question Statement', 'n8n Workflow Diagram', 'Execution Output', 'Node-by-Node Explanation'].map((s, i) => (
                  <li key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ background: PURPLE_SUBTLE, color: PURPLE, border: `1px solid ${PURPLE_BORDER}`, borderRadius: 999, padding: '0.32rem 0.8rem', fontWeight: 700, fontSize: '0.86rem' }}>{i + 1}. {s}</span>
                    {i < 3 && <span aria-hidden="true" style={{ color: 'var(--color-text-tertiary)', fontWeight: 800 }}>→</span>}
                  </li>
                ))}
              </ol>
            </Panel>

            {/* Interactive Example Format Card */}
            <div style={{
              background: '#fff', color: '#1B2340', border: '1px solid #D5DAE6',
              borderRadius: 12, boxShadow: '0 6px 24px rgba(15,23,42,0.09)',
              padding: 'clamp(1.15rem, 3.2vw, 2rem)',
            }}>
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem',
                paddingBottom: '0.75rem', borderBottom: '1px solid #E2E8F0',
              }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748B' }}>
                  Required Question Layout Template (Example)
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <select
                    aria-label="Select experiment template"
                    value={templateQ}
                    onChange={(e) => setTemplateQ(Number(e.target.value))}
                    style={{
                      padding: '0.38rem 0.65rem', borderRadius: 7,
                      border: '1px solid #CBD5E1', background: '#F8FAFC',
                      color: '#1E293B', fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
                    }}
                  >
                    {EXPERIMENTS.map(e => (
                      <option key={e.n} value={e.n}>Q{e.n}: {e.shortTitle}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleCopyTemplate(activeTemplateExp, 'main-template')}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                      padding: '0.4rem 0.8rem', borderRadius: 7, border: 'none',
                      background: PURPLE, color: '#fff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer',
                    }}
                  >
                    {copiedTemplateKey === 'main-template' ? <CheckIcon size={13} color="#fff" /> : <CopyIcon size={13} />}
                    <span>{copiedTemplateKey === 'main-template' ? 'Template Copied!' : 'Copy Template'}</span>
                  </button>
                </div>
              </div>

              {/* Question statement */}
              <h3 style={{ fontSize: '1.14rem', fontWeight: 800, color: NAVY, margin: '0 0 1.25rem', lineHeight: 1.5 }}>
                {activeTemplateExp.n}. {activeTemplateExp.statement}
              </h3>

              {/* n8n Workflow Diagram */}
              <div style={{ fontWeight: 800, color: NAVY, fontSize: '1rem', marginBottom: '0.4rem' }}>
                n8n Workflow Diagram
              </div>
              <div style={{
                border: '2px dashed #C4B5FD', borderRadius: 10, padding: '1.5rem 1rem',
                textAlign: 'center', color: '#4C1D95', background: '#F5F3FF',
                fontSize: '0.94rem', fontWeight: 600, marginBottom: '1.15rem',
              }}>
                [Insert n8n Workflow Screenshot Here]
                <div style={{ fontSize: '0.83rem', fontWeight: 400, color: '#6D28D9', marginTop: 4 }}>
                  Capture the full n8n canvas clearly showing every node and its connections.
                </div>
              </div>

              {/* Execution Output */}
              <div style={{ fontWeight: 800, color: NAVY, fontSize: '1rem', marginBottom: '0.4rem' }}>
                Execution Output
              </div>
              <div style={{
                border: '2px dashed #CBD5E1', borderRadius: 10, padding: '1.5rem 1rem',
                textAlign: 'center', color: '#334155', background: '#F8FAFC',
                fontSize: '0.94rem', fontWeight: 600, marginBottom: '1.25rem',
              }}>
                [Insert Execution Output Screenshot Here]
                <div style={{ fontSize: '0.83rem', fontWeight: 400, color: '#64748B', marginTop: 4 }}>
                  Capture the final execution result / output panel showing valid responses from the workflow.
                </div>
              </div>

              {/* Node-by-Node Explanation */}
              <div style={{ fontWeight: 800, color: NAVY, fontSize: '1rem', marginBottom: '0.55rem' }}>
                Node-by-Node Explanation
              </div>
              <div style={{
                background: '#F8FAFC', border: '1px solid #E2E8F0',
                borderRadius: 10, padding: '0.95rem 1.15rem',
              }}>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {activeTemplateExp.nodes.map((nd, idx) => (
                    <li key={nd.name} style={{
                      fontSize: '0.94rem', lineHeight: 1.65, color: '#334155',
                      paddingTop: idx ? '0.5rem' : 0,
                      marginTop: idx ? '0.5rem' : 0,
                      borderTop: idx ? '1px solid #E2E8F0' : 'none',
                    }}>
                      <strong style={{ color: NAVY }}>{nd.name}:</strong> {nd.desc}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Screenshot Do / Don't */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.85rem', marginTop: '0.9rem' }}>
              <Panel style={{ borderTop: '4px solid #10B981' }}>
                <div style={{ fontWeight: 800, color: '#059669', marginBottom: '0.55rem', fontSize: '0.98rem' }}>Screenshots: Do</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  <Bullet color="#10B981">Zoom your n8n canvas so all node labels and green success badges are sharp and readable.</Bullet>
                  <Bullet color="#10B981">Capture the actual Execution Output JSON/table or generated media/digest result clearly.</Bullet>
                  <Bullet color="#10B981">Use meaningful node names in n8n so they match your Node-by-Node Explanation.</Bullet>
                </ul>
              </Panel>
              <Panel style={{ borderTop: '4px solid #EF4444' }}>
                <div style={{ fontWeight: 800, color: '#DC2626', marginBottom: '0.55rem', fontSize: '0.98rem' }}>Screenshots: Don&apos;t</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  <Bullet color="#EF4444">Do not expose API keys, secrets, or personal credentials inside screenshots.</Bullet>
                  <Bullet color="#EF4444">Do not submit blurry, zoomed-out canvases where node names cannot be read.</Bullet>
                  <Bullet color="#EF4444">Do not skip the Execution Output or submit unexecuted/errored workflows.</Bullet>
                </ul>
              </Panel>
            </div>
          </GuideSection>

          {/* ── 7. Important Formatting Instructions ── */}
          <GuideSection id="genai-lab-rules" number="7" title="Important Formatting Instructions" subtitle="Ensure your document follows every formatting requirement before export.">
            <Panel>
              <ol style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
                {FORMAT_RULES.map((r, i) => (
                  <li key={r} style={{ display: 'flex', gap: '0.8rem', alignItems: 'flex-start', padding: '0.62rem 0', borderTop: i ? '1px solid var(--color-border-default)' : 'none' }}>
                    <span style={{
                      width: 26, height: 26, borderRadius: 8, background: PURPLE_SUBTLE, color: PURPLE,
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
            id="genai-lab-checklist"
            number="8"
            title="Final Checklist Before Submitting"
            subtitle="Click each item as you verify it in your compiled Google Doc or PDF."
            rightSlot={
              <span style={{
                alignSelf: 'center',
                fontSize: '0.8rem', fontWeight: 700, padding: '0.25rem 0.72rem', borderRadius: 999,
                background: checkedCount === FINAL_CHECKLIST_ITEMS.length ? EMERALD_SUBTLE : PURPLE_SUBTLE,
                color: checkedCount === FINAL_CHECKLIST_ITEMS.length ? '#059669' : PURPLE,
                border: `1px solid ${checkedCount === FINAL_CHECKLIST_ITEMS.length ? EMERALD_BORDER : PURPLE_BORDER}`,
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
                  <span>All 7 requirements verified — your CAI3143 GenAI Lab Report is ready to submit!</span>
                </div>
              )}

              {/* Bottom Quick Actions */}
              <div style={{
                marginTop: '1.1rem', paddingTop: '1rem', borderTop: '1px solid var(--color-border-default)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap',
              }}>
                <span style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
                  Need the official Google Doc or Page 1 Cover Sheet?
                </span>
                <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
                  <a
                    href={GENAI_LAB_DOC_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glr-doc-cta"
                  >
                    <GoogleDocIcon size={16} />
                    <span>Open Lab Google Doc</span>
                    <ExternalLinkIcon size={14} />
                  </a>
                  <button type="button" onClick={openCover} className="glr-subtle-btn">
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
                Pre-filled with subject <strong>Introduction to Generative AI, Principles of Artificial Intelligence</strong>. Enter your student details and click <strong>Print / Save PDF</strong> (with <em>Background graphics</em> enabled) to export Page 1.
              </p>
            </div>
            <a
              href={GENAI_LAB_DOC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="glr-subtle-btn"
              style={{ textDecoration: 'none' }}
            >
              <GoogleDocIcon size={15} />
              <span>Open Lab Google Doc</span>
              <ExternalLinkIcon size={13} />
            </a>
          </Panel>
          <LabCoverPageBuilder
            studentName={studentName}
            storageKey="genai-lab-cover-v1"
            defaultSubject="Introduction to Generative AI, Principles of Artificial Intelligence"
            defaultTitle="CAI3143 · Generative AI & Artificial Intelligence Lab"
            titlePlaceholder="e.g., CAI3143 Generative AI & Artificial Intelligence Lab"
            accentColor={PURPLE}
          />
        </div>
      )}
    </div>
  );
}
