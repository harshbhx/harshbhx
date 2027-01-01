# The panel

The steel panel on my profile is drawn again every hour by a small GitHub job, `.github/workflows/panel.yml`. It needs no server.

- `sources.mjs` gets the profile views, the tests, the last pull request somebody merged for me and my last commit
- `projects.mjs` opens each of my projects and looks who answers. One lamp for each, and it goes dark when a project is down
- `draw.mjs` sets the wheels, the lamps, the label and the stamp in `wide.svg` and `phone.svg`
- `update.mjs` runs all of that and remembers the last numbers

The finished pictures go to the `panel` branch, and my README loads them from there.

**Profile views** come from [Komarev's counter](https://github.com/antonkomarev/github-profile-views-counter). An invisible picture at the end of my README does the counting. The first 7,279 are from the counters I used before.

**Tests** are what the READMEs of my projects say, added up. It only counts the six that say a number.

**My last commit** is the newest one in my public repos, on any branch. For private repos the job only sees that my green square got darker since the last check, so it takes the middle.

To try it on your own computer:

```
node --test panel/panel.test.mjs
mkdir out && node panel/update.mjs out
```
