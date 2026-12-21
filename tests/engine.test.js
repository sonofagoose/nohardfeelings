import test from "node:test";
import assert from "node:assert/strict";
import { newGame, apply, publicView, privateView, cuttable, votersOf, votesNeeded, runnerId, inPlayers, jurors, P, gameLog } from "../src/engine.js";
import { CLOCK, flipPoint, FAVOR_ORDER } from "../src/names.js";

// A small seeded generator so every run plays the same games.
function rng(seed) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5;
    x >>>= 0;
    return x / 4294967296;
  };
}

function must(s, a, ctx) {
  const r = apply(s, a, ctx);
  assert.equal(r.error, undefined, `${a.t} by ${a.by}: ${r.error}`);
  return r.state;
}
function mustFail(s, a, ctx) {
  const r = apply(s, a, ctx);
  assert.ok(r.error, `${a.t} by ${a.by} should have been refused`);
}

function lobby(n, rand) {
  let s = newGame("TEST11", 1000);
  for (let i = 1; i <= n; i++) s = must(s, { t: "addPlayer", by: "host", id: `p${i}`, name: `P${i}` });
  return s;
}

function setFavors(s, list) {
  s = structuredClone(s);
  s.players.forEach((p, i) => (p.favor = list[i % list.length]));
  return s;
}

test("lobby: 5 to 10 players, names made unique", () => {
  let s = newGame("X", 0);
  s = must(s, { t: "addPlayer", by: "host", id: "a", name: "Sam" });
  s = must(s, { t: "addPlayer", by: "host", id: "b", name: "sam" });
  assert.equal(s.players[1].name, "sam 2");
  mustFail(s, { t: "start", by: "host" });
  s = lobby(10);
  mustFail(s, { t: "addPlayer", by: "host", id: "p11", name: "Late" });
});

test("deal: seven different Favors up to 7 players, a second set from 8", () => {
  for (const n of [5, 6, 7, 8, 9, 10]) {
    const s = must(lobby(n), { t: "start", by: "host" }, { now: 2000, rand: rng(n) });
    const favors = s.players.map((p) => p.favor);
    assert.ok(favors.every((f) => FAVOR_ORDER.includes(f)));
    const counts = {};
    for (const f of favors) counts[f] = (counts[f] || 0) + 1;
    if (n <= 7) assert.ok(Object.values(counts).every((c) => c === 1));
    else {
      assert.equal(Object.keys(counts).length, 7, "all seven are in play");
      assert.ok(Object.values(counts).every((c) => c <= 2));
    }
    assert.equal(s.phase, "pick");
    assert.equal(s.round, 1);
    assert.ok(!s.pickable.includes(s.picker), "the first picker can't pick themself");
  }
});

