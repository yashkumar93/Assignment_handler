import React, { useEffect, useRef, useState } from 'react';
import { MessagesSquare, Pin, PinOff, Send } from 'lucide-react';
import './StudentChat.css';
import { callSessionRpc, isStudentAuthError } from '../lib/supabase';

const timestamp = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

async function roomAction(token, payload) {
  const calls = {
    read: ['read_student_chat', {}],
    send: ['post_student_chat', { p_body: payload.body, p_request_id: payload.requestId }],
    pin: ['pin_student_chat', { p_id: payload.id, p_pinned: payload.pinned }],
  };
  const [name, args] = calls[payload.action];
  const { data, error } = await callSessionRpc(name, args, token);
  return { data: error ? { message: error.code === 'PGRST202' ? 'The student chat database setup is pending.' : 'Could not reach student chat.' } : data,
    status: isStudentAuthError(error) ? 401 : undefined, error };
}

export default function StudentChat({ session, onExpired }) {
  const [rows, setRows] = useState(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [readError, setReadError] = useState('');
  const [sendError, setSendError] = useState('');
  const [revision, refresh] = useState(0);
  const retry = useRef(null);
  const expired = useRef(onExpired);
  expired.current = onExpired;
  const feed = useRef(null);
  const follow = useRef(true);

  useEffect(() => {
    let active = true;
    let timer;
    async function load() {
      if (!document.hidden) {
        const { data, error, status } = await roomAction(session.token, { action: 'read' });
        if (!active) return;
        if (status === 401) return expired.current();
        setReadError(error ? data?.message || 'Could not load messages. Reconnecting…' : '');
        if (Array.isArray(data)) setRows(data);
      }
      if (active) timer = setTimeout(load, 3000);
    }
    load();
    return () => { active = false; clearTimeout(timer); };
  }, [session.token, revision]);

  const last = rows?.at(-1)?.id;
  useEffect(() => {
    if (follow.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [last]);

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    if (retry.current?.body !== body) retry.current = { body, id: crypto.randomUUID() };
    setSending(true);
    setSendError('');
    const { error, status } = await roomAction(session.token, { action: 'send', body, requestId: retry.current.id });
    setSending(false);
    if (status === 401) return expired.current();
    if (error) return setSendError('Could not send. Your message is ready to retry.');
    retry.current = null;
    setDraft('');
    follow.current = true;
    refresh(n => n + 1);
  }

  async function pin(row) {
    const { error, status } = await roomAction(session.token, { action: 'pin', id: row.id, pinned: !row.pinned });
    if (status === 401) return expired.current();
    if (error) return setSendError('Could not update the pin. Try again.');
    setSendError('');
    refresh(n => n + 1);
  }
  const pins = rows?.filter(row => row.pinned) || [];
  return <main className="room-page" tabIndex={-1}>
    <header className="room-heading"><MessagesSquare aria-hidden="true" /><div>
      <h1>Student chat</h1><p>A shared room for students in your workspace.</p>
    </div></header>
    {pins.length > 0 && <details className="room-pins"><summary>Pinned messages ({pins.length})</summary>
      {pins.map(row => <p key={row.id}><strong>{row.username}</strong> {row.body}</p>)}</details>}
    <div className="room-feed" role="log" aria-label="Class conversation" ref={feed}
      onScroll={e => { const el = e.currentTarget; follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 64; }}>
      {!rows?.length && <p className="room-empty">{readError || (rows ? 'Start the conversation with your classmates.' : 'Loading conversation…')}</p>}
      {rows?.map(row => <article key={row.id} className="room-message" data-own={String(row.author_id) === String(session.student.id)}>
        <header><strong>{String(row.author_id) === String(session.student.id) ? 'You' : row.username}</strong>
          <time dateTime={row.created_at}>{timestamp.format(new Date(row.created_at))}</time>
          <button className="room-pin" aria-pressed={Boolean(row.pinned)} aria-label={row.pinned ? 'Unpin message' : 'Pin message'} title={row.pinned ? 'Unpin message' : 'Pin message'} onClick={() => pin(row)}>
            {row.pinned ? <PinOff size={15}/> : <Pin size={15}/>}</button></header>
        <p>{row.body}</p>
      </article>)}
    </div>
    {((rows?.length > 0 && readError) || sendError) && <p role="status">{sendError || readError}</p>}
    <form className="room-compose" onSubmit={send}>
      <input aria-label="Message your classmates" placeholder="Message your classmates…" maxLength={1000}
        value={draft} readOnly={sending} onChange={e => setDraft(e.target.value)} />
      <button aria-label="Send message" disabled={sending || !draft.trim()}><Send size={18} /></button>
    </form>
  </main>;
}
