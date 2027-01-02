// The steel counter next to the medals. It counts my pull requests that got merged into other people's projects.
// It always rests on the real number. Every few seconds somebody clicks the button three times and it counts the last ones again.
const ROUND = 6; // seconds
const CLICKS = [0.5, 1.25, 1.85];
const NEXT = 37; // from one number on a wheel to the next

const percent = (second) => `${Number(((second / ROUND) * 100).toFixed(2))}%`;
const keyframes = (name, list) => `@keyframes ${name}{${list.map(([when, what]) => `${when}{${what}}`).join('')}}`;
const turnBy = (numbers) => `transform:translateY(${Number((-numbers * NEXT).toFixed(1))}px)`;
const numeral = (count, place) => Math.floor(Math.max(0, count) / 10 ** place) % 10;

/** How far one wheel has turned after each click. Wheels only turn forward, so from 8 to 6 is nearly all the way round. place: 0 is the last wheel, 1 the tens and so on */
export function stops(n, place) {
  const start = numeral(n, place);
  let now = 0;
  return [n - 2, n - 1, n].map((count) => (now += (numeral(count, place) - start - now + 20) % 10));
}

function wheel(n, place) {
  const after = stops(n, place);
  const end = after.at(-1);
  const numbers = Array.from({ length: end + 1 }, (_, i) => `<use href="#d${(numeral(n, place) + i) % 10}" y="${i * NEXT}"/>`).join('');
  const moves = [];
  let now = 0;
  after.forEach((turn, i) => {
    const there = CLICKS[i] + (turn - now > 1 ? 0.45 : 0.12);
    if (turn !== now) moves.push([percent(CLICKS[i]), turnBy(now)], [percent(there), turnBy(turn + 0.08)], [percent(there + 0.08), turnBy(turn)]);
    now = turn;
  });
  return {
    css: end ? `#n${place}{animation:n${place} ${ROUND}s linear infinite}${keyframes(`n${place}`, [['0%', 'transform:none'], ...moves, ['to', turnBy(end)]])}` : '',
    svg: `<g transform="translate(${(-place * 23.55).toFixed(2)} 0)" clip-path="url(#window)"><g id="n${place}">${numbers}</g></g>`,
  };
}

// The same for every number: the button goes down, pen marks jump away from it, the counter gets pushed and swings out, and light runs over the metal
const press = CLICKS.flatMap((t) => [[percent(t - 0.06), 'transform:none'], [`${percent(t)},${percent(t + 0.1)}`, 'transform:translate(-4px,4.45px)'], [percent(t + 0.22), 'transform:none']]);
const marks = CLICKS.flatMap((t) => [[percent(t - 0.02), 'transform:translate(-3px,3.3px);opacity:0'], [percent(t), 'transform:translate(-3px,3.3px);opacity:1'], [percent(t + 0.2), 'transform:none;opacity:1'], [percent(t + 0.34), 'transform:translate(1px,-1.1px);opacity:0']]);
const SWING = [[0.62, 1.2], [1.1, 0], [1.37, 1.2], [1.75, 0.1], [2.05, 1.9], [2.85, -1.4], [3.65, 0.9], [4.4, -0.5], [5.1, 0.2], [5.7, 0]];
const swing = [[`0%,${percent(CLICKS[0])}`, 'transform:none'], ...SWING.map(([t, a]) => [percent(t), `transform:rotate(${a}deg)`]), ['to', 'transform:none']];
const shine = (side) => [[`0%,${percent(CLICKS[0])}`, 'opacity:0'], ...SWING.map(([t, a]) => [percent(t), `opacity:${Math.max(0, Math.min(1, a * side))}`]), ['to', 'opacity:0']];
const SAME = `#press{animation:press ${ROUND}s linear infinite}#marks{opacity:0;animation:marks ${ROUND}s linear infinite}#hang{transform-origin:97px 25px;animation:hang ${ROUND}s ease-in-out infinite}.b,.c{opacity:0;animation:b ${ROUND}s ease-in-out infinite}.c{animation-name:c}`
  + [['press', press], ['marks', marks], ['hang', swing], ['b', shine(1)], ['c', shine(-1)]].map(([name, list]) => keyframes(name, list)).join('');

/** svg: counter-dark.svg, counter-light.svg or counter-small.svg. n: how many pull requests */
export function counter(svg, n) {
  const wheels = [3, 2, 1, 0].map((place) => wheel(Math.min(n, 9999), place));
  return svg
    .replace('<style></style>', () => `<style>${SAME}${wheels.map((w) => w.css).join('')}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`)
    .replace('<g id="wheels"></g>', () => `<g transform="translate(132.33 178)" fill="#17181c">${wheels.map((w) => w.svg).join('')}</g>`);
}
