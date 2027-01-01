// Runs when the name is on the bench. Answers everybody who carved their name and closes their issue.
// node guestbook/thank.mjs <thanks.json>
import { readFile } from 'node:fs/promises';
import { github } from './github.mjs';

const issues = `repos/${process.env.GITHUB_REPOSITORY}/issues`;
const see = 'https://github.com/harshbhx';

for (const { number, already } of JSON.parse(await readFile(process.argv[2], 'utf8'))) {
  const body = already
    ? `You're already on my bench. Scroll to the end of ${see} and look for your name.`
    : `Done, your name is on my bench. Open ${see} and scroll to the end to see it. Thanks for coming by!`;
  try {
    await github(`${issues}/${number}/comments`, { method: 'POST', body: { body } });
    await github(`${issues}/${number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
    console.log(`#${number} ${already ? 'was already on the bench' : 'is on the bench now'}`);
  } catch (why) {
    console.log(`::warning::#${number}: ${why.message}`); // it stays open, so the next run tries again
  }
}
