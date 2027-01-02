// Everything that is alive in my profile README, and the same for your terminal. One Worker draws all of it, new for every visit.
import { DurableObject } from 'cloudflare:workers';
import { bench } from './bench.js';
import { counter } from './counter.js';
import * as facts from './facts.js';
import { label } from './label.js';
import { machine } from './machine.js';
import { plate } from './plate.js';
import { show } from './terminal.js';

const TURNED = 20_000; // the plate stays turned this long, so the person who pressed it can see it
const log = (event, data) => console.log(JSON.stringify({ event, ...data }));

/** Remembers the count and everything else. There is only one. */
export class Readme extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS notes (name TEXT PRIMARY KEY, value TEXT NOT NULL)');
  }

  get(name) { const row = this.ctx.storage.sql.exec('SELECT value FROM notes WHERE name = ?', name).toArray()[0]; return row && JSON.parse(row.value); }
  set(name, value) { this.ctx.storage.sql.exec('INSERT INTO notes (name, value) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET value = ?2', name, JSON.stringify(value)); }

  /** counter: whose visit to count. visit: false for everybody who only looks at the picture itself */
  look(counter, visit) {
    const views = (this.get(counter) ?? Number(this.env.START)) + (visit ? 1 : 0);
    if (visit) this.set(counter, views);
    return { views, turned: this.get('turned') ?? 0, ...this.get('facts') };
  }

  turn() { this.set('turned', Date.now()); }

  async refresh(only) {
    const old = this.get('facts') ?? {};
    const wanted = only ? [only] : ['online', 'square', 'merge', 'notes'];
    const found = {};
    const trouble = [];
    await Promise.all(wanted.map(async (name) => {
      try { found[name] = await facts[name](); } catch (why) { trouble.push(`${name}: ${why.message}`); }
    }));
    const now = facts.sumUp(old, found, Date.now());
    if (only) now.asked = old.asked; // only a full look counts as a look
    this.set('facts', now);
    log('looked', { wanted, trouble, dark: facts.PROJECTS.filter((_, i) => now.up && !now.up[i]), last: now.last, merge: now.merge, merged: now.merged, names: now.names?.length });
    return now;
  }

  /** Somebody carved their name. At most one look every ten seconds, however often this gets called. */
  async carved() {
    if (Date.now() - (this.get('carved') ?? 0) < 10_000) return;
    this.set('carved', Date.now());
    await this.refresh('notes');
  }
}

const picture = async (env, name) => (await env.PICTURES.fetch(`https://pictures/${name}`)).text();

/** Sends the terminal version piece by piece, as fast as the ball falls */
function film(now) {
  const pieces = show({ views: now.views, ...known(now) });
  const bytes = new TextEncoder();
  return new ReadableStream({
    async pull(stream) {
      const { done, value } = pieces.next();
      if (done) return stream.close();
      const [wait, text] = value;
      if (wait) await scheduler.wait(wait);
      stream.enqueue(bytes.encode(text));
    },
  });
}

/** What the machine shows next to the count. Right after the first start nothing is known yet */
const known = (now) => ({ up: now.up ?? facts.PROJECTS.map(() => true), ago: Math.max(0, Date.now() - (now.last ?? Date.now())) });

const PICTURES = { machine: ['wide', 'phone'], bench: ['wide', 'phone'], plate: ['dark', 'light', 'small'], counter: ['dark', 'light', 'small'], label: [undefined] };
const DRAW = {
  machine: async (env, size, now) => machine(await picture(env, `machine-${size}.svg`), size, { views: now.views, ...known(now) }),
  bench: async (env, size, now) => bench(await picture(env, `bench-${size}.svg`), size, now.names ?? [], JSON.parse(await picture(env, 'letters.json'))),
  plate: async (env, theme, now) => plate(await picture(env, Date.now() - now.turned < TURNED ? 'plate-turned.svg' : 'plate.svg'), theme),
  counter: async (env, theme, now) => counter(await picture(env, `counter-${theme}.svg`), now.merged ?? 68),
  label: async (env, _, now) => label(await picture(env, 'label.svg'), now.merge ?? { repo: 'valkey-glide-ruby', at: Date.parse('2026-12-30T20:38:37Z') }),
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const demo = url.searchParams.has('demo'); // the README on my demo branch has its own counter
    const profile = demo ? 'https://github.com/harshbhx/harshbhx/tree/demo' : 'https://github.com/harshbhx';
    const back = (place = '') => new Response(null, { status: 302, headers: { location: profile + place, 'cache-control': 'no-store' } });
    const readme = env.README.getByName('readme', { locationHint: 'enam' }); // GitHub loads the pictures from there

    if (url.hostname === 'harshbhx.cv') { // curl gets the terminal version, a browser gets my profile
      if (url.pathname !== '/' || !/^(curl|wget)\//i.test(request.headers.get('user-agent') ?? '')) return back();
      const head = { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store, no-transform' };
      return request.method === 'GET' ? new Response(film(await readme.look('views', true)), { headers: head }) : new Response(null, { headers: head });
    }

    if (url.pathname === '/carved' && request.method === 'POST') { await readme.carved(); return new Response(null, { status: 204 }); }
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
    if (url.pathname === '/turn') { await readme.turn(); return back('#plate'); }

    const [, what, how] = url.pathname.match(/^\/(\w+?)(?:-(\w+))?\.svg$/) ?? [];
    if (!PICTURES[what]?.includes(how)) return back();

    // Only pictures that GitHub loads for a visitor count. Opening this address by hand doesn't
    const visit = what === 'machine' && request.method === 'GET' && /^github-camo/i.test(request.headers.get('user-agent') ?? '');
    const svg = await DRAW[what](env, how, await readme.look(demo ? 'demo' : 'views', visit));
    return new Response(request.method === 'HEAD' ? null : svg, {
      headers: {
        'content-type': 'image/svg+xml; charset=utf-8',
        'cache-control': 'max-age=0, no-cache, no-store, must-revalidate', // or GitHub keeps one copy and the count stands still
        'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'",
        'x-content-type-options': 'nosniff',
      },
    });
  },

  async scheduled(_, env) { await env.README.getByName('readme', { locationHint: 'enam' }).refresh(); },
};
