// Run only against a separate staging project with disposable student accounts.
import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import { Trend } from 'k6/metrics';

const saves = new Trend('answer_save_ms', true);
const sessions = JSON.parse(open(__ENV.QUIZ_SESSIONS_FILE));
export const options = {
  scenarios: { classroom: { executor: 'per-vu-iterations', vus: 75, iterations: 1, maxDuration: '3m' } },
  thresholds: { answer_save_ms: ['p(95)<1000'], checks: ['rate==1'], http_req_failed: ['rate==0'] },
};

function call(name, body) {
  const response = http.post(__ENV.STAGING_SUPABASE_URL + '/rest/v1/rpc/' + name, JSON.stringify(body), {
    headers: { apikey: __ENV.STAGING_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
  });
  if (
    !check(response, { [name]: (r) => r.status === 200 || (name === 'logout_student' && r.status === 204) })
  )
    fail(name + ' failed');
  if (name === 'quiz_save_answer') saves.add(response.timings.duration);
  if (name !== 'logout_student') return response.json();
}

export default function () {
  const session_token = sessions[__VU - 1];
  if (typeof session_token !== 'string') fail('Check staging student sessions');
  const rpc = (name, p_data) => call('quiz_' + name, { p_session_token: session_token, p_data });
  const run = rpc('start', { quiz: __ENV.STAGING_QUIZ_ID });
  if (!run.secret || run.submitted) fail('Start a fresh staging quiz');
  const auth = { attempt: run.attempt, secret: run.secret };
  for (const question of run.questions.slice(0, 10)) {
    const { question: item } = rpc('get_question', { ...auth, question });
    sleep(1);
    rpc('save_answer', {
      ...auth,
      question,
      value: item.kind === 'numeric' ? 8 : [0],
      version: 1,
      review: false,
    });
  }
  const receipt = rpc('submit', auth);
  check(receipt, { 'receipt without marks': (r) => !!r.submitted && r.score === undefined });
  call('logout_student', { p_session_token: session_token });
}