// The rulebook's example game (section 18), move for move.
test("the rulebook's example game", () => {
  let s = lobby(6);
  const [Ana, Ben, Cy, Dee, Eli, Fay] = ["p1", "p2", "p3", "p4", "p5", "p6"];
  let t = 10_000;
  s = must(s, { t: "start", by: "host" }, { now: t, rand: rng(3) });
  s.picker = Dee; // the example has Dee pick first
  s.pickable = [Ana, Ben, Cy, Eli, Fay];
  // Plus-One, Designated Driver, Crossed Fingers, Smoke Break, Screenshot, Fashionably Late
  [Ana, Ben, Cy, Dee, Eli, Fay].forEach((id, i) => (P(s, id).favor = ["plus", "dd", "fingers", "smoke", "shot", "late"][i]));

  // Round 1
  mustFail(s, { t: "pick", by: Ana, ids: [Ana, Ben, Fay] }); // not the picker
  mustFail(s, { t: "pick", by: Dee, ids: [Dee, Ben, Fay] }); // can't pick yourself
  s = must(s, { t: "pick", by: Dee, ids: [Ana, Ben, Fay] }, { now: t });
  assert.equal(s.phase, "vote");
  mustFail(s, { t: "vote", by: Ana, choices: [Ana] }); // no voting for yourself
  mustFail(s, { t: "vote", by: Cy, choices: [Cy] }); // not up
  const r1 = { [Ana]: Ben, [Ben]: Ana, [Cy]: Ana, [Dee]: Ana, [Eli]: Fay, [Fay]: Ben };
  for (const [v, c] of Object.entries(r1)) s = must(s, { t: "vote", by: v, choices: [c] }, { now: t });
  assert.equal(s.phase, "suckup");
  assert.equal(s.knife, Ana);
  assert.equal(s.shield, Ben);
  assert.deepEqual(s.tally, { [Ana]: 3, [Ben]: 2, [Fay]: 1 });
  assert.equal(s.clock.dur, 180_000, "six in: 3:00");
  // Nobody is dead, so nobody reads the Receipts.
  for (const p of s.players) assert.equal(privateView(s, p.id).receipts, null);
  assert.deepEqual(publicView(s, t).receipts, []);
  mustFail(s, { t: "cut", by: Ana, target: Eli }, { now: t + 1000 }); // the clock is still running
  t = s.cutAt;
  mustFail(s, { t: "cut", by: Ana, target: Ben }, { now: t }); // the Shield
  mustFail(s, { t: "cut", by: Ana, target: Ana }, { now: t });
  mustFail(s, { t: "cut", by: Dee, target: Eli }, { now: t }); // only the Knife cuts
  s = must(s, { t: "cut", by: Ana, target: Eli }, { now: t });
  assert.equal(s.mc, Eli);
  assert.equal(runnerId(s), Eli);
  assert.equal(s.phase, "beef");
  // Eli is dead and reads round 1.
  assert.equal(privateView(s, Eli).receipts.length, 1);
  assert.deepEqual(privateView(s, Eli).receipts[0].votes.find((x) => x.v === Fay), { v: Fay, c: Ben });
  assert.equal(privateView(s, Ana).receipts, null);
  mustFail(s, { t: "next", by: Ana }); // only the MC moves it on
  s = must(s, { t: "next", by: Eli }, { now: t });

  // Round 2
  assert.equal(s.round, 2);
  assert.equal(s.phase, "pick");
  assert.ok(!s.pickable.includes(Ana), "last round's Knife can't be picked");
  s = must(s, { t: "pick", by: Eli, ids: [Ben, Dee, Fay] }, { now: t });
  assert.deepEqual(votersOf(s), [Ana, Ben, Cy, Dee, Fay]);
  const r2 = { [Ana]: Dee, [Ben]: Dee, [Cy]: Fay, [Dee]: Fay, [Fay]: Ben };
  for (const [v, c] of Object.entries(r2)) s = must(s, { t: "vote", by: v, choices: [c] }, { now: t });
  assert.equal(s.phase, "tie");
  assert.deepEqual(s.tie.ids, [Dee, Fay]);
  mustFail(s, { t: "tie", by: Ana, id: Dee });
  s = must(s, { t: "tie", by: Eli, id: Dee }, { now: t });
  assert.equal(s.knife, Dee);
  assert.equal(s.shield, Fay, "the loser of the tie takes the Shield");
  assert.equal(s.clock.dur, 150_000);
  // Ben gives Cy the Designated Driver.
  mustFail(s, { t: "give", by: Ben, to: Ben }, { now: t });
  mustFail(s, { t: "give", by: Eli, to: Ana }, { now: t }); // the dead give nothing
  s = must(s, { t: "give", by: Ben, to: Cy }, { now: t });
  mustFail(s, { t: "give", by: Ben, to: Ana }, { now: t }); // once a round
  // Cy turns it down: Ben has it back, and gives it again.
  mustFail(s, { t: "refuse", by: Ana, i: 0 }, { now: t });
  s = must(s, { t: "refuse", by: Cy, i: 0 }, { now: t });
  assert.equal(P(s, Ben).ddSpent, false);
  assert.deepEqual(s.prot, []);
  s = must(s, { t: "give", by: Ben, to: Cy }, { now: t });
  assert.deepEqual(cuttable(s).sort(), [Ana, Ben].sort());
  t = s.cutAt;
  mustFail(s, { t: "cut", by: Dee, target: Cy }, { now: t });
  s = must(s, { t: "cut", by: Dee, target: Ana }, { now: t });
  s = must(s, { t: "hard", by: Eli, id: Dee, on: true }, { now: t });
  s = must(s, { t: "next", by: Eli }, { now: t });

  // Round 3: only three can be picked, so there is no pick.
  assert.equal(s.round, 3);
  assert.equal(s.phase, "vote");
  assert.deepEqual([...s.cands].sort(), [Ben, Cy, Fay].sort());
  const r3 = { [Ben]: Cy, [Cy]: Fay, [Dee]: Cy, [Fay]: Cy };
  for (const [v, c] of Object.entries(r3)) s = must(s, { t: "vote", by: v, choices: [c] }, { now: t });
  assert.equal(s.knife, Cy);
  assert.equal(s.shield, Fay);
  // Ben's Designated Driver is spent for the game.
  mustFail(s, { t: "give", by: Ben, to: Dee }, { now: t });
  // Fay gives Eli (dead) the Fashionably Late: Eli votes last next round.
  s = must(s, { t: "give", by: Fay, to: Eli }, { now: t });
  t = s.cutAt;
  s = must(s, { t: "cut", by: Cy, target: Ben }, { now: t });
  assert.equal(s.dead.length, 3);
  s = must(s, { t: "next", by: Eli }, { now: t });

  // The Flip
  assert.equal(s.phase, "flip");
  assert.equal(s.flip.total, 6 + 5 + 4);
  assert.deepEqual(publicView(s, t).receipts, []);
  s = must(s, { t: "flipNext", by: Eli }, { now: t });
  assert.equal(publicView(s, t).receipts[0].votes.length, 1);
  s = must(s, { t: "flipNext", by: Eli, all: true }, { now: t });
  assert.equal(publicView(s, t).receipts[0].votes.length, 6);
  for (let i = 0; i < 20; i++) s = must(s, { t: "flipNext", by: Eli }, { now: t });
  assert.equal(publicView(s, t).receipts.length, 3);
  s = must(s, { t: "flipDone", by: Eli }, { now: t });

  // Round 4: the Afterparty votes, no pick, Eli votes last.
  assert.equal(s.round, 4);
  assert.equal(s.phase, "vote");
  assert.deepEqual([...s.cands].sort(), [Dee, Fay].sort());
  assert.deepEqual(votersOf(s), [Eli, Ana, Ben]);
  assert.deepEqual(s.cur.late, [Eli]);
  mustFail(s, { t: "vote", by: Dee, choices: [Fay] }); // the living don't vote now
  mustFail(s, { t: "vote", by: Eli, choices: [Fay] }); // Eli waits for the count
  s = must(s, { t: "vote", by: Ana, choices: [Fay] }, { now: t });
  s = must(s, { t: "vote", by: Ben, choices: [Dee] }, { now: t });
  assert.equal(s.phase, "late");
  assert.deepEqual(s.tally, { [Dee]: 1, [Fay]: 1 });
  s = must(s, { t: "vote", by: Eli, choices: [Fay] }, { now: t });
  assert.equal(s.knife, Fay);
  assert.equal(s.shield, null, "three in: no Shield");
  assert.equal(publicView(s, t).receipts.length, 4, "after the Flip the votes are public at the count");
  t = s.cutAt;
  s = must(s, { t: "cut", by: Fay, target: Cy }, { now: t });
  s = must(s, { t: "next", by: Eli }, { now: t });

  // Last Call
  assert.equal(s.phase, "lastcall");
  assert.deepEqual(s.lc.order, [Fay, Dee], "the last Knife speaks first");
  s = must(s, { t: "lcNext", by: Eli }, { now: t }); // second speech
  s = must(s, { t: "lcNext", by: Eli }, { now: t }); // questions
  assert.equal(s.lc.step, "questions");
  for (let i = 0; i < 4; i++) s = must(s, { t: "lcNext", by: Eli }, { now: t });
  assert.equal(s.lc.step, "vote");
  mustFail(s, { t: "lcVote", by: Fay, c: Fay });
  const fin = { [Eli]: Dee, [Ana]: Fay, [Ben]: Dee, [Cy]: Fay };
  for (const [v, c] of Object.entries(fin)) s = must(s, { t: "lcVote", by: v, c }, { now: t, rand: rng(9) });
  assert.equal(s.lc.step, "reveal");
  assert.equal(s.lc.rev.at(-1), Eli, "the MC's vote is read last");
  assert.equal(publicView(s, t).lc.read.length, 0);
  for (let i = 0; i < 4; i++) s = must(s, { t: "lcNext", by: Eli }, { now: t });
  assert.equal(publicView(s, t).lc.read.length, 4);
  s = must(s, { t: "lcNext", by: Eli }, { now: t });
  assert.equal(s.phase, "done");
  assert.equal(s.winner, Fay, "Dee's broken Pinky adds one for Fay: 3 to 2");
  assert.deepEqual(s.lc.totals, { [Fay]: 3, [Dee]: 2 });
  s = must(s, { t: "again", by: Ana, yes: true });
  assert.match(gameLog(s), /Winner: P6/);
});

