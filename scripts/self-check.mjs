import assert from 'node:assert/strict';
import { PHASES, WEEKS, DAY_ORDER, DAILY_MINUTES, RITUAL, getItems } from '../js/plan-data.js';
import { SESSION_REFS, PAPER_REFS } from '../js/study-guides.js';
import { addDays, daysBetween } from '../js/util.js';
import { generateICS } from '../js/ics.js';
import { buildSchedule, scheduleSummary, PACES } from '../js/schedule.js';
import { sanitizeSettings } from '../js/store.js';
import {
  FLASHCARDS,
  SRS_STEPS,
  emptyFlashState,
  sanitizeFlashState,
  mergeFlashState,
  pickCard,
  rateCard,
  intervalFor,
} from '../js/flashcards.js';

const items = getItems();

assert.equal(items.length, 135, 'expected 135 study-only sessions');
assert.equal(new Set(items.map((item) => item.id)).size, items.length, 'session ids must be unique');
assert.equal(WEEKS.length, 26, 'expected 26 weeks');
assert.equal(PHASES.length, 6, 'expected 6 phases');

const expected = new Map();
for (let week = 1; week <= 20; week += 1) expected.set(week, 5);
for (const week of [21, 22, 23, 24, 25]) expected.set(week, 6);
expected.set(26, 5);

for (const [week, count] of expected) {
  assert.equal(items.filter((item) => item.week === week).length, count, `week ${week} should have ${count} sessions`);
}

for (const phase of PHASES) {
  assert.ok(items.some((item) => item.phaseId === phase.id), `phase ${phase.id} has sessions`);
}

assert.equal(items.filter((item) => item.day === 'sun').length, 25, 'teach-back sessions for weeks 1-25');
assert.ok(!items.some((item) => item.type === 'capstone' && item.week !== 21), 'capstone sessions only in week 21');
assert.ok(items.every((item) => DAY_ORDER.includes(item.day)), 'day keys are valid');
assert.ok(items.every((item) => item.day !== 'sat'), 'no Saturday sessions');
assert.ok(items.every((item) => item.type !== 'lab' && item.type !== 'build'), 'no lab or build session types');
assert.ok(!items.some((item) => /^Lab:|Weekend Build/i.test(item.text)), 'no lab or build sessions in the plan');

assert.equal(addDays('2026-11-30', 7), '2026-12-07');
assert.equal(daysBetween('2026-11-30', '2026-12-07'), 7);

assert.equal(DAILY_MINUTES, 60, 'daily budget should be 60 minutes');
assert.equal(RITUAL.reduce((sum, part) => sum + part.minutes, 0), DAILY_MINUTES, 'ritual should fit the daily budget');

const dated = (items, pace) => {
  const schedule = buildSchedule(items, { startDate: '2026-11-30', pace });
  return items.map((item) => ({ item, date: schedule.get(item.id) }));
};
const byId = new Map(dated(items, 'standard').map((entry) => [entry.item.id, entry.date]));

for (const entry of dated(items, 'standard')) {
  assert.equal(entry.date, addDays('2026-11-30', (entry.item.week - 1) * 7 + entry.item.dayOffset), 'standard pace keeps the Mon-Fri + Sunday mapping');
}

const focused = dated(items, 'focused');
assert.deepEqual(focused.slice(0, 5).map((entry) => entry.date), [
  '2026-11-30', '2026-11-30', '2026-12-01', '2026-12-01', '2026-12-02',
], 'focused pace pairs sessions on the same day');
assert.deepEqual(focused.slice(5, 10).map((entry) => entry.date), [
  '2026-12-03', '2026-12-03', '2026-12-04', '2026-12-04', '2026-12-07',
], 'a new week starts on a fresh day, the teach-back stays with its week, weekends are skipped');
assert.equal(focused[10].date, '2026-12-08', 'week 3 starts the day after week 2 ends');
assert.equal(focused.at(-1).date, '2027-03-17', 'focused pace ends about 15 weeks after a Monday start');

const accelerated = dated(items, 'accelerated');
assert.equal(accelerated[6].date, '2026-12-03', 'accelerated pace runs through the weekend');
assert.equal(scheduleSummary(buildSchedule(items, { startDate: '2026-11-30', pace: 'accelerated' })).studyDays, 78, 'accelerated pace finishes in about 11 weeks');

