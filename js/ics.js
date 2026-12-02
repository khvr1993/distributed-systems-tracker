import { DAILY_MINUTES } from './plan-data.js';
import { parseDateStr } from './util.js';

const DURATION = `PT${DAILY_MINUTES}M`;

const TYPE_LABEL = {
  learn: 'Learn',
  failure: 'Failure day',
  case: 'Case study',
  review: 'Teach-back',
  capstone: 'Capstone',
};

function pad(value) {
  return String(value).padStart(2, '0');
}

function icsDateTime(dateValue, timeValue) {
  const [y, m, d] = dateValue.split('-');
  const [hh, mm] = timeValue.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function addMinutes(timeValue, minutes) {
  const [hh, mm] = timeValue.split(':').map(Number);
  const total = hh * 60 + mm + minutes;
  return `${pad(Math.floor(total / 60) % 24)}:${pad(total % 60)}`;
}

function escapeICS(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

const encoder = new TextEncoder();

function foldLine(line) {
  let out = '';
  let current = '';
  let bytes = 0;
  for (const char of line) {
    const charBytes = encoder.encode(char).length;
    if (bytes + charBytes > 75) {
      out += `${current}\r\n `;
      current = char;
      bytes = 1 + charBytes;
    } else {
      current += char;
      bytes += charBytes;
    }
  }
  return out + current;
}

function utcStamp() {
  const d = new Date();
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export function generateICS(entries, settings) {
  const stamp = utcStamp();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DS Tracker//Distributed Systems 26-week plan//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    foldLine('X-WR-CALNAME:DS Tracker — Distributed Systems'),
    foldLine('X-WR-CALDESC:26-week distributed systems study plan with alerts.'),
  ];

  for (const entry of entries) {
    const { item, date } = entry;
    const weekend = [0, 6].includes(parseDateStr(date).getDay());
    const slot = entries.filter((other) => other.date === date).indexOf(entry);
    const time = addMinutes(weekend ? settings.weekendTime : settings.weekdayTime, slot * DAILY_MINUTES);
    const label = TYPE_LABEL[item.type] || 'Session';
    const title = `DS W${item.week} · ${label}: ${item.text}`;
    const description = [
      `Week ${item.week} — ${item.weekTitle}`,
      item.text,
      item.refSummary ? `Takeaway: ${item.refSummary}` : '',
      item.refUrl ? `Reference: ${item.refTitle} — ${item.refUrl}` : '',
      `Estimated time: ${DAILY_MINUTES} minutes`,
      settings.appUrl ? `Open tracker: ${settings.appUrl}` : '',
    ].filter(Boolean).join('\n');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${item.id}@ds-tracker`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${icsDateTime(date, time)}`);
    lines.push(`DURATION:${DURATION}`);
    lines.push(foldLine(`SUMMARY:${escapeICS(title)}`));
    lines.push(foldLine(`DESCRIPTION:${escapeICS(description)}`));
    lines.push('BEGIN:VALARM');
    lines.push('TRIGGER:-PT10M');
    lines.push('ACTION:DISPLAY');
    lines.push(foldLine(`DESCRIPTION:${escapeICS(`DS Tracker: ${item.text}`)}`));
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}
