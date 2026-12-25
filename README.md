# No Hard Feelings

A game for 2 to 24 people who think they know each other.

Three names come out of the trash. Everybody secretly saves one of them, and tells them all “I got you.” Whoever gets the most saves gets the Knife, and has to cut one of the other two. When there are two left, everybody who got cut picks who wins. So it’s smart to say “No hard feelings.”

Everybody’s got one favor to do, and you can’t do yourself a favor. So whatever you need, you’re going to have to get it out of somebody else.

Nine or more of you, and the raccoon picks sides. Then it’s the same thing one size up: three sides are up, you save one that isn’t yours, and the side that gets cut has to cut one of its own.

You play it in one room. Your phones keep the secrets and the time, and the rest is you talking. Or play it with pen and paper, and a spoon.

- **[The rules](RULEBOOK.md).** Eight lines to tell everybody, nine if there are sides, and then everything else.
- **[The games it came from](playthroughs/README.md).** Written out like stories, with who was playing, and where every rule, word and screen came from. They’re all made-up people. Nobody real has played it yet.
- **[What I got wrong](playthroughs/what-i-got-wrong.md).** I took the favors out, and I had the phones doing people’s talking. They’re back, and they’ve stopped.
- **[The first goal](playthroughs/the-first-goal.md).** The same game at every size. What I’d built was one big lot of people that got slower as it grew, and this is how sides fixed that.

## Running it

```
npm install
npm run dev
```

Then open the address it gives you. A private window counts as somebody else’s phone.

`npm run build:practice` makes a copy that doesn’t need a server. It’s you and up to twenty-three pretend people, and it goes in `dist/`.

`npm test` plays a few hundred games and checks that nobody’s phone ever got told something it shouldn’t have.

## What’s where

| | |
| --- | --- |
| `game/` | The rules, the clocks, and every word. No screens in here. |
| `server/` | Looks after the games, and only sends each phone what that phone’s allowed to know. |
| `app/` | What’s on your phone. |
| `tests/` | The checks, and a few ways to look at every screen without finding seven friends. |
| `playthroughs/` | How it got this way. |
| `raw-material/` | The old game. This one replaced it. |

## Putting it online

It goes to [nohardfeelings.ampactor.dev](https://nohardfeelings.ampactor.dev) by itself, every time something’s pushed here and the tests pass. It needs one thing first: a Cloudflare key, saved in this repo’s settings under **Secrets and variables → Actions** with the name `CLOUDFLARE_API_TOKEN`. Until that’s there, it runs the tests and stops.
