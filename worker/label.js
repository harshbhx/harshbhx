// The blue strip from a label maker. It says which project merged my code last.
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

export function says({ repo, at }) {
  const t = Object.fromEntries(clock.formatToParts(at).map((p) => [p.type, p.value]));
  return `last PR merged: ${repo.length > 26 ? `${repo.slice(0, 24)}..` : repo}, ${t.day} ${t.month}`;
}

/** svg: label.svg, which has all the letters in it. merge: { repo, at } */
export function label(svg, merge) {
  const wide = Object.fromEntries([...svg.matchAll(/id="s(\d+)" data-w="([\d.]+)"/g)].map((m) => [m[1], Number(m[2])]));
  let end = 0;
  const text = [...says(merge)].map((c) => c.charCodeAt(0)).map((c) => {
    const use = c === 32 ? '' : `<use href="#s${c}" x="${end.toFixed(1)}"/>`;
    end += (wide[c] ?? 0) + 0.7;
    return use;
  }).join('');
  const width = (end + 21).toFixed(1);
  const strip = (x, y, more) => `<rect x="${x}" y="${y}" width="${width}" height="22" rx="1.4" ${more}/>`;
  const print = (x, y, fill, opacity) => `<g transform="translate(${x} ${y})" fill="${fill}" opacity="${opacity}">${text}</g>`;
  return svg.replace('<g id="tape"></g>', () => `<g transform="translate(${((400 - width) / 2).toFixed(1)} 6) rotate(-.6)">${strip(1.2, 2.4, 'opacity=".22"')}${strip(0.6, 1.2, 'opacity=".3"')}${strip(0, 0, 'fill="url(#tape-blue)"')}<rect x="1" y=".8" width="${(end + 19).toFixed(1)}" height=".9" fill="#fff" opacity=".38"/>${print(11, 16.9, '#0b2f86', 0.6)}${print(10.5, 16, '#f5f9ff', 1)}</g>`);
}
