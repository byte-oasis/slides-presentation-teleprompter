import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from '../tools/build.mjs';
await import('../js/talk.js'); await import('../js/slides.js');
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const talk = Talk.parse(read('scripts/talk.md'));

test('the script has one section for each slide', () => assert.equal(talk.slides.length, SLIDES.length));
test('each paragraph has its own step on the slide', () => {
  talk.slides.forEach((s, i) => assert.equal(maxStep(i) + 1, talk.steps.filter((x) => x.slide === i).length, `slide ${i + 1}: ${s.title}`));
});
test('cues, notes and slides are told apart', () => {
  const t = Talk.parse('# T\r\n\r\n## Notes: Mine\r\n- a\r\n\r\n## One\r\n> look up\r\n\r\nHello there\r\nfriend.\r\n\r\nBye.');
  assert.equal(t.title, 'T'); assert.deepEqual(t.sections.map((s) => s.notes), [true, false]);
  assert.deepEqual(t.steps, [{ slide: 0, step: 0, words: 3 }, { slide: 0, step: 1, words: 1 }]);
});
test('time left goes down to zero', () => {
  const n = talk.steps.length;
  assert.ok(Talk.secondsLeft(talk.steps, 0, 0, 130) > Talk.secondsLeft(talk.steps, 5, .5, 130));
  assert.equal(Talk.secondsLeft(talk.steps, n - 1, 1, 130), 0);
});
test('presentation.html is up to date (run npm run build)', () => assert.ok(read('presentation.html') === build()));
