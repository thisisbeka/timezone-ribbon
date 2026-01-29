const test = require('node:test');
const assert = require('node:assert/strict');
const {localTime, workTime, openings, toCalendar} = require('./zone');
const day = Date.parse('2025-01-12T00:00:00Z');
const hour = 3600000;

test('local day and fractional offset', () => {
  assert.equal(localTime(day,'Asia/Kathmandu').time, '05:45');
  assert.equal(localTime(day,'America/New_York').date, '2025-01-11');
});
test('spring forward in New York', () => {
  const spring = Date.parse('2025-03-09T06:30Z');
  assert.equal(localTime(spring,'America/New_York').time, '01:30');
  assert.equal(localTime(spring + hour,'America/New_York').time, '03:30');
});
test('two distinct instants during fall back', () => {
  const autumn = Date.parse('2025-11-02T05:30Z');
  const where = 'America/New_York';
  assert.deepEqual(localTime(autumn,where), localTime(autumn + hour,where));
});
test('entire meeting must fit within common hours', () => {
  const options = openings(day, ['Europe/London','Europe/Moscow'], 60);
  assert.equal(options.length, 21);
  assert.equal(options[0], day + 9 * hour);
  assert.equal(options.at(-1), day + 14 * hour);
  assert.equal(workTime(day + 18 * hour, 'UTC'), false);
});
test('no overlap and invalid interval', () => {
  assert.deepEqual(openings(day, ['America/New_York','Asia/Tokyo'], 15), []);
  assert.throws(() => openings(day,['UTC'], 1));
});
test('work can continue across UTC midnight', () => {
  assert.ok(openings(day, ['America/Los_Angeles'], 60).includes(day + 23.75 * hour));
});
test('calendar encodes absolute times and CRLF', () => {
  const event = toCalendar(day + 23.5 * hour, 60);
  assert.ok(event.includes('DTSTART:20250112T233000Z\r\nDTEND:20250113T003000Z'));
  assert.ok(event.endsWith('END:VCALENDAR\r\n'));
});
