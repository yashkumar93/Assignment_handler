import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CircleCheck, Clock3, FileCheck2, Plus, X } from 'lucide-react';
import { answerStore, formatDate, pendingFor, quizRpc, removePending, systemChecks } from '../lib/quiz';
import QuizPlayer from './QuizPlayer';
import QuizBuilder from './QuizBuilder';
import QuizMonitor from './QuizMonitor';
import './Quiz.css';

function CheckIn({ quiz, session, onStart, back }) {
  const [checks, setChecks] = useState(systemChecks);
  const [accepted, accept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const update = () => setChecks(systemChecks());
    const timer = setInterval(update, 2000);
    return () => clearInterval(timer);
  }, []);
  async function start() {
    if (busy || !accepted || !systemChecks().every(([, ok]) => ok)) return;
    setBusy(true);
    setError('');
    try {
      await document.documentElement.requestFullscreen();
      await answerStore('readonly', (s) => s.count());
      // A reconnect can itself be flag six. Deliver edits queued by this tab
      // before rotating the old secret. Never send edits past a queued flag.
      if (quiz.attempt) {
        const secret = sessionStorage.getItem('quiz-active-' + quiz.attempt);
        if (secret)
          for (const row of await pendingFor(quiz.attempt)) {
            if (row.action !== 'save_answer') break;
            try {
              const result = await quizRpc(session, 'save_answer', {
                attempt: quiz.attempt,
                secret,
                ...row.data,
              });
              await removePending(row.key);
              if (result.submitted) break;
            } catch (error) {
              if (error.code === 'PZ002') break;
              throw error;
            }
          }
      }
      const run = await quizRpc(session, 'start', { quiz: quiz.id });
      if (!run.submitted) sessionStorage.setItem('quiz-active-' + run.attempt, run.secret);
      const pending = await pendingFor(run.attempt);
      if (!run.submitted)
        for (const row of pending) {
          if (
            row.action === 'save_answer' &&
            row.data.version > (run.answers[row.data.question]?.version || 0)
          )
            run.answers[row.data.question] = row.data;
        }
      window.scrollTo({ top: 0, behavior: 'instant' });
      onStart({ ...run, pending });
    } catch (e) {
      if (document.fullscreenElement) await document.exitFullscreen();
      setError(e.message || 'Allow fullscreen and local storage, then try again.');
      setBusy(false);
    }
  }
  const supported = checks.every(([, ok]) => ok);
  return (
    <>
      <button className="q-link" disabled={busy} onClick={back}>
        <ArrowLeft /> My quizzes
      </button>
      <h1>{quiz.title}</h1>
      <p>
        {quiz.count} {quiz.count === 1 ? 'question' : 'questions'} · {quiz.minutes + quiz.extra} minutes ·{' '}
        {quiz.attempt ? 'Deadline' : 'Closes'} {formatDate(quiz.deadline || quiz.closes)}
        {quiz.extra > 0 && !quiz.attempt ? ' + ' + quiz.extra + ' extra minutes' : ''}
      </p>
      <div className="q-columns">
        <section className="q-paper">
          <h2>Before you start</h2>
          <p>Put your phone away, close other apps and AI panels, and turn on Do Not Disturb.</p>
          <p>
            Stay in fullscreen. Leaving it, switching tabs or windows, reloading, copying, cutting, pasting
            and blocked shortcuts are recorded. Right-clicks and network drops are logged only.
          </p>
          <p>
            You get five warnings. The sixth violation ends the quiz and submits your previous answers. Events
            within 3 seconds count once. Every further 30 seconds away counts again.
          </p>
          <p>
            The timer keeps running during interruptions.{' '}
            {quiz.penalty > 0
              ? 'Each wrong answer costs ' + quiz.penalty + ' marks.'
              : 'There is no penalty for wrong answers.'}{' '}
            Unanswered questions earn zero.
          </p>
          <label className="q-inline">
            <input type="checkbox" checked={accepted} onChange={(e) => accept(e.target.checked)} /> I agree to
            these rules and the recording of quiz events.
          </label>
          <button className="q-primary" disabled={!supported || !accepted || busy} onClick={start}>
            {busy ? 'Opening…' : quiz.attempt ? 'Resume in fullscreen' : 'Start in fullscreen'} <ArrowRight />
          </button>
          {error && <p role="alert">{error}</p>}
        </section>
        <aside className="q-sheet">
          <h2>System check</h2>
          {checks.map(([label, ok]) => (
            <div key={label} className="q-inline">
              {ok ? <Check aria-label="Passed" /> : <X aria-label="Failed" />}
              {label}
            </div>
          ))}
          {!supported && (
            <strong>This setup isn’t supported yet. Fix the items marked with an × to continue.</strong>
          )}
        </aside>
      </div>
    </>
  );
}

