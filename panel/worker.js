// The live panel on my GitHub profile. GitHub asks for wide.svg (phones: phone.svg) every time somebody opens the page.
import { DurableObject } from 'cloudflare:workers';
import { draw } from './draw.js';
import { lastPush, mergedPulls, newestSquare, weekOfDownloads } from './github.js';
import phone from './phone.svg';
import wide from './wide.svg';

const PICTURES = { '/wide.svg': wide, '/phone.svg': phone };
const HOUR = 3_600_000;
const WEEK = 7 * 24 * HOUR;
const log = (event, data) => console.log(JSON.stringify({ event, ...data }));

export class Panel extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS numbers (name TEXT PRIMARY KEY, value INTEGER NOT NULL CHECK (value >= 0))');
  }

  get(name) { return this.ctx.storage.sql.exec('SELECT value FROM numbers WHERE name = ?', name).toArray()[0]?.value; }
  set(name, value) { this.ctx.storage.sql.exec('INSERT INTO numbers (name, value) VALUES (?1, ?2) ON CONFLICT (name) DO UPDATE SET value = ?2', name, Math.round(value)); }
  coded(at) { this.set('last', Math.max(this.get('last') ?? 0, Math.min(at, Date.now()))); }

  /** npm only tells the last seven days. So this adds up the year at that speed, and every hour it checks the speed again. */
  downloads(now) {
    const week = this.get('week');
    if (!week) return {};
    const newYear = Date.UTC(new Date(now).getUTCFullYear(), 0);
    const old = (this.get('npm_at') ?? 0) < newYear; // nothing counted yet this year
    const since = old ? newYear : this.get('npm_at');
    return { npm: (old ? 0 : this.get('npm')) + ((now - since) / WEEK) * week, speed: (week / WEEK) * 1000 };
  }

  async look(visit) {
    const now = Date.now();
    const views = (this.get('views') ?? 0) + (visit ? 1 : 0);
    if (visit) this.set('views', views);
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(now); // the first look ever starts the clock
    const last = this.get('last');
    return { views, merged: this.get('merged'), last: last && Math.max(0, now - last) / 1000, ...this.downloads(now) };
  }

  async alarm() {
    await this.ctx.storage.setAlarm(Date.now() + HOUR); // first of all, so a bad answer never stops the clock
    const [week, merged, push, square] = await Promise.allSettled([weekOfDownloads(), mergedPulls(), lastPush(), newestSquare()]);
    const now = Date.now();
    if (week.value) {
      const { npm } = this.downloads(now);
      if (npm) { this.set('npm', npm); this.set('npm_at', now); }
      this.set('week', week.value);
    }
    if (merged.value) this.set('merged', merged.value);
    if (push.value) this.coded(push.value);
    if (square.value) {
      const mark = Number(square.value.date.replaceAll('-', '')) * 1e5 + square.value.count;
      const before = this.get('mark');
      if (before && mark > before) this.coded(now - HOUR / 2); // my square got darker in the last hour, so I did commit. Works for private repos too
      else if (!this.get('last')) this.coded(Date.parse(`${square.value.date}T12:00:00Z`));
      this.set('mark', mark);
    }
    log('asked', { week: this.get('week'), merged: this.get('merged'), last: this.get('last'), trouble: [week, merged, push, square].filter((r) => r.reason).map((r) => String(r.reason)) });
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
