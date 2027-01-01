# The live panel

The steel panel on my profile is a picture that gets made new for every visit. It's a small Cloudflare Worker.

- `worker.js` counts the visits and checks everything else again every hour
- `projects.js` opens each of my projects and looks who answers. One lamp for each, and it goes dark when a project is down
- `github.js` reads what GitHub shows about me to everybody, so it needs no key
- `draw.js` turns the wheels and the lamps in `wide.svg` and `phone.svg`

The view counter opens on the last number and rolls on to yours.

The time since my last commit comes from my public pushes. For private repos it only sees that my green square got darker in the last hour. After a hundred hours it says days and hours.

```
npm install
npm test
npm run dev
npm run deploy
```