test("Last Call tie goes to the MC's vote", () => {
  let s = lobby(5);
  s = must(s, { t: "start", by: "host" }, { now: 0, rand: rng(5) });
  s = playOut(s, rng(77), { stopAt: "lastcall" });
  const mc = s.mc;
  const [a, b] = s.lc.order;
  s.hard = [];
  let t = 9e9;
  for (let i = 0; i < 2 + jurors(s).length; i++) s = must(s, { t: "lcNext", by: mc }, { now: t });
  const js = jurors(s); // 3 jurors at five players
  s = must(s, { t: "lcVote", by: js[0], c: b }, { now: t });
  s = must(s, { t: "lcVote", by: js[1], c: a }, { now: t });
  s = must(s, { t: "lcNext", by: mc }, { now: t, rand: rng(1) }); // close with one juror silent
  while (s.phase !== "done") s = must(s, { t: "lcNext", by: mc }, { now: t });
  assert.equal(s.winner, b, "1 to 1: the MC voted for b");
});

test("Plus-One, Fashionably Late, Party Crasher apply in the next vote only", () => {
  let s = setFavors(must(lobby(7), { t: "start", by: "host" }, { now: 0, rand: rng(11) }), ["plus", "late", "crash", "dd", "fingers", "smoke", "shot"]);
  const picker = s.picker;
  let t = 0;
  s = must(s, { t: "pick", by: picker, ids: s.pickable.slice(0, 3) }, { now: t });
  const k = s.cands[0];
  for (const v of votersOf(s)) s = must(s, { t: "vote", by: v, choices: [v === k ? s.cands[1] : k] }, { now: t });
  assert.equal(s.knife, k);
  // p1 gives p2 a Plus-One, p2 makes p3 Fashionably Late, p3 crashes the Knife in.
  const others = s.players.map((p) => p.id);
  const give = (from, to) => (s = must(s, { t: "give", by: from, to }, { now: t }));
  give("p1", "p2");
  give("p2", "p3");
  give("p3", k === "p3" ? "p4" : k);
  const crashed = k === "p3" ? "p4" : k;
  t = s.cutAt;
  const victim = cuttable(s).find((id) => !["p1", "p2", "p3", crashed].includes(id));
  s = must(s, { t: "cut", by: k, target: victim }, { now: t });
  s = must(s, { t: "next", by: victim }, { now: t });
  assert.equal(s.phase, "pick");
  assert.ok(!s.pickable.includes(crashed));
  const picks = s.pickable.slice(0, 3);
  s = must(s, { t: "pick", by: victim, ids: picks }, { now: t });
  assert.ok(s.cands.includes(crashed), "the Party Crasher is up, even as last round's Knife");
  assert.equal(s.cands.length, 4);
  assert.equal(votesNeeded(s, "p2"), 2);
  assert.deepEqual(s.cur.late, ["p3"]);
  mustFail(s, { t: "vote", by: "p2", choices: [s.cands.find((c) => c !== "p2")] }); // needs two
  const pickFor = (v) => s.cands.find((c) => c !== v);
  for (const v of votersOf(s)) {
    if (v === "p3") continue;
    s = must(s, { t: "vote", by: v, choices: Array(votesNeeded(s, v)).fill(pickFor(v)) }, { now: t });
  }
  assert.equal(s.phase, "late");
  s = must(s, { t: "vote", by: "p3", choices: [pickFor("p3")] }, { now: t });
  assert.equal(s.phase === "suckup" || s.phase === "tie", true);
  const rec = s.receipts.at(-1);
  assert.equal(rec.votes.filter((x) => x.v === "p2").length, 2, "both of p2's votes are on the Receipts");
  // Nothing carries past that vote.
  assert.deepEqual(s.pend, { plus: {}, late: [], crash: [] });
});

