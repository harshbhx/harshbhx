# The live panel

The steel panel on my profile is a picture that gets made new for every visit. It's a small Cloudflare Worker.

- `worker.js` counts the visits and keeps the other numbers fresh, every 20 minutes
- `github.js` reads what my GitHub page shows to everybody, so it needs no key
- `draw.js` turns the wheels in `wide.svg` and `phone.svg`. The counter opens on the last number and rolls on to yours

If I don't commit for four days, the last window shows my longest streak instead.

```
npm install
npm test
npm run dev
npm run deploy
```
