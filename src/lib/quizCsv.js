import Papa from 'papaparse';

const letters = 'abcdefghij'.split('');
const required = ['type', 'question', 'answer'];
const columns = [...required, 'marks', 'topic', 'difficulty', ...letters.map((l) => 'option_' + l)];
const numberPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

function parseRow(row) {
  const kind = row.type.toLowerCase();
  if (!['single', 'multiple', 'boolean', 'numeric'].includes(kind))
    throw Error('Use single, multiple, boolean or numeric for type.');
  if (!row.question || row.question.length > 4000) throw Error('Use a question of 1–4,000 characters.');
  if ((row.topic || '').length > 100) throw Error('Use a topic of 100 characters or fewer.');
  const difficulty = ['Easy', 'Medium', 'Hard'].find(
    (s) => s.toLowerCase() === (row.difficulty || 'medium').toLowerCase(),
  );
  if (!difficulty) throw Error('Difficulty must be Easy, Medium or Hard.');
  const marks = Number(row.marks || 1);
  if (marks < 0.01 || marks > 1000 || !/^\d+(?:\.\d{1,2})?$/.test(row.marks || '1'))
    throw Error('Marks must be 0.01–1,000 with up to two decimal places.');
  let options = letters.map((l) => row['option_' + l] || '');
  while (options.at(-1) === '') options.pop();
  let solution;
  if (kind === 'numeric' || kind === 'boolean') {
    if (options.length) throw Error('Leave options empty for numeric and boolean questions.');
    if (kind === 'numeric') {
      solution = Number(row.answer);
      if (
        !numberPattern.test(row.answer) ||
        !Number.isFinite(solution) ||
        Math.abs(solution) > Number.MAX_SAFE_INTEGER
      )
        throw Error('Enter a valid numeric answer.');
    } else {
      if (!/^(true|false)$/i.test(row.answer)) throw Error('Answer True or False.');
      options = ['True', 'False'];
      solution = [row.answer.toLowerCase() === 'true' ? 0 : 1];
    }
  } else {
    if (options.length < 2 || options.some((v) => !v || v.length > 800))
      throw Error('Fill at least two options starting at A, without gaps. Limit each to 800 characters.');
    if (new Set(options.map((v) => v.toLowerCase())).size !== options.length)
      throw Error('Each option must be different.');
    solution = row.answer
      .toLowerCase()
      .split('|')
      .map((v) => letters.indexOf(v.trim()));
    if (solution.some((n) => n < 0 || n >= options.length) || new Set(solution).size !== solution.length)
      throw Error('Use the letters of the correct options, such as A or A|C.');
    if (kind === 'single' && solution.length !== 1) throw Error('Choose just one correct option.');
  }
  return { kind, prompt: row.question, options, solution, marks, topic: row.topic || '', difficulty };
}

export function parseQuizCsv(text, existing = []) {
  const { data, errors } = Papa.parse(text.replace(/^\uFEFF/, ''), {
    delimiter: ',',
    skipEmptyLines: 'greedy',
  });
  if (errors.length)
    throw Error(
      'CSV formatting error near row ' + ((errors[0].row ?? 0) + 1) + '. Check the quotation marks.',
    );
  const headers = (data.shift() || []).map((h) => h.trim().toLowerCase());
  if (
    required.some((h) => !headers.includes(h)) ||
    headers.some((h) => !columns.includes(h)) ||
    new Set(headers).size !== headers.length
  )
    throw Error('Check the header row against the template. Include type, question and answer.');
  if (!data.length) throw Error('Add at least one question below the headers.');
  if (data.length + existing.length > 200)
    throw Error('This quiz has room for ' + (200 - existing.length) + ' more questions.');
  const seen = new Set(existing.map((q) => q.prompt.trim().toLowerCase()));
  const issues = [];
  const questions = data.map((cells, i) => {
    try {
      if (cells.length !== headers.length)
        throw Error('Column count differs from the header. Put text containing commas in quotes.');
      const q = parseRow(Object.fromEntries(headers.map((h, n) => [h, cells[n].trim()])));
      if (seen.has(q.prompt.toLowerCase())) throw Error('This question already appears in the quiz or file.');
      seen.add(q.prompt.toLowerCase());
      return q;
    } catch (e) {
      issues.push('Row ' + (i + 2) + ' — ' + e.message);
    }
  });
  if (issues.length)
    throw Error(
      issues.slice(0, 5).join('\n') +
        (issues.length > 5 ? '\nAnd ' + (issues.length - 5) + ' more errors.' : ''),
    );
  return questions;
}
