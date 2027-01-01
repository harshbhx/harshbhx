// The live panel on my GitHub profile. GitHub asks for wide.svg (phones: phone.svg) every time somebody opens the page.
import { DurableObject } from 'cloudflare:workers';
import { draw } from './draw.js';
import { lastPush, mergedPulls, squares, sumUp } from './github.js';
import phone from './phone.svg';
import wide from './wide.svg';

const PICTURES = { '/wide.svg': wide, '/phone.svg': phone };
const EVERY = 20 * 60_000; // how often to ask GitHub
const log = (event, data) => console.log(JSON.stringify({ event, ...data }));

export class Panel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS numbers (name TEXT PRIMARY KEY, value INTEGER NOT NULL CHECK (value >= 0))');
  }

  get(name) { return this.ctx.storage.sql.exec('SELECT value FROM numbers WHERE name = ?', name).toArray()[0]?.value; }
  set(name, value) { this.ctx.storage.sql.exec('INSERT INTO numbers (name, value) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET value = ?2', name, value); }
  coded(at) { this.set('last', Math.max(this.get('last') ?? 0, Math.min(at, Date.now()))); }

  async look(visit) {
    const views = (this.get('views') ?? 0) + (visit ? 1 : 0);
    if (visit) this.set('views', views);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now()); // the first look ever starts the clock
    const last = this.get('last');
    return { views, days: this.get('days'), streak: this.get('streak'), merged: this.get('merged'), hours: last && Math.max(0, Math.floor((Date.now() - last) / 3_600_000)) };
  }

  async alarm() {
    await this.ctx.storage.setAlarm(Date.now() + EVERY); // first of all, so a bad answer never stops the clock
    const [green, push, merged] = await Promise.allSettled([squares(), lastPush(), mergedPulls()]);
    if (merged.status === 'fulfilled') this.set('merged', merged.value);
    if (push.status === 'fulfilled') this.coded(push.value);
    if (green.status === 'fulfilled') {
      const { days, streak, latest } = sumUp(green.value);
      const mark = Number(latest.date.replaceAll('-', '')) * 1e5 + latest.count;
      const before = this.get('mark');
      if (before && mark > before) this.coded(Date.now()); // my square got darker since the last check, so I just committed. Works for private repos too
      else if (!this.get('last')) this.coded(Math.min(Date.now(), Date.parse(`${latest.date}T12:00:00Z`)));
      this.set('days', days);
      this.set('streak', streak);
      this.set('mark', mark);
    }
    log('asked_github', { days: this.get('days'), streak: this.get('streak'), merged: this.get('merged'), last: this.get('last'), trouble: [green, push, merged].filter((r) => r.reason).map((r) => String(r.reason)) });
  }
}

export default {
  async fetch(request, env) {
    const picture = PICTURES[new URL(request.url).pathname];
    if (!picture) return Response.redirect('https://github.com/harshbhx', 302);
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });

    // Only pictures that GitHub loads for a visitor count. Opening this address by hand does not.
    const visit = request.method === 'GET' && /^github-camo/i.test(request.headers.get('user-agent') ?? '');
    let svg = picture; // has older numbers in it, still better than a broken picture
    try {
      const now = await env.PANEL.getByName(env.COUNTER, { locationHint: 'enam' }).look(visit);
      now.views += Number(env.START);
      svg = draw(picture, now, visit ? now.views - 1 : now.views);
    } catch (why) { log('no_numbers', { why: String(why) }); }

    return new Response(request.method === 'HEAD' ? null : svg, {
      headers: {
        'content-type': 'image/svg+xml; charset=utf-8',
        'cache-control': 'max-age=0, no-cache, no-store, must-revalidate', // or GitHub keeps one copy and the count stands still
        'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'",
        'x-content-type-options': 'nosniff',
      },
    });
  },
};