const intensive = dated(items, 'intensive');
assert.equal(scheduleSummary(buildSchedule(items, { startDate: '2026-11-30', pace: 'intensive' })).studyDays, 52, 'intensive pace finishes in about 7.5 weeks');

const weekendStart = buildSchedule(items.slice(0, 3), { startDate: '2026-12-05', pace: 'focused' });
assert.equal(weekendStart.get('w1-mon'), '2026-12-07', 'a weekend start moves to Monday on weekday paces');

for (const pace of PACES) {
  const schedule = buildSchedule(items, { startDate: '2026-11-30', pace: pace.id });
  assert.equal(schedule.size, items.length, `${pace.id} schedules every session`);
  assert.equal(new Set(schedule.values()).size, scheduleSummary(schedule).studyDays, `${pace.id} dates are unique per session day`);
}

assert.deepEqual(sanitizeSettings({ startDate: '2026-11-30', pace: 'nope' }).pace, 'standard', 'unknown pace falls back to standard');
assert.equal(sanitizeSettings({ startDate: '2026-11-30', pace: 'intensive' }).pace, 'intensive');

const entries = items.slice(0, 3).map((item) => ({ item, date: byId.get(item.id) }));
const ics = generateICS(entries, { weekdayTime: '07:30', weekendTime: '10:00', appUrl: 'https://example.com/' });

assert.ok(ics.startsWith('BEGIN:VCALENDAR'), 'calendar header');
assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'), 'calendar footer');
assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 3, 'one event per session');
assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 3, 'one alarm per session');
assert.ok(ics.includes(`DURATION:PT${DAILY_MINUTES}M`), 'calendar duration matches daily budget');
assert.ok(ics.includes('UID:w1-mon@ds-tracker'), 'stable event uid');

const fullIcs = generateICS(
  [...byId].map(([id, date]) => ({ item: items.find((entry) => entry.id === id), date })),
  { weekdayTime: '07:30', weekendTime: '10:00', appUrl: 'https://example.com/' },
);
const maxLineBytes = Math.max(...fullIcs.split('\r\n').map((line) => Buffer.byteLength(line, 'utf8')));
assert.ok(maxLineBytes <= 75, `ICS folded lines must be <= 75 UTF-8 bytes (got ${maxLineBytes})`);

assert.ok(items.some((item) => item.week === 24 && item.type === 'case'), 'Case Study prefix maps to case type');

const pairedIcs = generateICS(focused.slice(0, 2), { weekdayTime: '07:30', weekendTime: '10:00' });
assert.ok(pairedIcs.includes('DTSTART:20261130T073000'), 'first session of a day uses the weekday time');
assert.ok(pairedIcs.includes('DTSTART:20261130T083000'), 'second session of a day starts after the first ends');

const fullPlanText = items.map((item) => item.text).join('\n');
for (const topic of [
  'OSI model',
  'GraphQL',
  'Object storage',
  'Normalization',
  'Event Sourcing',
  'CQRS',
  'WebSockets',
  'Geohashing',
  'Quadtrees',
  'OIDC',
  'snapshot isolation',
  'Serializable snapshot isolation',
  'Spanner TrueTime',
  'Percolator',
  'Hybrid logical clocks',
  'CRDTs',
  'joint consensus',
  'ReadIndex',
  'CRAQ',
  'URL Shortener',
  'WhatsApp',
  'Twitter',
  'Netflix',
  'Uber',
]) {
  assert.ok(fullPlanText.includes(topic), `plan should include ${topic}`);
}

const itemIds = new Set(items.map((item) => item.id));
for (const refId of Object.keys(SESSION_REFS)) {
  assert.ok(itemIds.has(refId), `SESSION_REFS key ${refId} must match a plan item`);
}

