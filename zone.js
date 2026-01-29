'use strict';

const minute = 60000;
const clocks = new Map();

function localTime(instant, zone) {
  if (!clocks.has(zone)) {
    clocks.set(zone, new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }));
  }
  const parts = Object.fromEntries(clocks.get(zone).formatToParts(instant)
    .map(({type, value}) => [type, value]));
  const {year, month, day, hour, minute: min} = parts;
  return {date: year + '-' + month + '-' + day, time: hour + ':' + min, minutes: +hour * 60 + +min};
}

// Start from an absolute instant. A repeated local hour during a DST change
// therefore still maps to two distinct UTC instants.
function workTime(instant, zone) {
  const {minutes} = localTime(instant, zone);
  return minutes >= 9 * 60 && minutes < 18 * 60;
}

function openings(midnight, zones, duration) {
  if (!Number.isInteger(duration) || duration < 15 || duration > 180 || duration % 15) {
    throw RangeError('Длительность должна быть кратна 15 минутам.');
  }
  const units = duration / 15;
  const slots = Array.from({length:96 + units - 1}, (_, i) => {
    const time = midnight + 15 * minute * i;
    return zones.every(zone => workTime(time, zone));
  });
  const result = [];
  for (let i = 0; i < 96; i++) {
    if (slots.slice(i, i + units).every(Boolean)) result.push(midnight + i * minute * 15);
  }
  return result;
}

function stamp(instant) {
  return new Date(instant).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
}

function toCalendar(start, duration, now = Date.now()) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Timezone Ribbon//RU',
    'BEGIN:VEVENT', 'UID:' + start + '-' + duration + '@timezone-ribbon.local',
    'DTSTAMP:' + stamp(now), 'DTSTART:' + stamp(start),
    'DTEND:' + stamp(start + duration * minute),
    'SUMMARY:Встреча команды', 'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}

if (typeof module !== 'undefined') module.exports = {localTime, workTime, openings, toCalendar};