test("a Favor about the vote is lost if its holder doesn't vote next, kept if the Flip makes them a voter", () => {
  let s = setFavors(must(lobby(5), { t: "start", by: "host" }, { now: 0, rand: rng(2) }), ["plus", "plus", "plus", "plus", "plus"]);
  let t = 0;
  // Round 1: give the Plus-One to someone who is then cut. Five players flip at
  // two dead, so round 2 is still before the Flip: that Plus-One is lost.
  s = must(s, { t: "pick", by: s.picker, ids: s.pickable.slice(0, 3) }, { now: t });
  const k = s.cands[0];
  for (const v of votersOf(s)) s = must(s, { t: "vote", by: v, choices: [v === k ? s.cands[1] : k] }, { now: t });
  const victim = cuttable(s)[0];
  const giver = inPlayers(s).find((p) => p.id !== victim).id;
  s = must(s, { t: "give", by: giver, to: victim }, { now: t });
  t = s.cutAt;
  s = must(s, { t: "cut", by: k, target: victim }, { now: t });
  s = must(s, { t: "next", by: victim }, { now: t });
  if (s.phase === "pick") s = must(s, { t: "pick", by: victim, ids: s.pickable.slice(0, 3) }, { now: t });
  assert.equal(s.flipped, false);
  assert.deepEqual(s.cur.plus, {}, "dead before the Flip: the extra vote is lost");
  // Round 2: the cut brings the Flip. A Plus-One given to this round's victim works in round 3.
  const k2 = s.cands[0];
  for (const v of votersOf(s)) s = must(s, { t: "vote", by: v, choices: [v === k2 ? s.cands[1] : k2] }, { now: t });
  if (s.phase === "tie") s = must(s, { t: "tie", by: victim, id: s.tie.ids[0] }, { now: t });
  const victim2 = cuttable(s)[0];
  const giver2 = inPlayers(s).find((p) => p.id !== victim2).id;
  s = must(s, { t: "give", by: giver2, to: victim2 }, { now: t });
  t = s.cutAt;
  s = must(s, { t: "cut", by: s.knife, target: victim2 }, { now: t });
  s = must(s, { t: "next", by: victim }, { now: t });
  assert.equal(s.phase, "flip");
  s = must(s, { t: "flipDone", by: victim }, { now: t });
  assert.equal(s.flipped, true);
  assert.deepEqual(s.cur.plus, { [victim2]: 1 }, "cut in the round that brings the Flip: they vote next, so it works");
});

