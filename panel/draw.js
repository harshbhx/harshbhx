// Sets the number wheels. wide.svg and phone.svg are normal pictures, only the wheels in them move.
const WHEELS = { views: 5, days: 3, merged: 3, hours: 3 };
const digit = (n, wheels, i) => Number(String(Math.min(n, 10 ** wheels - 1)).padStart(wheels, '0')[i]);

/** `before` is what the view counter shows when the picture opens. Then it rolls on to `now.views`. */
export function draw(svg, now, before = now.views) {
  const away = now.hours > 99; // four days without a commit: show my longest streak in that window instead
  const shown = away ? { ...now, hours: now.streak } : now;
  const out = svg.replace(/id="(\w+)-(\d)" style="[^"]*"/g, (same, key, i) => {
    if (shown[key] === undefined) return same; // not known yet, keep the number that is in the file
    const to = digit(shown[key], WHEELS[key], i);
    const from = key === 'views' ? digit(before, WHEELS.views, i) : to;
    return `id="${key}-${i}" style="--a:${from};--b:${to < from ? to + 10 : to}"`; // from 9 a wheel turns on to 0, never back
  });
  return away ? out.replace('id="label-hours"', '$& display="none"').replace('id="label-streak" display="none"', 'id="label-streak"') : out;
}
