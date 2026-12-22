# An audit of the old rules and app, with a phones-only design

> **Raw material. Nothing here is decided.** Written December 21, 2026 by an earlier session, from reading, scripts and paper games. No real people were involved. `HANDOFF.md` at the top of the repo is what counts.
>
> **The whole design half is unapproved,** and the designer has rejected a good part of it. These are ruled out: big groups finishing faster, passing one phone around, an app-store app, the Sleepover words, and separate rules for paper and phones. Every suggestion, every recommended length and every "I suggest yes" below is one session's opinion that wasn't accepted.
>
> **What may still be useful** is what it found in the old rules and the old app. Check it before you lean on it.

The heart of the old game is good. People beg whoever holds the Knife, somebody gets cut, and the people who got cut pick the winner.

The app isn't phones-only yet. It still needs a table, cards, and hands in the air, it only takes 5 to 10 people, and it has faults to close before strangers can join.

The old rules also sag in three places: groups of 3 to 5, big groups of 11 and up, and the whole second half, where every vote is public so nobody can lie about it anymore.

A sketch of the phone screens is in `phone-screens.html`, in this folder.

## The suggestions, none of them approved

1. **Make phones-only the main game.** I suggest yes. The table rules get the five approved fixes and then stay as they are, as the version for a marker and some paper. The cost is two versions to keep straight.
2. **Add two new rules, Stories and Rides.** I suggest yes to both. Stories: you vote in secret, and you also lock in who you'll say you voted for. Rides: if you're cut early, you secretly back somebody, and if they win you get half a win. They give people more reasons to lie, and they're the least tested part of this.
3. **More Knives in a big group, instead of splitting into Houses.** I suggest yes. Twenty people take about 70 minutes instead of 135, and everybody stays in one party.
4. **What to do where there's no signal.** I suggest a web page first and a real app after it. The web page passes one phone around when the bars are gone. An app from the app stores is the only sure way to link everybody's phone with no signal, and it means store accounts that cost money.
5. **A family set of words, called Sleepover.** I suggest yes. It's the same game, but the Knife is a Flashlight and nobody dies, they fall asleep.

One side effect: the phone version drops two Favors, Party Crasher and Crossed Fingers. So the approved fix to Crossed Fingers would only matter at a table.

## How I checked

- **Read:** the whole rulebook, all of the app's code, and the earlier audit.
- **Played:** the app at sonofagoose.github.io in one-phone mode with six pretend people, up to the big reveal at the Flip. I also had three games of the new rules played out on paper, with one mind playing every seat.
- **Scripted:** many thousands of games between simple pretend players, to see who wins, how long it takes and what gets stuck. They're good at finding broken math and bad at being human.
- **Worked out:** anything I call an estimate, including every time in minutes.
- **Not tested:** real phones linked together, an iPhone, sound on a real phone, real people. I also changed the new rules after those paper games, and since then only my scripts have run them. I looked at the new screens as pictures at phone size and tapped through them with a script, not on a phone in my hand.

## The game today

### What already works

- **Winning the Knife makes you popular and doomed.** Everybody sucks up to you, then somebody you cut gets to judge you. That's the whole game in one move, and it's great.
- **Hiding doesn't pay.** In my scripts, a player who never held the Knife won only about 1 game in 20.
- **The end is open.** Whoever held the last Knife won between half and two thirds of the time. That's an edge, but not a lock.

### What needs fixing, worst first

1. **The lying stops halfway.** After the Flip, votes are public. The best part of the game, saying one thing and doing another, is gone for the whole second half.
2. **Being out has no stakes.** The dead know every secret and have no reason to bend the truth. So they just tell it, and it gets dull.
3. **Small groups break.** With 3 or 4 people playing two names each, one player can end up as both finalists. Then there's no ending. It happened in 11% to 73% of scripted games, depending on how hard people go after it.
4. **Big groups wait too long.** At 20, the first person out waits about two hours for the end.
5. **The first cut is random.** Nobody knows anything in round one, so somebody goes home because of where they sat.
6. **Close friends can run the table.** Three people who never turn on each other won about 80% of seven-player games in my scripts. A fair share is 43%. I don't have a rule that fixes this. Real people notice a trio and break it up, so watch for it in the first games.
7. **Some jobs are fake.** With five people, the MC never gets a real choice about who goes up. Party Crasher does almost nothing with five or six.
8. **The two-player Duel is decided early.** It turns on the first two cuts, which are close to a guess.