test("Designated Driver and Shield: the Knife always cuts", () => {
  let s = setFavors(must(lobby(8), { t: "start", by: "host" }, { now: 0, rand: rng(4) }), ["dd"]);
  let t = 0;
  // Run down to four players so protections can cover everyone.
  s = playOut(s, rng(5), { stopWhen: (x) => x.phase === "suckup" && inPlayers(x).length === 4, give: false });
  // Make sure there is a Shield, whatever the random votes did.
  s.shield = s.shield ?? inPlayers(s).find((p) => p.id !== s.knife).id;
  s.prot = [];
  const others = inPlayers(s)
    .map((p) => p.id)
    .filter((id) => id !== s.knife && id !== s.shield);
  t = s.clock.endsAt - 5000;
  // Both unprotected players get a Designated Driver.
  const givers = inPlayers(s).filter((p) => !p.ddSpent);
  assert.ok(givers.length >= 2);
  let g = givers.find((p) => p.id !== others[0]);
  s = must(s, { t: "give", by: g.id, to: others[0] }, { now: t });
  g = inPlayers(s).find((p) => !p.ddSpent && !p.gave && p.id !== others[1]);
  s = must(s, { t: "give", by: g.id, to: others[1] }, { now: t });
  assert.deepEqual(s.prot, [others[0], others[1]]);
  assert.deepEqual(cuttable(s), [others[1]], "the newest protection fails first");
});

