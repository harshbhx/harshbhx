# The panel and the bench

The steel panel and the school bench on my profile are drawn again every hour by a small GitHub job, `.github/workflows/panel.yml`. It needs no server.

- `sources.mjs` gets the profile views, the tests, the last pull request somebody merged for me, my last commit and everybody who carved their name
- `projects.mjs` opens each of my projects and looks who answers. One lamp for each, and it goes dark when a project is down
- `draw.mjs` sets the wheels, the lamps, the label and the stamp in `wide.svg` and `phone.svg`
- `bench.mjs` carves the names into `bench-wide.svg` and `bench-phone.svg`, with the letters in `letters.json`
- `update.mjs` runs all of that and remembers the last numbers
- `thank.mjs` answers everybody who carved their name

The finished pictures go to the `panel` branch, and my README loads them from there.

**Profile views** come from [Komarev's counter](https://github.com/antonkomarev/github-profile-views-counter). An invisible picture at the end of my README does the counting. The first 7,279 are from the counters I used before.

**Tests** are what the READMEs of my projects say, added up. It only counts the six that say a number.

**My last commit** is the newest one in my public repos, on any branch. For private repos the job only sees that my green square got darker since the last check, so it takes the middle.

**Names** come from the issues called "Carve my name". Such an issue starts the job right away, and a few minutes later the name is on the bench and the issue is closed. There is room for 25. When the bench is full, a new name goes over the oldest one. To take a name off, delete its issue.

The wood is [Coated Pine](https://polyhaven.com/a/coated_pine) from Poly Haven.

To try it on your own computer:

```
node --test panel/panel.test.mjs
mkdir out && node panel/update.mjs out
```