export default function QuizList({ session, onPlaying, onExpired }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selected, select] = useState(null);
  const [run, setRun] = useState(null);
  const [revision, reload] = useState(0);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    let active = true;
    quizRpc(session, 'list')
      .then((result) => {
        if (active) {
          setData(result);
          setNow(Date.parse(result.now));
        }
      })
      .catch((e) => {
        if (!active) return;
        if (e.code === '42501') onExpired();
        else setError(e.message || 'Unable to load quizzes.');
      });
    return () => {
      active = false;
    };
  }, [session.token, revision]);
  useEffect(() => {
    if (run || selected) return;
    const offset = Date.parse(data?.now) - Date.now();
    const clock = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(clock);
  }, [data, run, selected]);
  useEffect(
    () => () => {
      onPlaying(false);
    },
    [onPlaying],
  );
  function back() {
    setError('');
    select(null);
    setRun(null);
    onPlaying(false);
    setData(null);
    reload((n) => n + 1);
    window.scrollTo(0, 0);
  }
  if (run) return <QuizPlayer {...{ run, session, back, onExpired }} quiz={selected} />;
  const admin = data?.admin;
  return (
    <main className="quiz wrap" tabIndex={-1}>
      {error ? (
        <div role="alert">
          {error} <button onClick={back}>Try again</button>
        </div>
      ) : !data ? (
        <p role="status">Loading quizzes…</p>
      ) : selected && admin ? (
        selected.published ? (
          <QuizMonitor quiz={selected} {...{ session, back }} />
        ) : (
          <QuizBuilder quiz={selected} bank={data.bank} {...{ session, back }} />
        )
      ) : selected ? (
        <CheckIn
          quiz={selected}
          {...{ session, back }}
          onStart={(value) => {
            onPlaying(true);
            setRun(value);
          }}
        />
      ) : (
        <>
          <header className="q-row">
            <div>
              {admin && (
                <a className="q-link" href="#instructor">
                  <ArrowLeft /> Instructor dashboard
                </a>
              )}
              <h1>{admin ? 'Quizzes' : 'My quizzes'}</h1>
              <p>
                {admin
                  ? 'Published quizzes go to every active student.'
                  : 'Check your device and read the rules before you begin.'}
              </p>
            </div>
            {admin && (
              <button className="q-primary" onClick={() => select({})}>
                <Plus /> New quiz
              </button>
            )}
          </header>
          {!data.quizzes.length && (
            <section className="q-empty q-sheet">
              <FileCheck2 size={44} />
              <h2>{admin ? 'Create your first quiz' : 'No quizzes assigned yet'}</h2>
              <p>
                {admin
                  ? 'Build a question bank as you go. You can reuse questions in later quizzes.'
                  : 'Your instructor’s quizzes will appear here when published.'}
              </p>
            </section>
          )}
          <div className="q-list">
            {data.quizzes.map((q) => {
              const open = Date.parse(q.opens) <= now,
                closed = Date.parse(q.closes) <= now;
              const status = !q.published
                ? 'Draft'
                : q.submitted
                  ? 'Submitted'
                  : q.attempt
                    ? 'In progress'
                    : closed
                      ? 'Closed'
                      : open
                        ? 'Open'
                        : 'Upcoming';
              const action = admin
                ? q.published
                  ? 'Monitor & marks'
                  : 'Edit draft'
                : q.submitted
                  ? 'Receipt'
                  : q.attempt
                    ? 'Resume'
                    : open && !closed
                      ? 'Get ready'
                      : '';
              return (
                <article className="q-row q-paper" key={q.id}>
                  <div className="q-inline">
                    <span className={'q-stamp ' + (q.submitted ? 'done' : '')}>
                      {q.submitted ? <CircleCheck /> : <Clock3 />}
                      {q.minutes + q.extra} min
                    </span>
                    <div>
                      <small>
                        {status} · {q.count} {q.count === 1 ? 'question' : 'questions'}
                      </small>
                      <h2>{q.title}</h2>
                      <p>
                        {q.submitted
                          ? 'Submitted ' + formatDate(q.submitted)
                          : q.attempt
                            ? 'Deadline ' + formatDate(q.deadline)
                            : (open ? 'Closes ' : 'Opens ') + formatDate(open ? q.closes : q.opens)}
                      </p>
                    </div>
                  </div>
                  {action && (
                    <button
                      onClick={() => {
                        select(q);
                        window.scrollTo(0, 0);
                        if (q.submitted) setRun(q);
                      }}
                    >
                      {action}
                      <ArrowRight />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