test("Smoke Break pushes the cut back 20 seconds; a stalling Knife hands the cut to whoever runs the round", () => {
  let s = setFavors(must(lobby(6), { t: "start", by: "host" }, { now: 0, rand: rng(8) }), ["smoke"]);
  let t = 0;
  s = must(s, { t: "pick", by: s.picker, ids: s.pickable.slice(0, 3) }, { now: t });
  const k = s.cands[0];
  for (const v of votersOf(s)) s = must(s, { t: "vote", by: v, choices: [v === k ? s.cands[1] : k] }, { now: t });
  const end = s.clock.endsAt;
  const giver = inPlayers(s).find((p) => p.id !== k).id;
  mustFail(s, { t: "give", by: giver, to: k }, { now: t }); // not the Knife
  const to = inPlayers(s).find((p) => p.id !== k && p.id !== giver).id;
  s = must(s, { t: "give", by: giver, to }, { now: t });
  assert.equal(s.cutAt, end + CLOCK.smoke * 1000);
  mustFail(s, { t: "give", by: to, to: giver }, { now: end + 1 }); // the clock ran out
  mustFail(s, { t: "cut", by: k, target: cuttable(s)[0] }, { now: end + 1000 });
  const runner = runnerId(s);
  mustFail(s, { t: "cut", by: runner, target: cuttable(s)[0] }, { now: s.cutAt + 5000 }); // not stalled yet
  s = must(s, { t: "cut", by: runner, target: cuttable(s).find((x) => x !== runner) ?? cuttable(s)[0] }, { now: s.cutAt + 10_000 });
  assert.equal(s.lastCut.how, "stall");
  assert.equal(s.lastKnife, k, "it still counts as the Knife's own cut");
});

test("a Favor the receiver can't use is lost and still counts as given", () => {
  let s = setFavors(must(lobby(6), { t: "start", by: "host" }, { now: 0, rand: rng(41) }), ["crash", "dd", "shot"]);
  s = playOut(s, rng(42), { stopWhen: (x) => x.phase === "suckup" && x.round === 2, give: false });
  const t = s.clock.endsAt - 1000;
  const dead = s.dead[0];
  for (const p of inPlayers(s)) s = must(s, { t: "give", by: p.id, to: dead }, { now: t });
  assert.ok(s.gifts.every((g) => g.wasted));
  assert.deepEqual(s.pend.crash, []);
  assert.deepEqual(s.prot, []);
  assert.deepEqual(s.peeks, {});
  assert.ok(inPlayers(s).every((p) => p.gave));
});

