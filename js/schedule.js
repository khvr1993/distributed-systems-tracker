import { DAILY_MINUTES } from './plan-data.js';
import { addDays, parseDateStr } from './util.js';

export const PACES = [
  { id: 'standard', label: 'Standard', perDay: 1, weekend: false, note: '1 session a day, Mon to Fri; teach-back on Sunday' },
  { id: 'focused', label: 'Focused', perDay: 2, weekend: false, note: '2 sessions a day, Mon to Fri; weekends off' },
  { id: 'accelerated', label: 'Accelerated', perDay: 2, weekend: true, note: '2 sessions a day, every day' },
  { id: 'intensive', label: 'Intensive', perDay: 3, weekend: true, note: '3 sessions a day, every day' },
];

export const DEFAULT_PACE = 'standard';

export function isPace(id) {
  return PACES.some((pace) => pace.id === id);
}

export function paceById(id) {
  return PACES.find((pace) => pace.id === id) || PACES[0];
}

function isWeekend(date) {
  const weekday = parseDateStr(date).getDay();
  return weekday === 0 || weekday === 6;
}

export function nextStudyDate(date, pace) {
  let cursor = date;
  while (!pace.weekend && isWeekend(cursor)) cursor = addDays(cursor, 1);
  return cursor;
}

export function buildSchedule(items, settings) {
  const pace = paceById(settings.pace);
  const schedule = new Map();
  if (pace.id === DEFAULT_PACE) {
    for (const item of items) {
      schedule.set(item.id, addDays(settings.startDate, (item.week - 1) * 7 + item.dayOffset));
    }
    return schedule;
  }

  let cursor = settings.startDate;
  let currentWeek = null;
  let batch = [];
  const flush = () => {
    if (!batch.length) return;
    cursor = nextStudyDate(cursor, pace);
    for (const item of batch) schedule.set(item.id, cursor);
    cursor = addDays(cursor, 1);
    batch = [];
  };
  for (const item of items) {
    if (item.week !== currentWeek) {
      flush();
      currentWeek = item.week;
    }
    batch.push(item);
    if (batch.length === pace.perDay) flush();
  }
  flush();
  return schedule;
}

export function scheduleSummary(schedule) {
  const dates = [...new Set(schedule.values())].sort();
  return {
    start: dates[0],
    end: dates[dates.length - 1],
    studyDays: dates.length,
  };
}

export function dailyLoad(pace) {
  const minutes = pace.perDay * DAILY_MINUTES;
  return minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`;
}
