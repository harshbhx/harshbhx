// Sets the wheels, the lamps, the label and the stamp on the panel. wide.svg and phone.svg are normal pictures, only these parts change.
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const digits = (n, wheels) => [...String(Math.min(Math.floor(n), 10 ** wheels - 1)).padStart(wheels, '0')].map(Number);
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const india = (at) => Object.fromEntries(clock.formatToParts(at).map((p) => [p.type, p.value]));

/**
 * n.views    profile views
 * n.up       which projects are online, true or false for every lamp
 * n.tests    how many tests each project has
 * n.merge    the newest pull request that somebody merged, { repo, at }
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
  count('tests', Object.values(n.tests).reduce((a, b) => a + b, 0), 4);

  const ago = Math.max(0, n.checked - n.last);
  const days = ago >= 100 * HOUR; // the window has two wheels, so after that it says days and hours
  show('h', days ? ago / DAY : ago / HOUR, 2);
  show('min', days ? (ago % DAY) / HOUR : (ago % HOUR) / 60_000, 2);

  let out = svg
    .replace(/id="(\w+-\d)" class="w[^"]*" style="[^"]*"/g, (same, id) => `id="${id}" ${wheels[id]}`)
    .replace(/id="lamp-(\d+)" class="[^"]*"/g, (_, i) => `id="lamp-${i}" class="lamp${n.up[i] ? '' : ' off'}"`)
    .replace(/(<g id="stamp" data-at="([^"]*)">).*?(<\/g><!--\/stamp-->)/, (_, open, at, close) => open + write(svg, stamp(n.checked), at).text + close)
    .replace(/(<g id="tape" data-at="([^"]*)">).*?(<\/g><!--\/tape-->)/, (_, open, at, close) => open + tape(svg, label(n.merge), at) + close);
  if (days) out = out.replace('id="hours-min"', '$& display="none"').replace('id="days-hours" display="none"', 'id="days-hours"');
  return out;
}

export function stamp(at) {
  const t = india(at);
  return `checked ${t.day} ${t.month}, ${t.hour}:${t.minute} India time`;
}

export function label({ repo, at }) {
  const t = india(at);
  return `last PR merged: ${repo.length > 32 ? `${repo.slice(0, 30)}..` : repo}, ${t.day} ${t.month}`;
}

/** Writes with the letters that are in the picture. `at` is "left, middle or right, x, y, size" */
function write(svg, text, at, spread = 0) {
  const [side, x, y, size] = at.split(' ');
  const wide = Object.fromEntries([...svg.matchAll(/id="s(\d+)" data-w="([\d.]+)"/g)].map((m) => [m[1], Number(m[2])]));
  let end = 0;
  const all = [...text].map((c) => c.charCodeAt(0)).map((c) => { const use = c === 32 ? '' : `<use href="#s${c}" x="${end.toFixed(1)}"/>`; end += wide[c] + spread; return use; });
  const k = size / 10;
  const from = x - (end - spread) * k * { left: 0, middle: 0.5, right: 1 }[side];
  return { text: `<g transform="translate(${from.toFixed(1)} ${y}) scale(${k})">${all.join('')}</g>`, from, width: (end - spread) * k };
}

/** A strip from a label maker, as long as the text */
function tape(svg, text, at) {
  const [side, x, y, size] = at.split(' ');
  const pad = 9;
  const high = size * 2.3;
  const base = Number(y) + size / 2;
  const middle = { left: pad, middle: 0, right: -pad }[side];
  const t = write(svg, text, `${side} ${Number(x) + middle} ${base.toFixed(1)} ${size}`, 0.55);
  const [l, top, w] = [t.from - pad, y - high / 2, t.width + 2 * pad];
  const box = (dx, dy, more) => `<rect x="${(l + dx).toFixed(1)}" y="${(top + dy).toFixed(1)}" width="${w.toFixed(1)}" height="${high.toFixed(1)}" rx="1.2" ${more}/>`;
  return `<g transform="rotate(-.6 ${l.toFixed(1)} ${y})">${box(1, 2, 'opacity=".22"')}${box(0.5, 1, 'opacity=".3"')}${box(0, 0, 'fill="url(#tape-blue)"')}<rect x="${(l + 1).toFixed(1)}" y="${(top + 0.8).toFixed(1)}" width="${(w - 2).toFixed(1)}" height=".8" fill="#fff" opacity=".38"/><g fill="#0b2f86" opacity=".6" transform="translate(.5 .8)">${t.text}</g><g fill="#f5f9ff">${t.text}</g></g>`; // stuck on by hand, so a little crooked
}
