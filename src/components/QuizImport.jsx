import React, { useState, useRef } from 'react';
import { FileUp, Download, Check } from 'lucide-react';
import { parseQuizCsv } from '../lib/quizCsv';

export default function QuizImport({ questions, add, disabled }) {
  const picker = useRef(null);
  const [upload, setUpload] = useState(null);
  const [reading, setReading] = useState(false);
  const [message, notify] = useState('');
  const [error, report] = useState('');
  async function read(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    notify('');
    report('');
    setUpload(null);
    setReading(true);
    try {
      if (!/\.csv$/i.test(file.name) || file.size > 4 * 1024 * 1024)
        throw Error('Choose a CSV file up to 4 MB.');
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      const items = parseQuizCsv(text, questions);
      setUpload({ name: file.name, items, text });
    } catch (error) {
      report(error instanceof TypeError ? 'Save the CSV as UTF-8 and try again.' : error.message);
    } finally {
      setReading(false);
    }
  }
  function accept() {
    try {
      const items = parseQuizCsv(upload.text, questions);
      add(items);
      notify(
        'Added ' +
          items.length +
          (items.length === 1 ? ' question.' : ' questions.') +
          ' Save the draft or publish to keep them.',
      );
      report('');
    } catch (error) {
      report(error.message);
    }
    setUpload(null);
  }
  return (
    <section className="q-paper q-import">
      <h2>Import questions</h2>

      <input
        type="file"
        accept=".csv,text/csv"
        aria-label="Question CSV"
        ref={picker}
        hidden
        onChange={read}
      />
      <button
        disabled={disabled || reading || questions.length >= 200}
        onClick={() => picker.current.click()}
      >
        <FileUp />
        {reading ? 'Reading…' : 'Upload CSV'}
      </button>
      <a className="q-link" href="/quiz-template.csv" download>
        <Download /> Download CSV template
      </a>
      <p>One row per question. Use A, A|C, True, False or a number for the answer.</p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {upload && (
        <>
          <strong>{upload.name}</strong>
          <ol>
            {upload.items.map((q, i) => (
              <li key={i}>{q.prompt}</li>
            ))}
          </ol>
          <div className="q-actions">
            <button className="q-primary" disabled={disabled} onClick={accept}>
              <Check /> Add {upload.items.length} {upload.items.length === 1 ? 'question' : 'questions'}
            </button>
            <button onClick={() => setUpload(null)}>Cancel</button>
          </div>
        </>
      )}
    </section>
  );
}
