// Sets the number wheels and the lamps. wide.svg and phone.svg are normal pictures, only these parts of them change.
const HOUR = 3600;
const DAY = 24 * HOUR;
const digits = (n, wheels) => [...String(Math.min(Math.floor(n), 10 ** wheels - 1)).padStart(wheels, '0')].map(Number);

/**
 * now.views   profile views. `before` is what the counter shows when the picture opens, then it rolls on
 * now.up      which projects are online, true or false for every lamp
 * now.merged  merged pull requests
 * now.last    seconds since my last commit
 * Anything that is missing stays as it is in the file.
 */
export function draw(svg, now, before = now.views) {
  const wheels = {};
  const put = (id, how, style) => { wheels[id] = `id="${id}" class="w${how && ` ${how}`}" style="${style}"`; };
  const count = (name, n, size) => digits(n, size).forEach((d, i) => put(`${name}-${i}`, n < 10 ** (size - 1 - i) ? 'zero' : '', `--b:${d}`)); // zeros in front are darker, so it reads faster

  const from = digits(before, 5);
  digits(now.views, 5).forEach((to, i) => put(`views-${i}`, now.views < 10 ** (4 - i) ? 'roll zero' : 'roll', `--a:${from[i]};--b:${to < from[i] ? to + 10 : to}`)); // from 9 a wheel turns on to 0, never back
  if (now.merged !== undefined) count('merged', now.merged, 3);
  if (now.up) count('up', now.up.filter(Boolean).length, 2);

  const days = now.last >= 100 * HOUR; // the hour window has two wheels
  if (now.last !== undefined) {
    const [a, b] = days ? [now.last / DAY, (now.last % DAY) / HOUR] : [now.last / HOUR, (now.last % HOUR) / 60];
    const d = [...digits(a, 2), ...digits(b, 2)];
    const turns = [['h-0', 'step', 100 * HOUR], ['h-1', 'step', 10 * HOUR], ['min-0', 'six', HOUR], ['min-1', 'minute', HOUR / 6]]; // how long one full turn takes
    turns.forEach(([id, how, turn], i) => (days ? put(id, '', `--b:${d[i]}`) : put(id, how, `--b:${d[i]};--t:${turn}s;--d:-${(now.last % turn).toFixed(2)}s`)));
  }

  let out = svg.replace(/id="(\w+-\d)" class="w[^"]*" style="[^"]*"/g, (same, id) => wheels[id] ?? same);
  if (now.up) out = out.replace(/id="lamp-(\d+)" class="[^"]*"/g, (_, i) => `id="lamp-${i}" class="lamp${now.up[i] ? '' : ' off'}"`);
  return days ? out.replace('id="hours-min"', '$& display="none"').replace('id="days-hours" display="none"', 'id="days-hours"') : out;
}
