// Sets the number wheels. wide.svg and phone.svg are normal pictures, only the wheels in them move.
const HOUR = 3600;
const DAY = 24 * HOUR;
const digits = (n, wheels) => [...String(Math.min(Math.floor(n), 10 ** wheels - 1)).padStart(wheels, '0')].map(Number);
const sec = (n) => `${Number(n.toFixed(6))}s`;

/**
 * now.views   profile views. `before` is what the counter shows when the picture opens, then it rolls on
 * now.npm     downloads so far, and now.speed how many come in every second
 * now.merged  merged pull requests
 * now.last    seconds since my last commit
 * Anything that is missing keeps the number that is in the file.
 */
export function draw(svg, now, before = now.views) {
  const wheels = {};
  const put = (id, how, style) => { wheels[id] = `id="${id}" class="w${how && ` ${how}`}" style="${style}"`; };
  const spin = (id, how, digit, turn, into) => put(id, how, `--b:${digit};--t:${sec(turn)};--d:-${sec(into % turn)}`); // one turn takes `turn` seconds

  const quiet = (n, wheels, i) => (n < 10 ** (wheels - 1 - i) ? ' zero' : ''); // zeros in front of a number are darker, so it reads faster

  const from = digits(before, 5);
  digits(now.views, 5).forEach((to, i) => put(`views-${i}`, `roll${quiet(now.views, 5, i)}`, `--a:${from[i]};--b:${to < from[i] ? to + 10 : to}`)); // from 9 a wheel turns on to 0, never back

  if (now.merged !== undefined) digits(now.merged, 3).forEach((d, i) => put(`merged-${i}`, quiet(now.merged, 3, i).trim(), `--b:${d}`));

  if (now.speed) {
    digits(now.npm, 10).forEach((d, i) => {
      const turn = 10 ** (10 - i) / now.speed;
      const how = i > 7 ? 'turn' : i === 7 ? 'tenth' : i === 6 ? 'hundredth' : 'step';
      spin(`npm-${i}`, how + quiet(now.npm, 10, i), d, turn, now.npm / now.speed);
    });
  }

  const days = now.last >= 100 * HOUR; // the hour window has two wheels
  if (now.last !== undefined) {
    const [a, b] = days ? [now.last / DAY, (now.last % DAY) / HOUR] : [now.last / HOUR, (now.last % HOUR) / 60];
    const d = [...digits(a, 2), ...digits(b, 2)];
    const turns = [['h-0', 'step', 100 * HOUR], ['h-1', 'step', 10 * HOUR], ['min-0', 'six', HOUR], ['min-1', 'minute', HOUR / 6]];
    turns.forEach(([id, how, turn], i) => (days ? put(id, '', `--b:${d[i]}`) : spin(id, how, d[i], turn, now.last)));
  }

  const out = svg.replace(/id="(\w+-\d)" class="[^"]*" style="[^"]*"/g, (same, id) => wheels[id] ?? same);
  return days ? out.replace('id="hours-min"', '$& display="none"').replace('id="days-hours" display="none"', 'id="days-hours"') : out;
}
