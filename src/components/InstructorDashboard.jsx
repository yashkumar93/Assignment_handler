import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, BookOpen, Check, ChevronRight, ClipboardList, Clock3,
  FilePlus2, GraduationCap, LayoutDashboard, LoaderCircle, Plus, Search,
  Users, X,
} from 'lucide-react';
import {
  createInstructorAssessment,
  fetchInstructorDashboard,
  isStudentAuthError,
} from '../lib/supabase';

const emptyForm = {
  title: '', track: 'Frontend Development', assessment_type: 'theory',
  description: '', instructions: '', resource_url: '', due_at: '',
  points: '100', status: 'draft',
};

function formatDate(value) {
  if (!value) return 'No deadline';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'No deadline' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function displayName(username = '') {
  return username.toLowerCase() === 'yash@niat.in' ? 'yash' : username.split('@')[0] || 'instructor';
}

export default function InstructorDashboard({ session, onLogout }) {
  const [data, setData] = useState({ instructor: null, students: [], assessments: [], resourceCount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  async function loadDashboard() {
    setLoading(true);
    setError('');
    const result = await fetchInstructorDashboard(session.token);
    if (isStudentAuthError(result.error)) return onLogout?.();
    if (result.error) setError(result.error.message || 'The dashboard could not be loaded.');
    if (result.data) setData(result.data);
    setLoading(false);
  }

  useEffect(() => { void loadDashboard(); }, [session.token]);

  const published = data.assessments.filter(item => item.status === 'published').length;
  const drafts = data.assessments.filter(item => item.status === 'draft').length;
  const filteredStudents = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return data.students;
    return data.students.filter(student => [student.username, student.roll_number].filter(Boolean).some(value => value.toLowerCase().includes(needle)));
  }, [data.students, query]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
  }

  async function submitAssessment(event) {
    event.preventDefault();
    setSaving(true);
    setSaveMessage('');
    const result = await createInstructorAssessment({
      ...form,
      points: Number(form.points),
      due_at: form.due_at ? new Date(form.due_at).toISOString() : '',
    }, session.token);
    setSaving(false);
    if (isStudentAuthError(result.error)) return onLogout?.();
    if (result.error) {
      setSaveMessage(result.error.message || 'Assessment could not be created.');
      return;
    }
    setForm(emptyForm);
    setSaveMessage(form.status === 'published' ? 'Assessment published.' : 'Draft saved.');
    setShowForm(false);
    await loadDashboard();
  }

  return (
    <main className="instructor-dashboard wrap" tabIndex={-1}>
      <header className="instructor-hero motion-reveal">
        <div>
          <span className="instructor-kicker"><LayoutDashboard size={15} /> Instructor workspace</span>
          <h1>Good morning, {displayName(session.student?.username)}.</h1>
          <p>Manage your learners, publish assessment briefs, and keep the class moving.</p>
        </div>
        <button type="button" className="instructor-primary-action" onClick={() => { setShowForm(true); setSaveMessage(''); }}>
          <FilePlus2 size={18} /> Add assessment
        </button>
      </header>

      <nav className="instructor-tabs" aria-label="Instructor dashboard sections">
        <a className="polls-entry" href="#polls">Class polls</a>
        <a className="polls-entry" href="#presentations">Presentations</a>
        {[
          ['overview', LayoutDashboard, 'Overview'],
          ['assessments', ClipboardList, 'Assessments'],
          ['students', Users, 'Students'],
        ].map(([id, Icon, label]) => (
          <button type="button" key={id} className={activeTab === id ? 'is-active' : ''} onClick={() => setActiveTab(id)}>
            <Icon size={17} /> {label}
          </button>
        ))}
      </nav>

      {error && <div className="instructor-alert" role="alert">{error} <button type="button" onClick={loadDashboard}>Try again</button></div>}

      {loading ? (
        <div className="instructor-loading" role="status"><LoaderCircle size={22} className="instructor-spin" /> Loading dashboard data…</div>
      ) : (
        <>
          {(activeTab === 'overview' || activeTab === 'assessments') && (
            <section className="instructor-stats" aria-label="Dashboard summary">
              <article><span className="instructor-stat-icon violet"><Users size={19} /></span><strong>{data.students.length}</strong><span>Students</span></article>
              <article><span className="instructor-stat-icon mint"><ClipboardList size={19} /></span><strong>{data.assessments.length}</strong><span>Total assessments</span></article>
              <article><span className="instructor-stat-icon peach"><Check size={19} /></span><strong>{published}</strong><span>Published</span></article>
              <article><span className="instructor-stat-icon butter"><Clock3 size={19} /></span><strong>{drafts}</strong><span>Drafts</span></article>
            </section>
          )}

          {activeTab === 'overview' && (
            <div className="instructor-overview-grid">
              <section className="instructor-panel instructor-panel-wide">
                <div className="instructor-panel-heading"><div><span className="instructor-panel-eyebrow">Live catalogue</span><h2>Recent assessments</h2></div><button type="button" className="instructor-text-button" onClick={() => setActiveTab('assessments')}>View all <ChevronRight size={15} /></button></div>
                {data.assessments.length ? <AssessmentList assessments={data.assessments.slice(0, 5)} /> : <EmptyState onAdd={() => setShowForm(true)} />}
              </section>
              <section className="instructor-panel">
                <div className="instructor-panel-heading"><div><span className="instructor-panel-eyebrow">Classroom</span><h2>Student activity</h2></div><GraduationCap size={20} /></div>
                <div className="instructor-mini-stat"><strong>{data.students.filter(student => student.last_login_at).length}</strong><span>students have signed in</span></div>
                <div className="instructor-resource-line"><BookOpen size={17} /><span>{data.resourceCount} shared classroom resources</span></div>
                <button type="button" className="instructor-soft-action" onClick={() => setActiveTab('students')}>Review student list <ChevronRight size={15} /></button>
              </section>
            </div>
          )}

          {activeTab === 'assessments' && (
            <section className="instructor-panel">
              <div className="instructor-panel-heading"><div><span className="instructor-panel-eyebrow">Manual publishing</span><h2>Assessment library</h2></div><button type="button" className="instructor-secondary-action" onClick={() => setShowForm(true)}><Plus size={17} /> New assessment</button></div>
              {data.assessments.length ? <AssessmentList assessments={data.assessments} /> : <EmptyState onAdd={() => setShowForm(true)} />}
            </section>
          )}

          {activeTab === 'students' && (
            <section className="instructor-panel">
              <div className="instructor-panel-heading"><div><span className="instructor-panel-eyebrow">Roster</span><h2>All students</h2></div><label className="instructor-search"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or roll number" /></label></div>
              <div className="instructor-table-wrap"><table className="instructor-table"><thead><tr><th>Student</th><th>Roll number</th><th>Status</th><th>Last active</th></tr></thead><tbody>{filteredStudents.map(student => <tr key={student.id}><td><strong>{student.username}</strong></td><td>{student.roll_number || 'Not added'}</td><td><span className={`instructor-status ${student.is_active ? 'active' : 'inactive'}`}>{student.is_active ? 'Active' : 'Inactive'}</span></td><td>{student.last_login_at ? formatDate(student.last_login_at) : 'Not signed in'}</td></tr>)}</tbody></table></div>
            </section>
          )}
        </>
      )}

      {showForm && <div className="instructor-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShowForm(false); }}><section className="instructor-modal" role="dialog" aria-modal="true" aria-labelledby="assessment-form-title"><div className="instructor-modal-heading"><div><span className="instructor-panel-eyebrow">New brief</span><h2 id="assessment-form-title">Add assessment</h2></div><button type="button" className="instructor-close" onClick={() => setShowForm(false)} aria-label="Close"><X size={18} /></button></div><form onSubmit={submitAssessment} className="instructor-form"><label>Assessment title<input name="title" value={form.title} onChange={updateField} placeholder="e.g. Responsive portfolio website" required maxLength={160} /></label><div className="instructor-form-row"><label>Course track<select name="track" value={form.track} onChange={updateField}><option>Frontend Development</option><option>LLM Applications</option><option>General</option></select></label><label>Type<select name="assessment_type" value={form.assessment_type} onChange={updateField}><option value="theory">Theory</option><option value="lab">Lab</option><option value="project">Project</option><option value="quiz">Quiz</option></select></label></div><div className="instructor-form-row"><label>Due date<input type="datetime-local" name="due_at" value={form.due_at} onChange={updateField} /></label><label>Maximum points<input type="number" name="points" min="1" max="1000" value={form.points} onChange={updateField} required /></label></div><label>Short description<textarea name="description" value={form.description} onChange={updateField} rows="3" placeholder="What should students build or demonstrate?" /></label><label>Instructions<textarea name="instructions" value={form.instructions} onChange={updateField} rows="5" placeholder="Add requirements, submission steps, or evaluation notes." /></label><label>Resource link <span className="instructor-optional">optional</span><input type="url" name="resource_url" value={form.resource_url} onChange={updateField} placeholder="https://…" /></label><div className="instructor-publish-choice"><label className={form.status === 'draft' ? 'selected' : ''}><input type="radio" name="status" value="draft" checked={form.status === 'draft'} onChange={updateField} /> Save draft</label><label className={form.status === 'published' ? 'selected' : ''}><input type="radio" name="status" value="published" checked={form.status === 'published'} onChange={updateField} /> Publish now</label></div>{saveMessage && <p className="instructor-form-message" role="status">{saveMessage}</p>}<div className="instructor-form-actions"><button type="button" className="instructor-cancel" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="instructor-primary-action" disabled={saving}>{saving ? 'Saving…' : form.status === 'published' ? 'Publish assessment' : 'Save draft'}</button></div></form></section></div>}
    </main>
  );
}

function AssessmentList({ assessments }) {
  return <div className="instructor-assessment-list">{assessments.map(item => <article className="instructor-assessment-row" key={item.id}><span className={`instructor-assessment-mark ${item.status}`}><ClipboardList size={17} /></span><div className="instructor-assessment-copy"><strong>{item.title}</strong><span>{item.track} · {item.assessment_type} · {item.points} points</span></div><div className="instructor-assessment-meta"><span className={`instructor-status ${item.status}`}>{item.status}</span><span>{formatDate(item.due_at)}</span></div></article>)}</div>;
}

function EmptyState({ onAdd }) {
  return <div className="instructor-empty"><ClipboardList size={24} /><h3>No assessments yet</h3><p>Create the first brief for your class.</p><button type="button" className="instructor-soft-action" onClick={onAdd}>Add assessment <Plus size={15} /></button></div>;
}
