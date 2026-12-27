# Know whether a project has tasks before you click

This is an unofficial concept for the Projects page on Handshake AI. Each project card says whether there's a task you can claim, an empty project explains why it's empty, and you can ask to be notified when tasks open.

[Open the live prototype](https://manav-task-availability.netlify.app)

It isn't affiliated with Handshake. Every project, task, number and person in it is made up. No email, text or push message is sent: notifications are simulated on the page.

![Four project cards: one with tasks open, one with none, one at its weekly limit and one paused](docs/cover.png)

## The problem

On 27 December 2026, a project card showed an active **Start task** button while the project's list of available tasks was empty. The list gave no reason and no way to hear when tasks arrive. All you can do is come back and check again.

## What it does

The bar at the top switches between states:

| State | What you see |
|---|---|
| Before | The problem, recreated: every card offers **Start task**, and an empty project shows a blank list |
| One of each | Four cards, one in each state |
| Tasks open | How many tasks are open and how many you can still claim this week |
| None right now | When the last batch came, and that there's no date for the next one |
| Paused | The reason, and the expected return date if there is one |
| Limit reached | Your usage, and when the limit resets in your time zone |
| Loading, Error | Placeholders, and a failure message that never looks like an empty list |

To see the whole flow:

1. Open **Project Juniper** and read why its list is empty.
2. Turn on **Notify me when tasks open**.
3. Choose **Tasks open** in the top bar. A simulated notification appears.

## Run it

You need Node.js 22 or later. No account or key is needed.

```bash
npm install
npm run dev        # app, API and a local alert store
npm test           # unit tests
npm run test:e2e   # browser tests against the local app
```

If Playwright has no browser yet, run `npx playwright install chromium`. To test the live site, set `BASE_URL`:

```bash
BASE_URL=https://manav-task-availability.netlify.app npm run test:e2e
```

## Architecture

```text
shared/availability.ts   the rules: facts and a time in, one state out
server/                  made-up catalogue, validation, alert storage
netlify/functions/       two thin handlers: projects and alerts
src/state/               one provider for the URL, API data and alerts
src/lib/copy.ts          the words for each state, used by card and page
src/components/          the interface
```

The main choices:

- **The server decides the state.** Every client gets the same answer, and the browser only draws it.
- **Alerts have one key per visitor and project.** Two fast toggles can't overwrite each other, as they could in a shared list.
- **A random cookie stands in for an account.** There's no login. Netlify Blobs stores the random ID, the project ID and the time you turned the alert on. Turning it off deletes the entry.
- **The URL holds the preview state.** You can link to any screen, such as `/projects/tidepool?state=limit`.

The API rejects unknown projects, wrong types and bodies over 256 bytes, uses one JSON error shape, and limits requests per IP address.

## One choice in my code

The order of the checks in `getAvailability` is the design decision. A project can be paused, at your limit and empty at once, but a card has room for one reason. The rules pick the blocker that lasts longest: paused, then limit reached, then empty. "Your limit resets Monday" would be true but useless on a paused project.

If the task count is missing, the state is "Can't check tasks". It never falls back to open, because a wrong "open" is the problem this prototype is about.

## How AI was used

Claude Code (Anthropic) wrote the code, interface text, tests and documentation from a written brief, and ran the tests and the deploy. It followed Vercel's published React, composition, interface and writing guidelines. The problem is one Manavpreet ran into while using Handshake AI.

## Assumptions

- Handshake's systems know the open task count, pauses and each person's limit. This prototype fakes all three.
- Limits are weekly and reset on Monday at 00:00 UTC. The real rules may differ.
- **Before** is a simplified recreation, not a copy of the real page.
- The typeface is Schibsted Grotesk, an open font chosen because it looks similar.
- Claiming a task is outside the prototype.

## How to tell if it works better

Compare these for people who see the new cards and people who don't:

- **Dead-end starts**: the share of **Start task** clicks that lead to no claimable task. This should fall to near zero, apart from tasks claimed in the seconds between.
- **Repeat checks**: visits per person to a project while it has no tasks. This should fall.
- **Time to first claim**: how long after a batch opens people with alerts claim a task, compared with people without.

Watch for one side effect: alerts could send everyone to a small batch at once. If many alerted people arrive to find nothing left, send alerts in groups.
