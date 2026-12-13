import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseQuizCsv } from '../src/lib/quizCsv.js';

const template = readFileSync('public/quiz-template.csv', 'utf8');
test('question import template supports all question types, quoted prompts and BOM', () => {
  const items = parseQuizCsv('\uFEFF' + template);
  assert.deepEqual(
    items.map((q) => q.solution),
    [[0], [0, 2], [0], 8],
  );
  assert.equal(items[0].prompt, 'Which element represents a link, given an href?');
  assert.equal(items[1].marks, 2);
  assert.deepEqual(items[2].options, ['True', 'False']);
  const [numeric] = parseQuizCsv('question,type,answer\r\n"Two\nlines, ""quoted""",numeric,-2.5');
  assert.equal(numeric.prompt, 'Two\nlines, "quoted"');
  assert.equal(numeric.solution, -2.5);
});
test('reject a whole import for a malformed row, invalid answer, duplicate or oversize quiz', () => {
  assert.throws(() => parseQuizCsv(template.replace('A|C', 'A|F')), /Row 3/);
  assert.throws(() => parseQuizCsv(template.replace('True,1', 'True,1,2')), /Row 4/);
  assert.throws(() => parseQuizCsv(template.replace('True,1', 'Yes,1')), /Row 4/);
  assert.throws(() => parseQuizCsv(template.replace('numeric,', 'unknown,')), /Row 5/);
  assert.throws(() => parseQuizCsv(template.replace('option_a', 'option_b')), /header/);
  assert.throws(() => parseQuizCsv(template, parseQuizCsv(template)), /already appears/);
  assert.throws(() => parseQuizCsv(template, Array(197)), /room for 3/);
  assert.throws(() => parseQuizCsv('type,question,answer\nnumeric,value,'), /Row 2/);
});
