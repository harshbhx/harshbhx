// Sets the wheels, the lamps and the stamp. wide.svg and phone.svg are normal pictures, only these parts of them change.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const digits = (n, wheels) => [...String(Math.min(Math.floor(n), 10 ** wheels - 1)).padStart(wheels, '0')].map(Number);
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/**
 * n.views    profile views
 * n.up       which projects are online, true or false for every lamp
 * n.merged   merged pull requests
 * n.last     when I last committed
 * n.checked  when all of this was checked
 */
export function draw(svg, n) {
  const wheels = {};
  const show = (name, value, size) => digits(value, size).forEach((d, i) => { wheels[`${name}-${i}`] = `class="w" style="--b:${d}"`; });
  const count = (name, value, size) => { // zeros in front are darker, so it reads faster
    show(name, value, size);
    for (let i = 0; value < 10 ** (size - 1 - i) && i < size - 1; i++) wheels[`${name}-${i}`] = 'class="w zero" style="--b:0"';
  };
  count('views', n.views, 5);
  count('up', n.up.filter(Boolean).length, 2);
  count('merged', n.merged, 3);

  const ago = Math.max(0, n.checked - n.last);
  const days = ago >= 100 * HOUR; // the window has two wheels, so after that it says days and hours
  show('h', days ? ago / DAY : ago / HOUR, 2);
  show('min', days ? (ago % DAY) / HOUR : (ago % HOUR) / 60_000, 2);

  let out = svg
    .replace(/id="(\w+-\d)" class="w[^"]*" style="[^"]*"/g, (same, id) => `id="${id}" ${wheels[id]}`)
    .replace(/id="lamp-(\d+)" class="[^"]*"/g, (_, i) => `id="lamp-${i}" class="lamp${n.up[i] ? '' : ' off'}"`)
    .replace(/(<g id="stamp" data-at="([^"]*)">).*?(<\/g>)/, (_, open, at, close) => open + letters(svg, stamp(n.checked), at) + close);
  if (days) out = out.replace('id="hours-min"', '$& display="none"').replace('id="days-hours" display="none"', 'id="days-hours"');
  return out;
}

export function stamp(at) {
  const p = Object.fromEntries(clock.formatToParts(at).map((x) => [x.type, x.value]));
  return `checked ${p.day} ${p.month}, ${p.hour}:${p.minute} India time`;
}

/** Writes a text with the letters that are in the picture. `at` is "left, middle or right, x, y". */
function letters(svg, text, at) {
  const [side, x0, y] = at.split(' ');
  const width = Object.fromEntries([...svg.matchAll(/id="s(\d+)" data-w="([\d.]+)"/g)].map((m) => [m[1], Number(m[2])]));
  const codes = [...text].map((c) => c.charCodeAt(0));
  const whole = codes.reduce((sum, c) => sum + width[c], 0);
  let x = Number(x0) - whole * { left: 0, middle: 0.5, right: 1 }[side];
  return codes.map((c) => { const use = c === 32 ? '' : `<use href="#s${c}" x="${x.toFixed(2)}" y="${y}"/>`; x += width[c]; return use; }).join('');
}
