# Notes for building the phone companion (an older plan)

> **Raw material. Nothing here is decided.** These notes were written for a phone companion that sat next to a table with props, with one phone passed around. That plan is ruled out. `HANDOFF.md` at the top of the repo is what counts. What may still be useful is section 4, which spells out the old rules step by step, and section 5, which lists where the old text was unclear.

Written December 19, 2026 by the session that keeps the rulebook, for the session that builds the companion. These are notes, not rules. The rules live in one file, `QUORUM-rulebook.md` in this folder (it keeps that file name until it is committed to the repo). Where these notes and the rulebook differ, the rulebook wins. Section numbers below are the rulebook's.

Status of the rulebook (03:15 UTC, December 20): version 1.1, the new names throughout, no rule changed. Three rule fixes are marked "pending" below. They were later approved for a playtest of these old rules. Section 21.8 of the rulebook lists old names beside new ones.

## 1. Names, old and new

| Old name in the rulebook | New name | What it is |
| --- | --- | --- |
| QUORUM | No Hard Feelings | The game. Also what the Knife says to whoever they cut. |
| Seat | Your number | A player's place in the game, 1 to N. |
| Living / dead | In / dead | The two states. Nobody is ever out. |
| Parliament | The Afterparty | All the dead together. |
| Speaker | The MC | The first player cut. Runs the clock and keeps the Receipts. |
| Gavel, Gavel holder | The mic; in round 1 the acting MC | Round 1 has no dead player yet, so a random player still in runs it. |
| Knife, Shield | Knife, Shield | Unchanged. |
| Slate, Ballot, Court, Cut, Gavel Call | Pick Three, Vote, Suck Up, Cut, Beef | The five steps of a round. The Beef opens with "Any beef?" |
| Black File | The Receipts | Every signed vote. Only the dead may read them before the Flip. |
| Minister, gift | Favor | The seven powers. You can only give yours to someone else. |
| Whip | Plus-One | An extra vote in the next Vote. |
| Envoy | Fashionably Late | Vote last in the next Vote, after the count of the others. |
| Usher | Party Crasher | Extra name up for the Knife in the next Vote. |
| Warden | Designated Driver | Can't be cut this round. Once a game. |
| Confessor | Crossed Fingers | Get your Pinky back. |
| Herald | Smoke Break | 20 seconds alone with the Knife after the clock. |
| Spymaster | Screenshot | Read one round of the Receipts. Before the Flip only. |
| Seal | Pinky | The one sworn promise each player has. A broken one is a hard feeling: one vote against you at Last Call. |
| Flip | The Flip | Unchanged. |
| Finale | Last Call | Two players in; the Afterparty votes for the winner. |
| "Nothing you hold works for you" | "You can't do yourself any favors" | The one law. |

## 2. What the phones do, and what they never do

Three jobs only: **the ballot box, the Receipts, and the clock.** Plus the bare state those need: who is in, who is dead, the round, who held the Knife last round, whether the Flip has happened.

Everything handed across the table stays physical and spoken: the Knife, the Shield, Pinkies, Favor cards, the talk, the Cut itself. The app is never a referee. It does not track Pinkies or Favors, except four facts it cannot do its job without:

- who holds a **Plus-One** or **Fashionably Late** for the next Vote (they change who votes, how often and when);
- who was given a **Party Crasher** (an extra name on the next Vote);
- who gets a **Screenshot** (one look at one round);
- whose Pinky was ruled **broken** (it is one vote at Last Call).

Ties are settled at the table by a show of hands; the MC taps the result in. The MC can undo the last step and override anything (13.4: a mistake is put right if the next step has not begun).

## 3. The form I'd build (my view; the build is yours)

The plan was to host it with GitHub Pages. Pages is static files only, so there is no server of ours.

**One phone first.** The whole game has to work on a single phone with no network: the MC's phone *is* the Receipts, and it is passed around for each Vote ("Pass to number 4"; hold to reveal; tap a name; screen blanks; pass on). That is the version that cannot fail that night, it needs no accounts or joining, and it keeps every other phone in a pocket and every eye on the table. The phone going hand to hand is the ritual the bowl of slips used to be.

**Linked phones second,** as an upgrade on the same state: everyone votes at once on their own phone, each dead player reads the Receipts in their own hand, and a TV or laptop shows the clock and the Flip. That needs a live link between phones. If it is peer to peer, the device that holds the Receipts must be the only one that ever holds votes; a player's phone must never be sent votes it may not see. If the link drops, the game carries on with the one phone.

