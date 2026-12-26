# No Hard Feelings

A party game for 2 to 24 people. You can play it at [nohardfeelings.ampactor.dev](https://nohardfeelings.ampactor.dev).

Everyone’s name is in the trash, and each round a raccoon pulls out three. Everyone secretly saves one of those three and tells people “I got you,” which might not be true. Whoever gets the most saves gets the Knife and has to cut one of the other two. When there are two people left, everyone who got cut votes for who wins, so it helps to be nice when you cut someone. That’s where the name comes from.

Everyone also gets one favor for the whole game, like an oven mitt or a roll of duct tape, and you can only use it on someone else.

With nine or more people you start out on three sides. It works the same way, except you save a side that isn’t yours, and the side that gets cut has to cut one of its own people.

It’s made for people who are in the same room. The phones keep track of the secrets and the time, and you do the talking. You can also play it with pen and paper and a spoon.

- **[The rules](RULEBOOK.md).** The short version takes about a minute to read out loud, and you can look up the rest when you need it.
- **[The practice games](playthroughs/README.md).** These are written out like stories, and they show where the rules, the words and the screens came from. The people in them are made up. Nobody real has played it yet.
- **[What I got wrong](playthroughs/what-i-got-wrong.md).** For a while I’d taken the favors out and had the phones doing people’s talking for them. This is how that got fixed.
- **[The first goal](playthroughs/the-first-goal.md).** The game was supposed to work the same way at any size, and for a while it didn’t. This is how the sides fixed it.

## Running it

```
npm install
npm run dev
```

Then open the address it gives you. If you need a second phone, open a private window. If you’d rather have some company, start a game and tap “Practice with pretend people.”

`npm test` plays a few hundred games and checks that nobody’s phone was ever sent something it shouldn’t have been.

## What’s where

| | |
| --- | --- |
| `game/` | The rules, the clocks and nearly all the words. There aren’t any screens in here. |
| `server/` | Runs the games, and only sends each phone what that phone is allowed to know. |
| `app/` | Everything you see on your phone. |
| `tests/` | The checks, and some tools for looking at every screen without needing seven friends. |
| `playthroughs/` | How the game got to where it is now. |
| `old-address/` | A page that sends you to the real game, for anyone who still has the old address. |
| `raw-material/` | The old game that this one replaced. |

## Putting it online

It’s live at [nohardfeelings.ampactor.dev](https://nohardfeelings.ampactor.dev), and everything’s on `main`. When something that’s part of the game changes there, the tests run and then the new version goes up by itself. After that, two made-up people play a short game on the real site, and a third one practices with pretend people, to make sure it all works. The Cloudflare key it uses is saved in this repo’s settings under **Secrets and variables → Actions**, with the name `CLOUDFLARE_API_TOKEN`. If that key is missing, it runs the tests and stops.
