// In-process functional burst benchmark; this is not a hosted capacity test.
import assert from 'node:assert/strict';
import { setup, sample, admin } from './quiz-db.mjs';

const count = 50;
const { db, rpc } = await setup();
async function burst(name, calls) {
  const start = performance.now();
  const times = [];
  const results = await Promise.all(calls.map(async (call) => {
    const began = performance.now();
    const result = await call();
    times.push(performance.now() - began);
    return result;
  }));
  times.sort((a, b) => a - b);
  console.log(`${name}: ${calls.length} requests, batch ${Math.round(performance.now() - start)} ms, p95 ${Math.round(times[Math.ceil(times.length * 0.95) - 1])} ms, max ${Math.round(times.at(-1))} ms`);
  return results;
}
try {
  await db.exec(`insert into public.students(account_code,username)
    select 'load-'||i,'Load student '||i from generate_series(1,50) i;
    insert into private.student_sessions(student_id,token_hash,expires_at)
    select id,encode(extensions.digest(account_code,'sha256'),'hex'),now()+interval '30 minutes'
    from public.students where account_code like 'load-%';`);
  const quiz = await rpc('quiz_admin_save', admin, sample);
  const tokens = Array.from({ length: count }, (_, i) => `load-${i + 1}`);
  const runs = await burst('start', tokens.map(token => () => rpc('quiz_start', token, { quiz })));
  assert.equal(new Set(runs.map(run => run.attempt)).size, count);
  for (let index = 0; index < sample.questions.length; index++) {
    const questions = await burst(`get question ${index + 1}`, runs.map((run, i) => () => rpc('quiz_get_question', tokens[i], { attempt: run.attempt, secret: run.secret, question: run.questions[index] })));
    await burst(`save answer ${index + 1}`, runs.map((run, i) => () => rpc('quiz_save_answer', tokens[i], {
      attempt: run.attempt, secret: run.secret, question: run.questions[index],
      value: questions[i].question.kind === 'numeric' ? 8 : [0], review: false, version: 1,
    })));
  }
  const receipts = await burst('submit', runs.map((run, i) => () => rpc('quiz_submit', tokens[i], { attempt: run.attempt, secret: run.secret })));
  assert.equal(receipts.filter(receipt => receipt.submitted).length, count);
  const report = await rpc('quiz_admin_monitor', admin, { quiz });
  assert.equal(report.students.filter(student => student.submitted && student.answered === 4).length, count);
  console.log('Verified: 50 distinct attempts, 200 saved answers, 50 submissions.');
} finally {
  await db.close();
}
