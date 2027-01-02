# What's alive in my README

A README can only show pictures. So everything that's alive in mine is a picture that gets drawn new for every visit, and one Cloudflare Worker draws all of them.

- `worker.js` counts the visits, remembers everything in one Durable Object and hands out the pictures
- `machine.js` drops the balls, turns the number wheels and lights the lamps
- `terminal.js` plays the ball machine in a terminal
- `plate.js` is the plate that somebody can turn
- `bench.js` carves the names into the bench
- `label.js` prints the blue label
- `counter.js` clicks the steel counter next to my medals
- `facts.js` finds out the rest by itself every ten minutes: which projects answer, my green squares, my last merged pull request and how many there are
- `pictures` has all of them without the live parts

**The balls.** Ball number n always falls the same way. So the Worker doesn't remember any balls, only how many there were. After 180 the boxes get emptied.

**The count.** Every picture that GitHub loads for somebody counts, also when it's the same person again. Everybody who types `curl harshbhx.cv` counts too. Opening the picture by hand doesn't. The first 7,300 are from the counters I used before.

**My last commit.** When my green square gets darker between two looks, I did commit somewhere in between. Then it takes the middle, so it can be five minutes off.

**The terminal.** `curl harshbhx.cv` gets the same machine as text, piece by piece, as fast as the ball falls. After the first picture only the letters that change get sent, so all of it is about 22 KB. A browser that opens the same address gets my profile.

**The counter.** It asks GitHub how many of my pull requests got merged into other people's projects. When one more gets merged, the counter knows it at most ten minutes later. Every six seconds somebody clicks the button three times, and it counts the last ones again.

**The plate.** It's a link to the Worker. The Worker writes down the time and sends you right back, and for 20 seconds everybody sees the plate turn.

**The names.** They come from GitHub, so everybody can only carve their own. Somebody sends an issue called "Carve my name", and the small job in `guestbook` writes the name down, tells the Worker and answers. There is room for 25. Then a new name goes over the oldest one. To take a name off, delete its issue.

The wood is [Coated Pine](https://polyhaven.com/a/coated_pine) from Poly Haven.

```
npm install
npm test
npm run dev
npm run deploy
```
