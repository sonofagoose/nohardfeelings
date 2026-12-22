# Hand-off: No Hard Feelings

You're taking over the design and the build of a party game called No Hard Feelings. You have no history with it, and that's useful. Everything you need is in this repo.

Read this whole file before you touch anything. It has two jobs. It tells you the few things the designer has decided, and it tells you how to work, because how you work is the reason the game is being handed to you.

## 1. The instruction that matters most

**Consider the entire game as one thing before you decide any part of it. Then play it through, in full, as real people. Let what happens in those games decide the rules, the length, the words and the screens together.**

The designer found the earlier work lacking exactly here. The sessions before you read the rules closely, ran scripts with pretend players who had no lives and no feelings, and then recommended changes one at a time. The numbers were tidy. The advice was wrong for the people who would play, and the designer threw most of it out. Don't repeat that.

So before you propose a rule, draw a screen or write a line of game code, do this.

### Step 1: Take it all in and decide nothing

Read section 2 (what's decided), then the rulebook, then the raw material. Write yourself one page on what this game is when it's going well: who is in the room, what they're feeling, and what they'll be telling somebody about it the next day. Change nothing yet.

### Step 2: Cast real people

Write at least twenty people who are clearly different from each other. They know each other already, so give them history: a couple, two best friends, somebody's little brother, coworkers, an ex, one person nobody else knows well. For each one, write down:

- how they talk, with a few lines in their own voice;
- what they want out of tonight, which is often not winning;
- how they behave when they lie, when they're caught, when they're left out and when they're winning;
- how much attention they really have, and what else is pulling at it;
- what their days look like: early shifts, night shifts, kids, no signal at work, asleep by nine;
- their phone: old, cracked, at 8 percent, notifications off, storage full.

Include the people who make games hard. Somebody who won't read anything. Somebody who hates confrontation. Somebody who takes betrayal personally. A rules lawyer. Somebody three drinks in. Somebody who only came because their partner did. Somebody very funny who'd rather be funny than win. Somebody who goes quiet and never says why. Somebody who joins late, and somebody who has to leave.

The people this is for are friends who like Town of Salem, Exploding Kittens, SpongeBob, Rick and Morty and absurd humor. They aren't hardcore gamers. The designer has also pictured a family in a living room and friends in a van on a road trip, so cast those too.

### Step 3: Play whole games as those people

Play from the moment somebody says "want to play something?" to what they say on the way out. Cover several head counts across the full range of 2 to 20, including both ends, a small group, a middling group and a crowd. Play at least one full game in a single sitting, and at least one with a big group that lasts many days, with work, sleep and weekends in it.

Go round by round. For every round, write down for each person:

- what is on their phone, word for word;
- what they feel;
- what they say out loud, and what they send in private;
- what they hide;
- what they forget, misread or get wrong;
- when they get bored, and what they do instead.

In a game that lasts for days, also write the hours when nothing happens. What does somebody do at 2 PM on a Wednesday at work? What makes them open it again on day six? What is it like to be the first one out with most of the game still to go? What happens when somebody just stops answering?

Keep the run-throughs honest:

- **Nobody knows more than they would.** Keep each person's private knowledge separate from everybody else's. If you can run separate agents, give each one a single person and only what that person can see. One mind playing every seat leaks secrets and makes everybody too clever.
- **Don't steer toward the good story.** If a scene is flat, write that it was flat. If somebody would quit, let them quit.
- **People are lazy, kind, petty and distracted.** They forget rules a minute after hearing them. They protect their friends when it's a bad move. They hold grudges from before the game started.
- **Leave real chance to dice,** not to what you'd like to happen.

### Step 4: Check it against how people really behave

Look up what real people do in games like this, and use it to argue with your own run-throughs. Good places to look: long games of Diplomacy by mail or online, Mafia and Werewolf on forums, fan-run versions of Big Brother and Survivor, Town of Salem, Jackbox nights, group chats that stay alive and ones that die. Look for what people do, not what designers say they do: when they drop out, what they remember, what they fight about, what they laugh at. Say where you found it.

### Step 5: Change everything together, then play it again

After each game, write down what it showed. Then change the rules, the length, the words and the screens as one set, because each one leans on the others. A rule that needs an explanation is also a screen problem and a words problem.

Then play the changed version again: first with the same people, then with a fresh cast who have never seen it. Keep going until a new game with new people turns up nothing important.

### Step 6: Show the games

Put the run-throughs in the repo, in a folder called `playthroughs/`, with the cast. Someone should be able to open one, read it like a story, and believe the people in it. For every change you make to the game, point to the moment in a run-through that caused it.

A summary that says you played it doesn't count. If it isn't written down, it didn't happen.

Be straight about what this is. Pretend people, however well written, are not real people. No version of this game has ever been played by anybody. Say so wherever it matters.

## 2. What's decided

These come from the designer. They're fixed. Work inside them.

1. **The name is No Hard Feelings.**
2. **The aim.** The ultimate political game of strategy, social deduction and deception. The designer calls it fractal. It works with 2 to 20 players. It doesn't get structurally complicated. It strikes the right balance for playability, and it creates the conditions for the juiciest drama.
3. **Length grows with the number of people.** Twenty people should take at least a whole day, and up to two weeks, like a mini Big Brother. Fewer people take less time, all the way down.
4. **One rulebook.** The game is played on phones, or by the same rules with pen and paper for anybody who can't afford the game. There is no second set of rules.
5. **Everybody joins on their own phone with a room code,** the way Jackbox works. It isn't a game where one phone gets passed around.
6. **It's an installable web app on the designer's own website, ampactor.dev.** It isn't in an app store. There are no accounts. What a phone needs to remember, it keeps in the browser's own storage.
7. **One set of words.** It has to be awesome, hilarious and relevant to what's happening in the game. There are no alternative word sets.
8. **The screens are super intuitive and fun,** and they change to match the look of the game, the rules and the situation each player is in.

If your run-throughs make one of these hard, solve it inside the decision. If you truly can't, say so plainly, with the moment that showed it.

## 3. What isn't decided

**Everything else.** The current rulebook, the audit, the mock-up, the code, the names of things, the seven special powers, how games of different sizes are built, and how long a round takes all came from earlier sessions. None of it is approved. Keep it, change it or throw it out, whichever your run-throughs support. Don't treat a thing as settled because it's written down neatly.

| What | Where | What you should know about it |
| --- | --- | --- |
| The rulebook, version 1.1 | `RULEBOOK.md` | Complete, and written for a table with cards and paper. Never played by people. Its own time estimates don't grow steadily with head count: they drop at five players and again at eleven. It has a one-round-a-day way to play, which gives twenty people thirteen rounds and a finish on day fourteen. |
| Five small changes to that rulebook | Not in the file | Approved for a playtest of the old rules. |
| An audit with a phones-only design | `raw-material/audit.md` | The designer rejected much of it. The whole design half is unapproved, including its two added rules, one about claiming who you voted for and one about secretly backing a winner. |
| A mock-up of phone screens | `raw-material/phone-screens.html` | Open it in a browser and tap through. It's a sketch of that unapproved design, and it includes things that are now ruled out. |
| Scripts that simulate games | `raw-material/simulations/` | Pretend players who act on dice and simple grudges. They can show that a rule gets stuck. They can't show that it's fun. |
| Notes for building the phone app | `raw-material/build-notes.md` | Written for an older plan that used one phone, with paper and props on the table. |
| A host's guide and a scorecard | `raw-material/playtests/2026-12-19/` | Written for a first game that hasn't happened. The scorecard is blank. |
| The app | `src/`, `tests/`, `scripts/` | It runs. It covers 5 to 10 players, in one sitting, next to a table with props. Section 5 has more. |

When you're finished there should be one rulebook in this repo, and it should match the game exactly.

## 4. Facts about phones and hosting

These are facts, not advice. What to do about them is yours to work out, together with the rest of the game. They were checked on December 21 and 22, 2026. Check anything you're going to rely on again.

**Where the site lives**

- The repo publishes to GitHub Pages, which only serves files. Nothing of yours runs there between visits. ([GitHub's limits page](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))
- GitHub says Pages isn't meant for running a commercial site or handling payments. (Same page.)
- When an account's main Pages site has a custom domain, the account's other project sites show up under that domain at `/repository-name`. A single repo can also have a custom domain of its own. An earlier note says ampactor.dev is served from a different account than this repo's, so this one wouldn't show up there by itself. Check that first. ([GitHub on custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages))

**When a phone sleeps**

- When a phone locks or the page goes into the background, the browser can freeze the page and drop its live connection. The page has to reconnect when it comes back. ([One project's fix for this](https://github.com/MongooseMoo/react-client/pull/159))
- So a web page can't count on doing anything at a set time while it's closed. A game that runs for days has moments when every phone is asleep.
- A page can keep the screen awake while it's open, on Android and on iPhones from iOS 16.4. ([Can I Use](https://caniuse.com/wake-lock))

**Notifications**

- On iPhones, a web app can only send notifications after it's been added to the Home Screen and the person has tapped to allow them. ([A 2026 write-up](https://webscraft.org/en/blog/pwa-pushspovischennya-na-ios-u-2026-scho-realno-pratsyuye))
- The same write-up reports that delivery on iPhones is less reliable than on Android, and that some sign-ups stop working after a week or two.
- From iOS 18.4 there's a simpler kind of web notification that doesn't need background code on the phone. ([WebKit](https://webkit.org/?p=16535))
- A notification has to be sent from somewhere that's running when it's due.

**What the browser remembers**

- Safari deletes what a site has stored after 7 days in which the person didn't use that site. Web apps on the Home Screen are exempt. ([WebKit](https://webkit.org/tracking-prevention/))
- On iPhones, a Home Screen app and Safari don't share storage. Somebody who joins in Safari and then adds the app to their Home Screen starts with nothing remembered. ([WebKit bug 181849](https://bugs.webkit.org/show_bug.cgi?id=181849))
- Chrome can clear a site's storage when the phone is low on space, unless it has granted that site protected storage. People can always clear it by hand. ([web.dev](https://web.dev/articles/storage-for-the-web))
- With no accounts, a phone that has lost its storage has also lost its proof of who the player is.

**Sound and buzzing**

- iPhones don't let a web page buzz. ([A bug report on it](https://github.com/flarum/framework/issues/4694)) Android does.
- Both only allow sound after the person has tapped something. On iPhones a page can ask to play even when the silent switch is on. ([Huddee](https://huddee.com/blog/apple-quietly-fixed-web-audio-bug))

**Servers**

- Today's app sends its messages through free public servers, encrypted. The people who run two servers of that kind say not to rely on them for anything important or private. ([HiveMQ](https://www.hivemq.com/mqtt/free-mqtt-broker/))
- One example of what a small always-on service costs: Cloudflare's Durable Objects have a free level with 100,000 requests a day, and a paid level from $5 a month. ([Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing))

**A start on how people behave over days**

- One long-time Diplomacy player wrote that in all ten of the online games they'd played, somebody dropped out partway through, most often when they felt they couldn't win. ([The Diplomatic Pouch](https://diplom.org/Zine/S2013R/Hartl/nmrcd.htm))

## 5. The app as it stands

- It's plain JavaScript, built with Vite. `src/engine.js` holds the old rules as pure functions. `src/session.js` and `src/net.js` link the phones. `src/ui.js` and `src/app.js` draw the screens. `src/names.js` holds the words and the clocks.
- Run it with `npm ci`, `npm test` and `npm run dev`.
- It has two ways to play: one phone passed around, which is now ruled out, and linked phones, where one player's phone runs the whole game.
- Linked play passed in tests with pretend phones. Nobody has tried it on real ones.

**Faults to fix or design away before strangers can join**

- Not everything that arrives from another phone is checked and made safe before it goes on the page. Treat all of it as hostile.
- Room codes are short enough to guess, and knowing the code is most of what protects a game.
- Phones don't check that messages about the game come from the phone that's running it.
- One player's phone holds everything, secret votes included. If it dies, the game is gone.

Until those are fixed, the public page isn't safe to play on with people you don't know.

## 6. Working with the designer

- **Make the decisions.** You have the run-throughs, so use them. Don't come back with a menu of options, a list of questions or a recommendation to approve. Show the game you arrived at, and the moments that made you sure.
- **Use plain words.** Never use a name you haven't explained. If you made up a word for a rule, the designer doesn't know it. Say what happens to a person in the game, not what the mechanism is called.
- **Show, don't describe.** A screen they can tap, or a scene they can read, beats a paragraph.
- **Be ambitious.** Don't shrink the game because something is hard to build.
- **Some steps are theirs to do:** opening accounts, changing their website's settings, spending money. Do everything up to that point first, then give them the exact steps.

## 7. The order of work

1. Take it all in, cast the people and play the first full games (section 1).
2. Change the whole game from what those games showed. Play again. Repeat until new games stop turning up problems.
3. Write the one rulebook, so that somebody could play from it with pen and paper.
4. Build the app to match it.
5. Play the built app the same way: as different people, on several phone-sized screens at once, at small and large head counts, including a game that runs across days with phones going to sleep, closing the page and losing their storage.
6. Fix what that shows, and put it in front of the designer to play.

## 8. What done looks like

- The run-throughs are in `playthroughs/`, and every rule, word and screen traces back to them or to section 2.
- A game can be played from start to finish at every head count from 2 to 20, and the time it takes grows with the number of people.
- Twenty people can play a game that lasts for days, and it survives sleep, dead batteries, lost storage and people who drop out.
- Somebody who has never heard of the game can join with a room code and play their first round without being taught.
- The same rules work with pen and paper.
- Nobody's phone is ever sent a secret it shouldn't have.
- It's installable from ampactor.dev, with no account and no app store.
- It has been checked on a real Android phone and a real iPhone. If you can't do that, say so plainly.

## 9. Practical notes

- This repo is public. Keep names, contact details and private conversations out of it.
- Pushing to `main` or to any branch that starts with `claude/` rebuilds the public page. Run the tests first.
- There is one branch so far, `claude/companion-app-2en6jj`, and no `main`.
- The rulebook used to be called QUORUM, and section 21.8 of it lists the old names. You'll see them in places.