**Where engagement comes from** (in order of value):
1. The Flip as a staged reveal: round by round, vote by vote, tap to turn each one over. This is the payoff of the whole first half; make it the best screen in the app.
2. The dead get a real job: the Receipts as a grid they can read at a glance (rows = voters, columns = rounds), so they can whisper, or lie, during the Suck Up.
3. The clock everybody can hear: a loud end to the Suck Up, a ten-second warning, nothing that can be paused.
4. The Cut screen: the Knife taps a name and the phone says "No hard feelings."
5. Last Call: votes turned over one at a time, hard feelings added last.
Keep words on screen few and big. One action per screen. No sign-in, no chat, no settings beyond the count of players and their names.

**One thing to check about hosting.** noodles sits under ampactor-labs and shows at ampactor.dev/noodles/. The new repo is under sonofagoose. I could not open the site or the Pages settings from my session, so I do not know whether a sonofagoose repo lands on ampactor.dev by itself. Read how noodles is published before promising anybody an address.

## 4. The rules the app has to hold

One table, 5 to 10 numbers (that night 7 to 9). Two numbers each, Houses and the Duel (14.2 to 14.5) are out of scope for now.

**Setup (3).** N numbers, each with a name. Flip point = N / 2 rounded down (5:2, 6:3, 7:3, 8:4, 9:4, 10:5). One player still in, chosen at random, is the acting MC for round 1.

**Step 1, Pick Three (4.1).**
- Before the Flip the MC (round 1: the acting MC) names three players who can be picked. A player can be picked if they are in, did not hold the Knife last round, and are not the acting MC.
- If three or fewer can be picked, all of them are up, with no choice to make.
- A player given a Party Crasher in the last Suck Up is up as an extra name, even if they held the Knife last round, provided they are still in.
- After the Flip there is no picking: everyone still in is up, except last round's Knife (unless they hold a Party Crasher).

