'use strict';

const $ = id => document.getElementById(id);
const zones = ['Europe/London', 'Europe/Moscow', 'Asia/Almaty'];
const available = new Set(['UTC', 'America/New_York', 'Europe/Berlin', 'Asia/Tokyo',
  'Asia/Tbilisi', 'Asia/Kathmandu', ...zones, ...Intl.supportedValuesOf('timeZone')]);
const pad = n => String(n).padStart(2, '0');
const time = i => pad(Math.floor(i / 60)) + ':' + pad(i % 60);

$('date').value = new Date().toISOString().slice(0, 10);
for (let i = 0; i < 1440; i += 15) $('start').add(new Option(time(i), i));
$('start').value = '660';
for (const zone of [...available].sort()) $('zone').add(new Option(zone, zone));
$('zone').value = 'Europe/Berlin';

function add(parent, tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
for (let hour = 0; hour < 24; hour++) add($('hours'), 'span', hour % 3 ? '' : pad(hour));

function dateLabel(local) {
  return new Intl.DateTimeFormat('ru', {timeZone:'UTC', day:'numeric', month:'short', weekday:'short'})
    .format(new Date(local.date));
}

function renderZone(zone, midnight, start, duration) {
  const first = localTime(start, zone);
  const last = localTime(start + duration * minute, zone);
  const row = add($('rows'), 'div');
  row.className = 'row';
  const name = add(row, 'div');
  add(name, 'strong', zone.split('/').at(-1).replaceAll('_', ' '));
  add(name, 'small', zone);
  const period = add(row, 'div');
  add(period, 'b', first.time + ' – ' + last.time);
  add(period, 'small', dateLabel(first) + (last.date === first.date ? '' : ' → ' + dateLabel(last)));
  const track = add(row, 'div');
  track.className = 'track';
  for (let h = 0; h < 24; h++) {
    const hourly = add(track, 'button');
    const instant = midnight + h * 60 * minute;
    const local = localTime(instant, zone);
    hourly.title = pad(h) + ':00 UTC · ' + local.time + ' ' + zone;
    hourly.setAttribute('aria-label', hourly.title);
    for (let q = 0; q < 4; q++) {
      const at = instant + q * 15 * minute;
      const piece = add(hourly, 'span');
      if (workTime(at, zone)) piece.className = 'work';
      if (start <= at && at < start + duration * minute) piece.className = 'selected';
    }
    hourly.onclick = () => {
      $('start').value = h * 60;
      render();
      $('start').focus();
    };
  }
  const remove = add(row, 'button', '×');
  remove.className = 'remove';
  remove.setAttribute('aria-label', 'Убрать ' + zone);
  remove.disabled = zones.length === 1;
  remove.onclick = () => {
    zones.splice(zones.indexOf(zone), 1);
    render();
  };
}

function render() {
  $('notice').textContent = '';
  $('rows').replaceChildren();
  $('openings').replaceChildren();
  $('download').disabled = !$('date').validity.valid;
  if ($('download').disabled) {
    $('notice').textContent = 'Выберите дату с 2000 по 2099 год.';
    return;
  }
  const midnight = $('date').valueAsNumber;
  const start = midnight + +$('start').value * minute;
  const duration = +$('duration').value;
  zones.forEach(zone => renderZone(zone, midnight, start, duration));
  for (const at of openings(midnight, zones, duration)) {
    const mins = (at - midnight) / minute;
    const choice = add($('openings'), 'button', time(mins));
    choice.setAttribute('aria-pressed', at === start);
    choice.onclick = () => {
      $('start').value = mins;
      render();
      $('openings').querySelector('[aria-pressed=true]').focus();
    };
  }
  if (!$('openings').childElementCount) {
    $('openings').textContent = 'Встреча не помещается в рабочий день всех участников. Попробуйте другую длительность или выберите время вручную.';
  }
  $('download').onclick = () => {
    const file = new Blob([toCalendar(start, duration)], {type:'text/calendar;charset=utf-8'});
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'meeting-' + $('date').value + '.ics';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
}

for (const id of ['date','start','duration']) $(id).onchange = render;
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  if (zones.includes($('zone').value)) {
    $('notice').textContent = 'Этот часовой пояс уже есть в списке.';
    return;
  }
  zones.push($('zone').value);
  render();
};
render();
