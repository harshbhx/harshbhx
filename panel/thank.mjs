// Runs when the new bench is online. Answers everybody who carved their name and closes their issue.
// node panel/thank.mjs <thanks.json>
import { readFile } from 'node:fs/promises';
import { github } from './sources.mjs';

const issues = `repos/${process.env.GITHUB_REPOSITORY}/issues`;
const see = 'https://github.com/harshbhx';

for (const { number, already } of JSON.parse(await readFile(process.argv[2], 'utf8'))) {
  const body = already
    ? `You're already on my bench. Scroll to the end of ${see} and look for your name.`
    : `Done, your name is on my bench. Scroll to the end of ${see} to see it. It can take five minutes until it shows up. Thanks for coming by!`;
  try {
    await github(`${issues}/${number}/comments`, { method: 'POST', body: { body } });
    await github(`${issues}/${number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
    console.log(`#${number} ${already ? 'was already on the bench' : 'is on the bench now'}`);
  } catch (why) {
    console.log(`::warning::#${number}: ${why.message}`); // it stays open, so the next check tries again
  }
}
