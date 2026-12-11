import React, { useEffect, useState } from 'react';
import { ArrowRight, Braces, FileText, PanelsTopLeft } from 'lucide-react';
import Navbar from './Navbar';
import workspace from '../../assets/workspace.webp';
import workspaceSmall from '../../assets/workspace-640.webp';
import {
  fetchDbLinks,
  isStudentAuthError,
  isSupabaseConfigured,
  subscribeToClipboardBroadcast,
} from '../lib/supabase';

const COURSES = [
  { id: 'btn-html-css-track', track: 'assignment', label: 'Frontend Development', icon: PanelsTopLeft },
  { id: 'btn-genai-track', track: 'genai', label: 'LLM Applications', icon: Braces },
];

export default function LandingPage({
  onSelectTrack,
  onOpenCoverPageBuilder,
  onOpenClipboard,
  studentName,
  sessionToken,
  profileStudent,
  onSessionExpired,
  theme,
  onToggleTheme,
}) {
  const [clipboardCount, setClipboardCount] = useState(0);
  const [hasNewDrop, setHasNewDrop] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !sessionToken) {
      setClipboardCount(0);
      return;
    }
    let active = true;
    let noticeTimer;
    let requestId = 0;

    async function refreshCount() {
      const request = ++requestId;
      const { data, error } = await fetchDbLinks(sessionToken);
      if (!active || request !== requestId) return;
      if (isStudentAuthError(error)) {
        onSessionExpired?.();
        return;
      }
      if (data) setClipboardCount(data.length);
    }

    function handleNewDrop(payload) {
      if (payload?.action === 'insert') {
        setHasNewDrop(true);
        clearTimeout(noticeTimer);
        noticeTimer = setTimeout(() => setHasNewDrop(false), 4000);
      }
      void refreshCount();
    }

    void refreshCount();
    const unsubscribeBroadcast = subscribeToClipboardBroadcast(handleNewDrop);
    return () => {
      active = false;
      clearTimeout(noticeTimer);
      unsubscribeBroadcast();
    };
  }, [sessionToken]);

  return (
    <>
      <Navbar
        studentName={studentName}
        profileStudent={profileStudent}
        theme={theme}
        onToggleTheme={onToggleTheme}
        clipboardCount={clipboardCount}
        hasNewDrop={hasNewDrop}
        onOpenClipboard={() => {
          setHasNewDrop(false);
          onOpenClipboard();
        }}
      />
      <main className="wrap portal-home" tabIndex={-1}>
        <section className="portal-hero" aria-labelledby="workspace-heading">
          <div className="portal-hero-copy motion-reveal">
            <h1 id="workspace-heading">{studentName ? `Welcome, ${studentName}.` : 'Assignment workspace.'}</h1>
            <p>Find your coursework, prepare a cover page, and get your submission ready.</p>
            <button type="button" className="portal-cover-link" id="btn-cover-page-builder" onClick={onOpenCoverPageBuilder}>
              <FileText size={19} aria-hidden="true" />
              Cover Page Builder
            </button>
            <a className="portal-cover-link" href="#student-chat">Student chat <ArrowRight size={17} /></a>
          </div>
          <picture className="portal-hero-photo">
            <source media="(max-width: 640px)" srcSet={workspaceSmall} />
            <img src={workspace} alt="" width="1264" height="848" fetchPriority="high" />
          </picture>
        </section>

        <section className="portal-course-section" aria-labelledby="courses-heading">
          <h2 id="courses-heading">Course tracks</h2>
          <div className="portal-courses">
            {COURSES.map(({ id, track, label, icon: Icon }) => (
              <button type="button" key={id} id={id} className="portal-course" onClick={() => onSelectTrack(track)}>
                <span className="portal-course-icon"><Icon size={23} aria-hidden="true" /></span>
                <span className="portal-course-label">
                  <strong>{label}</strong>
                  <span>Theory and lab assessments</span>
                </span>
                <ArrowRight className="portal-course-arrow" size={20} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