**Step 2, Vote (4.2).**
- Before the Flip the voters are all players still in, including the picks and the acting MC. After the Flip the voters are all the dead.
- One vote each, for one of the names that are up. Never for yourself (hide the voter's own name). A blank is allowed and is recorded as a blank.
- Plus-One: its holder casts one more vote in this Vote (two Plus-Ones: two more). The votes may go to the same name or different ones.
- Fashionably Late: its holder votes after the count of the other votes is shown, within 15 seconds; no vote in time is a blank. Two such holders both vote after that count, and neither sees the other's vote first.
- Plus-One and Fashionably Late only work if the holder is a voter in that Vote: in before the Flip, dead after it. Otherwise the Favor is lost (10.3). See 5b.
- The count shows totals per name, never who voted for whom, before the Flip. After the Flip, once every vote is in (the late ones too), show who voted for whom, and only then settle any tie (4.2.11, 11.3).
- Knife: most votes. A tie for first is settled at the table (section 8); the tied names are fixed at the count, and the MC taps who took it. In round 1 the last resort is a lot among the names still level, which the app may draw.
- Shield (4.2.9): once the Knife is settled, the name with the most votes among the rest takes the Shield, but only if nobody else among the rest is level with them, they have at least one vote, and more than three players are in. Otherwise no Shield. The loser of a tie for first can take it.
- The Receipts keep every vote of every round: round, voter, name voted for or blank, and whether it was a Plus-One or a late vote.

**Step 3, Suck Up (4.3).** Clock = 30 seconds for each player still in, counting the Knife and the Shield (a cap is pending). It starts when the Knife is settled, it never pauses, and the Knife may not cut before it ends. In this step the MC may record: a Plus-One, a Fashionably Late or a Party Crasher for the next Vote; a Designated Driver for this round (so the Cut screen can grey that name out); a Screenshot (see below); and each Smoke Break, which adds 20 seconds after the clock.

**Step 4, Cut (4.4).** The Knife names one player still in: not themself, not the Shield, not anyone holding a Designated Driver this round. If that leaves nobody, the newest Designated Driver fails, and the Shield fails last (10.6). If the Knife names nobody within 10 seconds the MC names the Cut, then lots. The first player cut is the MC for the rest of the game.

**Step 5, Beef (4.5).** A 30 second window to raise a claim about a Pinky. The app only needs a way to mark a player's Pinky as broken (final, one per player). Then: if the dead have reached the Flip point and the Flip has not happened, the Flip happens now; if two players are in, Last Call begins.

**The Receipts before the Flip (7).** Nobody may read them until someone is dead. Then only the dead. A player still in may read one round when given a Screenshot: they pick any recorded round, the one just voted included, see who voted for whom in it once, and that is all. No Screenshot after the Flip.

**The Flip (11).** Read out every round, vote by vote, blanks too. From then on the Receipts are open to everyone, the dead vote, and there is no picking.

**Last Call (12).** Two players in. Speeches of one minute each, last round's Knife first. One question from each of the dead, in the order they were cut (putting the questions on one clock is pending). Each of the dead casts exactly one vote for one of the two; no Favor applies. Turn the votes over one at a time with names. Then add one vote for the other player for each of the two whose Pinky is broken. More votes wins. A tie goes to the name on the MC's own vote; if the MC cast a blank, to the vote of the earliest-cut player who did not.

**A player who leaves (13.5).** A player still in who leaves is cut at once with no Suck Up; their number casts no more votes. If the MC leaves, the earliest-cut player still playing is MC.

## 5. Where the text is unclear for code, and how to read it

- **a. "Last round's Knife"** is whoever held the Knife in the round before, however their Cut was named. They are always still in.
- **b. Favors given in the round that brings the Flip.** The rule in 10.3 is right and its example is wrong (fix pending). A Plus-One or Fashionably Late given in that round works for a holder who is dead at the next Vote, which includes a player cut in that same round. A holder who is still in loses it, because after the Flip only the dead vote.
- **c. A Plus-One is not optional.** Its holder casts the extra vote; it may be a blank.
- **d. Every name on zero votes** (all blanks) is a tie for first among all the names up. No Shield.
- **e. Four names up** (a Party Crasher): the Knife and Shield rules are the same.
- **f. Doubles.** With 8 to 10 players some Favors exist twice. Allow the same Favor to be recorded twice in a round, to one player or to two.
- **g. The Screenshot covers the round just voted,** round 1 included. In round 1 nobody is dead yet, so that reader is the only person who has seen any votes.
- **h. A void Vote** (4.2.7) is a paper problem: slips that don't add up. On phones the count is always exact. Keep a "start this Vote again" for the MC; keep the abandoned votes in the Receipts marked void.
- **i. Crossed Fingers** (pending rule change) does not touch the app: Pinkies stay on the table. Only the "broken" mark matters.
- **j. Showing a phone** to a player still in before the Flip is showing a slip: not allowed (13.2). The app cannot stop it; say so once on the Receipts screen.

## 6. What to commit where (the new repo)

- `RULEBOOK.md` at the root: a copy of this folder's rulebook file, unchanged. (An older arrangement. There is now one rulebook, the one in this repo.)
- The app: wherever Pages serves from in noodles' layout.
- One small data file for the app (names of the seven Favors with their one-line text, the step names, the clocks, the Flip points, the rulebook version), written from the rulebook's tables in sections 3, 4, 10.4 and 19. No rule text typed into screens by hand. Show the rules version in the app.
- `playtests/2026-12-19/`: that night's host pack and filled-in scorecard.
- `.gitignore`: `node_modules/`, `dist/`, `.env*`, `*.log`, `.DS_Store`.
- Nothing from `.task-notes/` goes in the repo.

## 7. If Favors are dealt and given on the phones

The design deals the Favors in the app and lets each player give theirs with a tap. That fits the rules, as long as the tap keeps what the paper cards did:

- **The deal (3, step 2).** One Favor each, at random. With 5 or 6 players the spare Favors are simply not in the game. With 8 to 10, the extra players are dealt from a second shuffled set of the same seven, so one to three Favors turn up twice.
- **Everyone can see who holds which Favor.** The cards are dealt face up, so the list of who has what is public to the whole table from the start, on every phone and on any shared screen.
- **A Favor is still said out loud at the table (4.3, 10.2).** The tap records it; it does not replace saying it. Show every Favor given to everyone at once, so each deal has witnesses.
- **Only during the Suck Up,** only by a player still in, to one other player (in or dead), never to yourself. Once a round each; the Designated Driver once a game, spent even if it is wasted.
- **The receiver may refuse (10.2).** A refused Favor has not been given and can go to someone else. So the receiver needs a way to say no, or the MC a way to undo it.
- **A Favor its receiver can't use is lost, and still counts as given (10.3).** The app should say so plainly instead of blocking the tap.
- **Crossed Fingers can only be announced.** Pinkies stay on the table, so the phone can't hand one back. With the pending change, its effect moves to that round's Beef: remind the table there.
- **A dead player's Favor is out of the game (4.4).**