test("Screenshot: one round, private, before the Flip only", () => {
  let s = setFavors(must(lobby(6), { t: "start", by: "host" }, { now: 0, rand: rng(21) }), ["shot"]);
  let t = 0;
  s = must(s, { t: "pick", by: s.picker, ids: s.pickable.slice(0, 3) }, { now: t });
  const k = s.cands[0];
  for (const v of votersOf(s)) s = must(s, { t: "vote", by: v, choices: [v === k ? s.cands[1] : k] }, { now: t });
  const [a, b] = inPlayers(s).map((p) => p.id);
  s = must(s, { t: "give", by: a, to: b }, { now: t });
  assert.equal(publicView(s, t).peekers[b], 1);
  assert.deepEqual(privateView(s, b).peek.rounds, []);
  mustFail(s, { t: "peek", by: a, round: 1 });
  mustFail(s, { t: "peek", by: b, round: 2 });
  s = must(s, { t: "peek", by: b, round: 1 }, { now: t });
  const seen = privateView(s, b).peek.rounds;
  assert.equal(seen.length, 1);
  assert.equal(seen[0].votes.length, 6);
  mustFail(s, { t: "peek", by: b, round: 1 });
  assert.equal(privateView(s, a).peek, null);
  assert.ok(!JSON.stringify(publicView(s, t)).includes('"votes"'), "no vote leaks into what everyone sees");
});

test("nothing secret is in the public view before the Flip", () => {
  for (const n of [5, 7, 9]) {
    let s = must(lobby(n), { t: "start", by: "host" }, { now: 0, rand: rng(n * 13) });
    playOut(s, rng(n * 7), {
      each: (x, t) => {
        const pub = publicView(x, t);
        if (!x.flipped && x.phase !== "flip" && x.phase !== "done" && x.phase !== "lastcall") {
          assert.deepEqual(pub.receipts, []);
          assert.equal(pub.votes, undefined);
        }
        for (const p of x.players) {
          const pv = privateView(x, p.id);
          if (p.alive && !x.peeks[p.id]) assert.equal(pv.receipts, null);
        }
      },
    });
  }
});

// Plays a whole game with random legal moves and checks the rules hold.
function playOut(s, rand, o = {}) {
  let t = s.startedAt ?? 0;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  for (let guard = 0; guard < 2000; guard++) {
    if (o.each) o.each(s, t);
    if (o.stopAt && s.phase === o.stopAt) return s;
    if (o.stopWhen && o.stopWhen(s)) return s;
    const run = runnerId(s);
    switch (s.phase) {
      case "pick": {
        assert.ok(s.pickable.length > 3);
        if (rand() < 0.2) s = must(s, { t: "pickLot", by: run }, { now: t, rand });
        else {
          const ids = [...s.pickable].sort(() => rand() - 0.5).slice(0, 3);
          s = must(s, { t: "pick", by: run, ids }, { now: t, rand });
        }
        break;
      }
      case "vote":
      case "late": {
        const voters = votersOf(s).filter((v) => !s.votes[v] && (s.phase === "late") === s.cur.late.includes(v));
        if (!voters.length || rand() < 0.1) {
          s = must(s, { t: "closeVote", by: run }, { now: t, rand });
          break;
        }
        const v = pick(voters);
        const ok = [null, ...s.cands.filter((c) => c !== v)];
        s = must(s, { t: "vote", by: v, choices: Array.from({ length: votesNeeded(s, v) }, () => pick(ok)) }, { now: t, rand });
        break;
      }
      case "tie":
        s = must(s, rand() < 0.5 ? { t: "tieLots", by: run } : { t: "tie", by: run, id: pick(s.tie.ids) }, { now: t, rand });
        break;
      case "suckup": {
        assert.ok(s.knife && P(s, s.knife).alive);
        assert.ok(!s.shield || (P(s, s.shield).alive && s.shield !== s.knife));
        if (o.give !== false && t < s.clock.endsAt) {
          for (const p of inPlayers(s)) {
            if (rand() < 0.6) {
              const to = pick(s.players.filter((q) => q.id !== p.id)).id;
              const r = apply(s, { t: "give", by: p.id, to }, { now: t, rand });
              if (!r.error) s = r.state;
            }
          }
          for (const [id, k] of Object.entries(s.peeks)) if (k.left) s = must(s, { t: "peek", by: id, round: pick(s.receipts).round }, { now: t });
        }
        t = s.cutAt;
        const can = cuttable(s);
        assert.ok(can.length >= 1, "the Knife always has someone to cut");
        assert.ok(!can.includes(s.knife));
        s = must(s, { t: "cut", by: s.knife, target: pick(can) }, { now: t, rand });
        break;
      }
      case "beef": {
        if (rand() < 0.15) s = must(s, { t: "hard", by: run, id: pick(s.players).id, on: true }, { now: t });
        const before = { dead: s.dead.length, flipped: s.flipped };
        s = must(s, { t: "next", by: run }, { now: t, rand });
        const n = s.players.length;
        if (!before.flipped && before.dead >= flipPoint(n) && inPlayers(s).length > 2) assert.equal(s.phase, "flip");
        break;
      }
      case "flip":
        if (s.flip.idx < s.flip.total) s = must(s, { t: "flipNext", by: run, all: rand() < 0.3 }, { now: t });
        else s = must(s, { t: "flipDone", by: run }, { now: t, rand });
        break;
      case "lastcall": {
        assert.equal(inPlayers(s).length, 2);
        if (s.lc.step === "vote") {
          const j = jurors(s).filter((x) => !s.lc.votes[x]);
          if (j.length && rand() < 0.9) s = must(s, { t: "lcVote", by: pick(j), c: pick(s.lc.order) }, { now: t, rand });
          else s = must(s, { t: "lcNext", by: run }, { now: t, rand });
        } else s = must(s, { t: "lcNext", by: run }, { now: t, rand });
        break;
      }
      case "done":
        return s;
      default:
        assert.fail(`stuck in ${s.phase}`);
    }
    t += 1000;
  }
  assert.fail("the game never ended");
}