### What first-timers will get wrong

- **"Who gets the Knife?"** Anyone who knows Town of Salem will think they're voting somebody out. Ask "Who should hold the Knife?"
- **Being put up feels like being accused.** It's a chance to win power, so the screen should say so.
- **Favors sound like your own power.** They're only for giving away. Write them as "They can't be cut this round."
- **They'll think they're out when they're dead.** Tell them right then what they got: every real vote, and soon a say in everything.
- **They'll ask if lying is allowed.** Say it out loud at the start. It's the point.

## Does it scale from 2 to 20? (the phone column is unapproved, and the designer wants the opposite)

Yes, if the number of Knives grows with the group and nobody splits into Houses. There's one Knife while 7 or fewer are in, two from 8 to 14, and three from 15 up.

The minutes for today come from the rulebook, and nobody has timed them. The minutes for phones are my own estimate. I ran the new rules 6,000 times at every count from 3 to 20, and no game got stuck.

| People | Today | On phones | First one out waits | How it holds up |
| --- | --- | --- | --- | --- |
| 2 | 6 rounds, 15 min | 5 rounds, 5 to 10 min | nobody is out | New Duel, a quick mind game |
| 3 | 4 rounds, 40 min | 4 rounds, 22 min | nobody, until both names are gone | A warm-up: one person ends up picking the winner |
| 4 | 6 rounds, 60 min | 5 rounds, 30 min | nobody, until both names are gone | Good, with two names each |
| 5 | 3 rounds, 30 min | 3 rounds, 21 min | 15 min | Short, so play it twice |
| 6 | 4 rounds, 40 min | 4 rounds, 27 min | 21 min | Good |
| 7 | 5 rounds, 50 min | 5 rounds, 34 min | 28 min | The best size to start with |
| 8 | 6 rounds, 60 min | 5 rounds, 35 min | 29 min | Great, with two Knives at first |
| 9 | 7 rounds, 70 min | 6 rounds, 42 min | 35 min | Great |
| 10 | 8 rounds, 80 min | 6 rounds, 43 min | 37 min | Great |
| 11 | 6 rounds, 60 min | 7 rounds, 49 min | 42 min | Good, and still one room |
| 12 | 7 rounds, 70 min | 7 rounds, 50 min | 43 min | Good |
| 13 | 8 rounds, 80 min | 8 rounds, 56 min | 49 min | Good |
| 14 | 8 rounds, 80 min | 8 rounds, 57 min | 50 min | Good |
| 15 | 9 rounds, 90 min | 8 rounds, 57 min | 50 min | A loud party, with three Knives |
| 16 | 10 rounds, 100 min | 9 rounds, 63 min | 56 min | A loud party |
| 17 | 11 rounds, 115 min | 9 rounds, 64 min | 57 min | A loud party |
| 18 | 11 rounds, 115 min | 9 rounds, 65 min | 58 min | A loud party |
| 19 | 12 rounds, 125 min | 10 rounds, 71 min | 63 min | A loud party |
| 20 | 13 rounds, 135 min | 10 rounds, 72 min | 64 min | A loud party |

- **Everybody gets their turn.** In the first round, each person gets 30 to 60 seconds of a Knife's ear at every size. That's what keeps 20 people feeling like the same game as 7.
- **Waiting isn't sitting.** Whoever goes out can read the real votes, spread lies, back a Ride, and take over the voting at the Flip.
- **The weak spot is big groups.** With 16 or more, about one name in four never goes up for the Knife if names are picked at random. The MC's phone should point out who hasn't been up yet.

## The phone companion as it is now

It looks great and it already plays most of the game. The pink, yellow and black tell you where you stand, and the paper receipts are a great touch. If you reload the page, the game comes back. The tests I could run here all passed, and a vote never slipped into the public part of the game in thousands of checks.

### What leaks or breaks

1. **What other phones send isn't all checked** before it goes on everybody's page. It needs fixing before strangers can get in.
2. **Strangers can get in.** Party codes are short enough to guess.
3. **The Receipts are open on a shared phone.** Tap a dead player's name and anybody can read every secret vote. I did this on the real page.
4. **The host can peek** at the secret votes, because their phone runs the game.
5. **The host's phone is the whole game.** If it dies, the party's over, because nothing else holds the score.
6. **It rides on free public servers.** The people who run those servers say not to use them for anything private or important.

