# The live panel

The steel panel on my profile is a picture that gets made new for every visit. It's a small Cloudflare Worker.

- `worker.js` counts the visits and checks the other numbers again every hour
- `github.js` reads what GitHub and npm show to everybody, so it needs no key
- `draw.js` turns the wheels in `wide.svg` and `phone.svg`

**Profile views.** The counter opens on the last number and rolls on to yours.

**typescript-eslint downloads.** Only versions from 8.72.2 on count, that's the first one with [my fix](https://github.com/typescript-eslint/typescript-eslint/pull/13104). npm tells how many there were in the last seven days but not how many right now, so the wheels add up the year at that speed.

**Since my last commit.** Public pushes come from GitHub's feed. For private repos it only sees that my green square got darker in the last hour. After a hundred hours it says days and hours.

```
npm install
npm test
npm run dev
npm run deploy
```