test("random full games at every table size end with one winner", () => {
  for (const n of [5, 6, 7, 8, 9, 10]) {
    for (let g = 0; g < 60; g++) {
      const rand = rng(n * 1000 + g);
      let s = must(lobby(n), { t: "start", by: "host" }, { now: 0, rand });
      s = playOut(s, rand);
      assert.equal(s.phase, "done");
      assert.ok(s.lc.order.includes(s.winner));
      assert.equal(inPlayers(s).length, 2);
      assert.equal(s.dead.length, n - 2);
      assert.equal(s.flipped, true);
      // Rounds: one cut each, n - 2 cuts.
      assert.equal(s.round, n - 2);
      // Every vote is on the Receipts and nobody ever voted for themself.
      for (const r of s.receipts) for (const { v, c } of r.votes) assert.notEqual(v, c);
      // The Flip came at the right time: the first votes cast by the dead.
      const firstDeadVote = s.receipts.find((r) => r.round !== "lastcall" && r.votes.some(({ v }) => s.dead.indexOf(v) !== -1 && s.dead.indexOf(v) < r.round - 1));
      const before = n - 2 - (n - flipPoint(n) - 2); // rounds before the Flip
      assert.equal(before, flipPoint(n));
      if (firstDeadVote) assert.equal(firstDeadVote.round, flipPoint(n) + 1);
      assert.ok(gameLog(s).length > 100);
    }
  }
});

test("moving a seat to a new phone keeps everything", () => {
  let s = must(lobby(6), { t: "start", by: "host" }, { now: 0, rand: rng(31) });
  s = playOut(s, rng(32), { stopWhen: (x) => x.phase === "beef" && x.round === 2 });
  const p = s.players.find((q) => !q.alive);
  const before = JSON.stringify(s).split(p.id).length;
  s = must(s, { t: "rebind", by: "host", id: p.id, newId: "newphone", pub: { x: 1 } });
  assert.equal(JSON.stringify(s).includes(`"${p.id}"`), false);
  assert.equal(JSON.stringify(s).split("newphone").length, before);
  s = playOut(s, rng(33));
  assert.equal(s.phase, "done");
});