Until the first two are fixed, the public page isn't safe to play on with people you don't know.

### Where it stalls

- **Most steps wait for a tap.** Only the Suck Up clock moves on by itself. If one person forgets to vote, the room waits until somebody closes the vote by hand.
- **A sleeping phone falls behind.** Votes catch up when it wakes, but a Favor tapped while the host's phone was asleep is lost.
- **The buzzer may be silent on an iPhone.** iPhones only allow sound after a tap, and the app starts its sound from a clock. I read that in the code and didn't hear it.

### Words and screens

- The big moment has no moment. The vote count jumps straight into a running clock.
- If you change your mind, you can't just tap another name. You have to start over.
- When the Knife stalls, the MC cuts somebody with a single tap and no second to think.
- The Flip is a long list, up to 40 taps with ten people. It should be a show.
- On one shared phone, a one-minute vote isn't enough time to pass it around.

## The game with only phones (unapproved)

No cards, no table, no pens. The phones count, keep time and remember. The people do the talking, the begging and the lying.

### The rules

**The one law:** you can't do yourself any favors. You can't vote for yourself, cut yourself or use your own Favor.

1. **Pick.** The MC puts names up for the Knife: two more names than there are Knives. Nobody can hold it two rounds in a row. In round one the phone chooses somebody to pick.
2. **Vote.** Everybody secretly votes for who should hold the Knife. In the same step you lock in your Story: who you'll say you voted for, or "not saying".
3. **Look up.** The phone that wins turns yellow in somebody's hand. Then everybody sees the count beside the Stories: "Dee got 3. Five people say they voted for Dee." Second place is safe this round.
4. **Suck Up.** Thirty seconds for each person still in, up to three minutes. Beg, bargain, give away your Favor, swear your Pinky.
5. **Cut.** The Knife holds down a button to cut somebody. Stall for ten seconds and the phone picks for you.
6. **Beef.** The person who's cut gets fifteen seconds and nobody can interrupt. If they went out before the Flip, they secretly choose a Ride.

**The dead** see every real vote and every Story. They can say anything about it, true or not, but they can't show their phone. The first one out is the MC.

**The Flip** comes when half the names are out. Everybody turns their phone upside down, and every vote comes out beside every Story. From then on only the dead vote, and their votes stay secret until the end.

**Last Call** is the last two. They get 45 seconds each, then questions, then the dead vote. The votes turn over one at a time. Then the last secrets come out: who the dead really voted for, and who was riding with whom.

**Pinkies** are promises the phone can check by itself: "I won't cut you", "I'll vote for you next time you're up", or "You get my Favor next round". Keep it and you get your Pinky back. Break it and that's one vote against you at Last Call.

**Favors** are six now. Each one is a single line, and you can only give it away:

- **Plus-One:** they get an extra vote next time.
- **Fashionably Late:** they see the count before they vote.
- **Designated Driver:** they can't be cut this round.
- **Smoke Break:** they get 20 seconds alone with the Knife.
- **Screenshot:** they see who one person really voted for.
- **The Aux:** for 20 seconds, only they can talk.

**With 3 or 4 people,** everybody brings a date, so you play two names. If two of the last three names are yours, you send one home, so the end is always between two people.

**With 2 people,** nine strangers are at a party and each of you secretly rides with three. Every round you both shield one and cut one at the same time. The last one with a Ride still in wins.

### Why Stories and Rides

- **Stories give the room something to argue about.** The count and the claims don't match, so somebody's lying. In my scripts, the numbers gave a lie away in 44% to 83% of rounds, and still left two to four suspects. That's a good argument.
- **They have to be locked in before the count.** When people told their Story afterward, every liar just claimed they'd voted for the winner.
- **Rides make the dead dangerous.** They know everything, and now they want something.
- **Rides don't decide the end by themselves.** The outcome was already settled by Rides in up to 6% of scripted games, and 18% with five people. If everybody who went out got a Ride it was far worse, so only people cut before the Flip get one.

## In a living room (unapproved)

- **Joining:** scan a code on one phone, type a name, get a face. No account and no download.
- **Teaching:** no rules to read. The phones explain the first round out loud, one step at a time.
- **No boss phone:** the game lives on a small private server, so no single phone can end it or peek. The free level of a service like Cloudflare's should be plenty.
- **Kids:** little ones can share a phone and team up with somebody. Losing first isn't so bad, because the first one out runs the party.
- **Sleepover words:** the Knife is a Flashlight, being cut is lights out, the dead are asleep in Dreamland, and the Receipts are the Diary.