for (const refId of Object.keys(PAPER_REFS)) {
  assert.ok(itemIds.has(refId), `PAPER_REFS key ${refId} must match a plan item`);
  assert.ok(/^https:\/\//.test(PAPER_REFS[refId][1]), `PAPER_REFS ${refId} invalid url`);
}

for (const item of items) {
  assert.ok(item.refTitle && item.refTitle.length > 3, `${item.id} missing refTitle`);
  if (PAPER_REFS[item.id]) {
    assert.equal(item.paperUrl, PAPER_REFS[item.id][1], `${item.id} exposes its paper link`);
    assert.ok(item.prompt.includes(PAPER_REFS[item.id][1]), `${item.id} prompt cites the paper`);
  } else {
    assert.equal(item.paperUrl, '', `${item.id} has no paper link`);
  }
  assert.ok(/^https:\/\//.test(item.refUrl), `${item.id} invalid refUrl: ${item.refUrl}`);
  assert.ok(item.refSummary && item.refSummary.length > 20, `${item.id} missing refSummary`);
  assert.ok(item.prompt && item.prompt.includes('socratic-tutor'), `${item.id} missing socratic-tutor prompt`);
}

assert.equal(Object.keys(FLASHCARDS).length, items.length, 'one flashcard per session');
for (const item of items) {
  const card = FLASHCARDS[item.id];
  assert.ok(Array.isArray(card) && card[0].length > 15, `${item.id} missing flashcard question`);
  assert.ok(Array.isArray(card) && card[1].length > 40, `${item.id} missing flashcard answer`);
}

const flash = emptyFlashState();
const first = pickCard(flash, items, '2026-12-01');
assert.equal(first.id, 'w1-mon', 'first new card follows plan order');
assert.equal(first.kind, 'new');
assert.equal(pickCard(flash, items, '2026-12-01').remaining, 0);

rateCard(flash, first.id, 'got', '2026-12-01');
assert.equal(flash.cards['w1-mon'].due, '2026-12-04', 'new card + 3 days');
assert.equal(pickCard(flash, items, '2026-12-01'), null, 'only one new card per day');

const second = pickCard(flash, items, '2026-12-02');
assert.equal(second.id, 'w1-tue', 'next new card on the next day');
assert.equal(intervalFor(flash, second.id, second.kind), SRS_STEPS[0]);
rateCard(flash, second.id, 'again', '2026-12-02');
assert.equal(flash.cards['w1-tue'].due, '2026-12-03', 'again comes back tomorrow');

const review = pickCard(flash, items, '2026-12-03');
assert.equal(review.id, 'w1-tue', 'due reviews take priority over new cards');
assert.equal(review.kind, 'due');
assert.equal(intervalFor(flash, review.id, review.kind), SRS_STEPS[1]);
rateCard(flash, review.id, 'got', '2026-12-03');
assert.equal(flash.cards['w1-tue'].due, '2026-12-10', 'review step advances to 7 days');
assert.equal(pickCard(flash, items, '2026-12-03').kind, 'new', 'a new card is still offered after reviews');

for (let i = 0; i < 10; i += 1) rateCard(flash, 'w1-mon', 'got', '2026-12-04');
assert.equal(flash.cards['w1-mon'].step, SRS_STEPS.length - 1, 'step caps at the last interval');
assert.equal(flash.days['2026-12-04'], 10, 'review counts accumulate per day');

const dirty = sanitizeFlashState({
  cards: { 'w1-mon': { due: '2026-12-04', step: 99 }, 'w1-tue': { due: 'bad', step: 1 }, 'w1-wed': { due: '2026-12-05', step: 2 } },
  days: { '2026-12-01': 2, bad: 3, '2026-12-02': 0 },
  lastNew: '2026-12-01',
});
assert.deepEqual(Object.keys(dirty.cards), ['w1-mon', 'w1-wed'], 'invalid cards dropped');
assert.equal(dirty.cards['w1-mon'].step, 0, 'out-of-range step reset');
assert.deepEqual(dirty.days, { '2026-12-01': 2 }, 'invalid day counts dropped');

const merged = mergeFlashState(
  { cards: { 'w1-mon': { due: '2026-12-10', step: 1 } }, days: { '2026-12-01': 2 }, lastNew: '2026-12-01' },
  { cards: { 'w1-mon': { due: '2026-12-20', step: 3 }, 'w2-mon': { due: '2026-12-05', step: 0 } }, days: { '2026-12-01': 1, '2026-12-03': 4 }, lastNew: '2026-12-03' },
);
assert.equal(merged.cards['w1-mon'].step, 3, 'merge keeps the more advanced card');
assert.ok(merged.cards['w2-mon'], 'merge adds missing cards');
assert.deepEqual(merged.days, { '2026-12-01': 2, '2026-12-03': 4 }, 'merge keeps max counts');
assert.equal(merged.lastNew, '2026-12-03', 'merge keeps the latest new-card day');

console.log(`Self-check passed: ${Object.keys(PAPER_REFS).length} paper links · ${items.length} sessions · ${WEEKS.length} weeks · ${PHASES.length} phases · ${Object.keys(FLASHCARDS).length} flashcards · study guides & ICS ok.`);
