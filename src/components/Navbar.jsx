import React from 'react';
import StudentAvatar from './StudentAvatar';
import { ArrowLeft, Clipboard, LayoutDashboard, Moon, Sun, User } from 'lucide-react';

export default function Navbar({
  onBackToHome,
  onBackToAssessments,
  onBackToAssignment,
  backLabel = 'Assessments',
  studentName,
  profileStudent,
  theme,
  onToggleTheme,
  onOpenClipboard,
  clipboardCount = 0,
  hasNewDrop = false,
  canManageLinks = false,
  onOpenInstructor,
}) {
  const themeLabel = theme === 'dark' ? 'Use light theme' : 'Use dark theme';
  const ThemeIcon = theme === 'dark' ? Sun : Moon;
  const goBack = onBackToAssignment || onBackToAssessments;

  return (
    <header className="portal-header">
      <nav className="wrap portal-header-inner" aria-label="Main navigation">
        {onBackToHome ? (
          <button type="button" className="portal-brand" onClick={onBackToHome} aria-label="Student Space home">
            <span>Student Space</span>
          </button>
        ) : (
          <div className="portal-brand"><span>Student Space</span></div>
        )}
        <div className="portal-nav-actions">
          {studentName && (
            <a href="#profile" className="portal-student-badge" aria-label={`Open profile for ${studentName}`} title="Profile details">
              {profileStudent ? <StudentAvatar student={profileStudent} size={26} /> : <User size={16} />}
              <span>{studentName}</span>
            </a>
          )}
          {goBack && (
            <button type="button" className="portal-nav-button" onClick={goBack} aria-label={backLabel} title={backLabel}>
              <ArrowLeft size={17} aria-hidden="true" />
              <span className="portal-nav-label">{backLabel}</span>
            </button>
          )}
          {onToggleTheme && (
            <button type="button" className="portal-nav-button portal-theme-button" onClick={onToggleTheme} aria-label={themeLabel} title={themeLabel}>
              <ThemeIcon size={17} aria-hidden="true" />
            </button>
          )}
          {onOpenClipboard && (
            <button type="button" className="portal-nav-button" onClick={onOpenClipboard} aria-label="Open Live Clipboard" aria-haspopup="dialog" title="Open Live Clipboard">
              <Clipboard size={17} aria-hidden="true" />
              <span className="portal-nav-label">Live Clipboard</span>
              {(clipboardCount > 0 || hasNewDrop) && (
                <span className="portal-clipboard-count" data-new-drop={hasNewDrop || undefined} aria-hidden="true">{clipboardCount || ''}</span>
              )}
            </button>
          )}
          {canManageLinks && onOpenInstructor && (
            <button type="button" className="portal-nav-button" onClick={onOpenInstructor} aria-label="Open instructor dashboard" title="Instructor dashboard">
              <LayoutDashboard size={17} aria-hidden="true" />
              <span className="portal-nav-label">Dashboard</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