## In a van (unapproved)

One question at the start, "Where's the party?", changes everything else. In a van, the screens go dark, a soft chime replaces the buzzer, and the voice comes through the car speakers.

- **You can't step outside to whisper.** So you get two short notes per round. Everybody hears that one was passed, but not what it says. At the Flip, one of yours gets read out loud, picked at random.
- **The driver never touches or looks at a phone.** They can be the MC by voice: say names out loud and a passenger taps them in. The game never waits for them. Laws on drivers and phones differ by state.
- **Voice is still a distraction.** AAA found that it can take up to 27 seconds to get your focus back after a voice task. In traffic or bad weather, the driver should sit it out.
- **Dead zones mostly don't matter.** The begging needs no signal. Only the vote, the count and the cut do, so the game waits for bars and lets people keep talking.

### When there's no signal at all

1. **Pass one phone around.** This works for certain. Each person has a secret knock, three taps on three spots, so nobody else can vote for them or read their secrets.
2. **Link up through one phone's hotspot, before you leave.** This should work with no internet. I found people who had built it, and nobody who had proven it on real iPhones and Androids together. It needs a 20-minute test in a driveway in airplane mode.
3. **An app from the app stores.** Phones can find each other over Bluetooth there. It's the only way I'd promise for a mix of iPhones and Androids.

### What a web page can do on each phone

| | Android | iPhone |
| --- | --- | --- |
| Keep the screen on | Yes | Yes |
| Buzz | Yes | No, only a tiny tick when you tap |
| Play sound | Yes, after one tap | Yes, after one tap, even on silent if the page asks for it |
| Stay linked when the phone locks | No, but it can rejoin when it wakes | No, but it can rejoin when it wakes |
| Link to other phones by Bluetooth | No use, since iPhones can't join in | No |

So nothing important can depend on a buzz. Every signal is a color first, then a sound, then a buzz if the phone can do it.

## How the screens work (unapproved)

### Color is power

- **Pink:** you have a vote.
- **Black:** you don't.
- **Yellow:** you hold the Knife. If you're up for it, yellow creeps in around the edges.
- **Blue:** you're safe.

At the Flip the colors swap. The dead turn pink and the living go black, so everybody can see who has the power now.

### What you see in each spot

- **Up for the Knife:** "You're up", your own face sweating, and what you'd get.
- **Holding the Knife:** a yellow screen with a giant knife, who says they voted for you, and who swore to you. You can't cut anybody until the clock runs out.
- **Safe:** sunglasses, and a reminder that you have something people want.
- **Not safe:** "Suck up to Dee." The whole screen is a drink, and the clock is somebody sucking it down through a straw. You can read it from across the room.
- **Cut:** your phone goes black, your face sticks its tongue out, and you get the floor.
- **Dead:** the Receipts, with every lie marked in pink. They cover up the second you let go.
- **MC:** black, but you run the round. Pick three names and go.
- **The Flip:** one person at a time, what they said and what they did, with a big Liar stamp.
- **Last Call:** if you're in it, two words, "Why you?", and no buttons. If you're voting, two faces and nothing else.

### Keeping people off their screens

This is the part I care about most. A phone game can turn into ten people staring at their laps.

- **Results show up on people.** The screen just says "Look up", and somebody's phone turns yellow.
- **Talking time has nothing to read.** The Suck Up screen is boring on purpose. It tells you to put the phone down.
- **One phone does the talking.** It reads the votes, calls time, and says "No hard feelings."
- **When it's somebody's moment, every other phone says "Shh".** It tells you who to look at.
- **There are no chats.** Notes only exist in the van, and only two a round.

## Where the phone facts come from

Read on December 21 and 22, 2026:

- **Screen and Bluetooth:** Can I Use, and WebKit's bug list for iPhone home screen apps.
- **Buzzing on iPhones:** a Flarum bug report and a haptics demo page.
- **Sound on silent:** Huddee's blog.
- **Dropped links when a phone locks:** a code change in the MongooseMoo project.
- **Linking phones with no internet:** Magarcia's blog, a card game called Cartas, and Offline Protocol.
- **Public and private servers:** HiveMQ, Mosquitto and Cloudflare.
- **Driving:** AAA.
