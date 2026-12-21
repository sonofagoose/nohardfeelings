// The game, as a pure state machine. No DOM, no network, no clock of its own:
// every change is apply(state, action, { now, rand }) -> { state } or { error }.
// The phone that hosts the party runs this; everyone else sees publicView()
// and, where the rules let them, privateView().
//
// What the app does and does not do:
//   - It is the ballot box, the Receipts and the clock, and it deals the Favors.
//   - Knife, Shield, Pinkies and all the talking stay on the table.
//   - Ties and Pinky rulings are settled by hands; whoever runs the round taps
//     the result in.

import { FAVORS, FAVOR_ORDER, CLOCK, LIMITS, flipPoint } from "./names.js";

const S = 1000;
const uniq = (a) => [...new Set(a)];

export function newGame(code, now = Date.now()) {
  return {
    v: 1,
    code,
    born: now,
    seq: 0,
    phase: "lobby",
    round: 0,
    opts: { courtCap: 0, qClock: 0 },
    players: [],
    dead: [],
    mc: null,
    picker: null,
    flipped: false,
    knife: null,
    shield: null,
    lastKnife: null,
    cands: [],
    crashers: [],
    pickable: [],
    pend: { plus: {}, late: [], crash: [] },
    cur: { plus: {}, late: [] },
    votes: {},
    tally: null,
    tie: null,
    prot: [],
    smoke: [],
    gifts: [],
    peeks: {},
    clock: null,
    cutAt: null,
    lastCut: null,
    receipts: [],
    hard: [],
    flip: null,
    lc: null,
    winner: null,
    again: {},
    events: [],
    startedAt: null,
    endedAt: null,
  };
}

// ---------- helpers ----------

export const P = (s, id) => s.players.find((p) => p.id === id);
export const nm = (s, id) => P(s, id)?.name ?? "?";
export const inPlayers = (s) => s.players.filter((p) => p.alive);
export const runnerId = (s) => s.mc ?? s.picker;
export const jurors = (s) => s.dead.filter((id) => !P(s, id).gone);
export const votersOf = (s) => (s.flipped ? jurors(s) : inPlayers(s).map((p) => p.id));
export const votesNeeded = (s, id) => 1 + (s.cur.plus[id] || 0);

export function courtSeconds(s) {
  const raw = CLOCK.suckupEach * inPlayers(s).length;
  return s.opts.courtCap > 0 ? Math.min(raw, s.opts.courtCap) : raw;
}

// Who the Knife may cut. If the Shield and Designated Drivers leave nobody,
// the newest protection fails first and the Shield fails last.
export function cuttable(s) {
  const base = inPlayers(s)
    .map((p) => p.id)
    .filter((id) => id !== s.knife);
  const prot = [...s.prot];
  let shield = s.shield;
  for (;;) {
    const ok = base.filter((id) => id !== shield && !prot.includes(id));
    if (ok.length || (!prot.length && !shield)) return ok;
    if (prot.length) prot.pop();
    else shield = null;
  }
}

function clock(now, seconds, kind) {
  return { kind, dur: seconds * S, endsAt: now + seconds * S };
}

function ev(s, now, kind, text) {
  s.events.push({ i: s.events.length + 1, r: s.round, at: now, kind, text });
}

function shuffle(a, rand) {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const pickOne = (a, rand) => a[Math.floor(rand() * a.length)];

function tallyOf(s) {
  const t = {};
  for (const c of s.cands) t[c] = 0;
  for (const list of Object.values(s.votes)) for (const c of list) if (c != null && c in t) t[c]++;
  return t;
}

function currentReceipt(s) {
  return s.receipts.find((r) => r.round === s.round);
}

// ---------- round flow ----------

function startRound(s, now) {
  s.round++;
  for (const p of s.players) p.gave = false;
  s.prot = [];
  s.smoke = [];
  s.gifts = [];
  s.peeks = {};
  s.knife = null;
  s.shield = null;
  s.votes = {};
  s.tally = null;
  s.tie = null;
  s.cutAt = null;
  s.lastCut = null;
  // Party Crashers from the last Suck Up stand if they are still in.
  s.crashers = uniq(s.pend.crash).filter((id) => P(s, id).alive);
  s.pend.crash = [];
  const inIds = inPlayers(s).map((p) => p.id);
  if (s.flipped) {
    // After the Flip there is no Pick Three: everyone in stands, except the
    // last Knife (unless a Party Crasher put them up).
    s.pickable = [];
    s.cands = inIds.filter((id) => id !== s.lastKnife || s.crashers.includes(id));
    beginVote(s, now);
    return;
  }
  const can = inIds.filter((id) => id !== s.lastKnife && !(s.round === 1 && id === s.picker));
  s.pickable = can.filter((id) => !s.crashers.includes(id));
  if (s.pickable.length <= 3) {
    s.cands = uniq([...s.pickable, ...s.crashers]);
    ev(s, now, "pick", `Only ${s.pickable.length} can be picked, so all of them are up for the Knife.`);
    beginVote(s, now);
  } else {
    s.cands = [];
    s.phase = "pick";
    s.clock = clock(now, CLOCK.pick, "pick");
  }
}

function beginVote(s, now) {
  const voters = votersOf(s);
  s.cur = { plus: {}, late: [] };
  // A Favor about the vote works only if its holder votes in this one.
  for (const [id, n] of Object.entries(s.pend.plus)) if (voters.includes(id)) s.cur.plus[id] = n;
  s.cur.late = uniq(s.pend.late).filter((id) => voters.includes(id));
  s.pend.plus = {};
  s.pend.late = [];
  s.votes = {};
  s.tally = null;
  s.tie = null;
  s.phase = "vote";
  s.clock = clock(now, CLOCK.vote, "vote");
  if (!voters.some((v) => !s.cur.late.includes(v))) closeMain(s, now);
}

function fillBlanks(s, ids) {
  for (const v of ids) if (!s.votes[v]) s.votes[v] = Array(votesNeeded(s, v)).fill(null);
}

function closeMain(s, now) {
  const voters = votersOf(s);
  const main = voters.filter((v) => !s.cur.late.includes(v));
  fillBlanks(s, main);
  if (s.cur.late.some((v) => !s.votes[v])) {
    s.tally = tallyOf(s);
    s.phase = "late";
    s.clock = clock(now, CLOCK.late, "late");
  } else {
    finishCount(s, now);
  }
}

function finishCount(s, now) {
  const voters = votersOf(s);
  fillBlanks(s, voters);
  s.tally = tallyOf(s);
  const rec = { round: s.round, cands: [...s.cands], votes: [], late: [...s.cur.late] };
  for (const v of voters) for (const c of s.votes[v]) rec.votes.push({ v, c });
  s.receipts.push(rec);
  const max = Math.max(...s.cands.map((c) => s.tally[c]));
  const top = s.cands.filter((c) => s.tally[c] === max);
  if (top.length > 1) {
    s.phase = "tie";
    s.tie = { ids: top };
    s.clock = null;
    ev(s, now, "tie", `Tie for the Knife: ${top.map((id) => nm(s, id)).join(" and ")}.`);
  } else {
    setKnife(s, top[0], now);
  }
}

function setKnife(s, id, now) {
  s.knife = id;
  s.tie = null;
  const others = s.cands.filter((c) => c !== id);
  const best = Math.max(-1, ...others.map((c) => s.tally[c]));
  const bests = others.filter((c) => s.tally[c] === best);
  // The Shield: next most votes, alone in that place, at least one vote, and
  // more than three still in.
  s.shield = best >= 1 && bests.length === 1 && inPlayers(s).length > 3 ? bests[0] : null;
  const rec = currentReceipt(s);
  rec.knife = id;
  rec.shield = s.shield;
  s.phase = "suckup";
  s.clock = clock(now, courtSeconds(s), "suckup");
  s.cutAt = s.clock.endsAt;
  ev(
    s,
    now,
    "knife",
    `${nm(s, id)} has the Knife.` + (s.shield ? ` ${nm(s, s.shield)} has the Shield.` : " No Shield this round.")
  );
}

function doCut(s, target, now, how) {
  const t = P(s, target);
  t.alive = false;
  s.dead.push(target);
  const first = !s.mc;
  if (first) s.mc = target;
  const rec = currentReceipt(s);
  if (rec) rec.cut = target;
  s.lastKnife = s.knife;
  s.lastCut = { target, knife: s.knife, how: how || "knife", firstDead: first };
  s.phase = "beef";
  s.clock = clock(now, CLOCK.beef, "beef");
  ev(s, now, "cut", `${nm(s, s.knife)} cut ${t.name}.` + (first ? ` ${t.name} is the MC now.` : ""));
}

function startLastCall(s, now) {
  const fin = inPlayers(s).map((p) => p.id);
  const first = fin.includes(s.lastKnife) ? s.lastKnife : fin[0];
  s.phase = "lastcall";
  s.lc = { step: "speech", i: 0, order: [first, fin.find((x) => x !== first)], votes: {}, rev: null, shown: 0, bonus: null, totals: null };
  s.clock = clock(now, CLOCK.speech, "speech");
  s.pend = { plus: {}, late: [], crash: [] }; // no Favor carries into Last Call
  s.knife = null;
  s.shield = null;
  ev(s, now, "lastcall", `Last Call: ${fin.map((id) => nm(s, id)).join(" and ")}.`);
}

function crown(s, now, rand) {
  const lc = s.lc;
  const [a, b] = lc.order;
  const totals = { [a]: 0, [b]: 0 };
  for (const c of Object.values(lc.votes)) if (c in totals) totals[c]++;
  // A broken Pinky is a hard feeling: one more vote for the other one.
  const bonus = { [a]: s.hard.includes(b) ? 1 : 0, [b]: s.hard.includes(a) ? 1 : 0 };
  totals[a] += bonus[a];
  totals[b] += bonus[b];
  let winner = null;
  let tiebreak = null;
  if (totals[a] !== totals[b]) winner = totals[a] > totals[b] ? a : b;
  else {
    // A tie goes to the MC's vote, then to the earliest dead who voted.
    const decider = jurors(s).find((j) => lc.votes[j]);
    if (decider) {
      winner = lc.votes[decider];
      tiebreak = decider;
    } else {
      winner = pickOne([a, b], rand);
      tiebreak = "lots";
    }
  }
  lc.bonus = bonus;
  lc.totals = totals;
  lc.tiebreak = tiebreak;
  lc.step = "crown";
  s.winner = winner;
  s.phase = "done";
  s.clock = null;
  s.endedAt = now;
  const rec = { round: "lastcall", cands: [a, b], votes: jurors(s).map((v) => ({ v, c: lc.votes[v] ?? null })) };
  s.receipts.push(rec);
  ev(s, now, "crown", `${nm(s, winner)} wins. ${totals[winner]} to ${totals[winner === a ? b : a]}.`);
}

// ---------- actions ----------

export function apply(prev, a, ctx = {}) {
  const s = structuredClone(prev);
  const now = ctx.now ?? Date.now();
  const rand = ctx.rand ?? Math.random;
  const by = a.by;
  const isHost = by === "host";
  const isRunner = isHost || (by != null && by === runnerId(s));
  const err = run();
  if (err) return { error: err };
  s.seq++;
  return { state: s };

  function run() {
    switch (a.t) {
      // ----- lobby -----
      case "addPlayer": {
        if (s.phase !== "lobby") return "The party already started.";
        if (s.players.length >= LIMITS.max) return `The table is full at ${LIMITS.max}.`;
        if (!a.id || P(s, a.id)) return "Already in.";
        let name = String(a.name || "").trim().replace(/\s+/g, " ").slice(0, 14);
        if (!name) return "Type a name.";
        const taken = (n) => s.players.some((p) => p.name.toLowerCase() === n.toLowerCase());
        if (taken(name)) {
          let k = 2;
          while (taken(`${name} ${k}`)) k++;
          name = `${name} ${k}`;
        }
        s.players.push({ id: a.id, n: s.players.length + 1, name, alive: true, gone: false, favor: null, ddSpent: false, gave: false, local: !!a.local, pub: a.pub || null });
        return;
      }
      case "removePlayer": {
        if (s.phase !== "lobby" || !isHost) return "Not now.";
        s.players = s.players.filter((p) => p.id !== a.id);
        s.players.forEach((p, i) => (p.n = i + 1));
        return;
      }
      case "opt": {
        if (s.phase !== "lobby" || !isHost) return "Not now.";
        if ([0, 150, 180].includes(a.courtCap)) s.opts.courtCap = a.courtCap;
        if ([0, 240, 300].includes(a.qClock)) s.opts.qClock = a.qClock;
        return;
      }
      case "rebind": {
        // A player moves to a new phone: same seat, new id and key.
        if (!isHost) return "Only the host can do that.";
        const p = P(s, a.id);
        if (!p || P(s, a.newId)) return "Can't move that seat.";
        const swap = (x) => (x === a.id ? a.newId : x);
        const swapKeys = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [swap(k), v]));
        p.id = a.newId;
        p.pub = a.pub || null;
        p.local = !!a.local;
        for (const k of ["mc", "picker", "knife", "shield", "lastKnife", "winner"]) s[k] = swap(s[k]);
        for (const k of ["dead", "cands", "crashers", "pickable", "prot", "smoke", "hard"]) s[k] = s[k].map(swap);
        s.pend = { plus: swapKeys(s.pend.plus), late: s.pend.late.map(swap), crash: s.pend.crash.map(swap) };
        s.cur = { plus: swapKeys(s.cur.plus), late: s.cur.late.map(swap) };
        s.votes = Object.fromEntries(Object.entries(s.votes).map(([k, v]) => [swap(k), v.map(swap)]));
        if (s.tally) s.tally = swapKeys(s.tally);
        if (s.tie) s.tie.ids = s.tie.ids.map(swap);
        s.peeks = swapKeys(s.peeks);
        s.again = swapKeys(s.again);
        s.gifts = s.gifts.map((g) => ({ ...g, from: swap(g.from), to: swap(g.to) }));
        if (s.lastCut) {
          s.lastCut.target = swap(s.lastCut.target);
          s.lastCut.knife = swap(s.lastCut.knife);
        }
        for (const r of s.receipts) {
          r.cands = r.cands.map(swap);
          r.votes = r.votes.map(({ v, c }) => ({ v: swap(v), c: swap(c) }));
          if (r.late) r.late = r.late.map(swap);
          for (const k of ["knife", "shield", "cut"]) if (r[k]) r[k] = swap(r[k]);
        }
        if (s.lc) {
          s.lc.order = s.lc.order.map(swap);
          s.lc.votes = Object.fromEntries(Object.entries(s.lc.votes).map(([k, v]) => [swap(k), swap(v)]));
          if (s.lc.rev) s.lc.rev = s.lc.rev.map(swap);
          for (const k of ["bonus", "totals"]) if (s.lc[k]) s.lc[k] = swapKeys(s.lc[k]);
          if (s.lc.tiebreak) s.lc.tiebreak = swap(s.lc.tiebreak);
        }
        return;
      }
      case "start": {
        if (s.phase !== "lobby" || !isHost) return "Not now.";
        const n = s.players.length;
        if (n < LIMITS.min) return `You need at least ${LIMITS.min} players.`;
        // Deal the Favors: one each from the seven; with eight or more, the
        // extra players get Favors from a second set of the same seven.
        const deck = [...shuffle(FAVOR_ORDER, rand), ...shuffle(FAVOR_ORDER, rand)].slice(0, Math.max(n, 7));
        const dealt = shuffle(n <= 7 ? deck.slice(0, 7) : deck, rand).slice(0, n);
        s.players.forEach((p, i) => (p.favor = dealt[i]));
        s.picker = pickOne(s.players, rand).id;
        s.startedAt = now;
        ev(s, now, "start", `${nm(s, s.picker)} picks first.`);
        startRound(s, now);
        return;
      }

      // ----- 1. Pick Three -----
      case "pick":
      case "pickLot": {
        if (s.phase !== "pick") return "Not now.";
        if (!isRunner) return "Only whoever runs the round picks.";
        let ids = uniq(a.ids || []).filter((id) => s.pickable.includes(id));
        if (a.t === "pick") {
          if (ids.length !== 3) return "Pick exactly three.";
        } else {
          // Time ran out: the missing names are drawn by lot.
          const rest = shuffle(
            s.pickable.filter((id) => !ids.includes(id)),
            rand
          );
          ids = [...ids.slice(0, 3), ...rest].slice(0, 3);
          ev(s, now, "pick", "Time ran out, so the missing names were drawn by lot.");
        }
        s.cands = uniq([...ids, ...s.crashers]);
        ev(s, now, "pick", `Up for the Knife: ${s.cands.map((id) => nm(s, id)).join(", ")}.`);
        beginVote(s, now);
        return;
      }

      // ----- 2. Vote -----
      case "vote": {
        if (s.phase !== "vote" && s.phase !== "late") return "The vote is closed.";
        if (!votersOf(s).includes(by)) return "You don't vote this round.";
        const late = s.cur.late.includes(by);
        if (s.phase === "vote" && late) return "You vote last, after the count.";
        if (s.phase === "late" && !late) return "The vote is closed.";
        if (s.votes[by]) return "Your vote is already in.";
        const ch = a.choices;
        if (!Array.isArray(ch) || ch.length !== votesNeeded(s, by)) return "Wrong number of votes.";
        for (const c of ch) {
          if (c == null) continue;
          if (!s.cands.includes(c)) return "They aren't up for the Knife.";
          if (c === by) return "You can't vote for yourself.";
        }
        s.votes[by] = [...ch];
        const voters = votersOf(s);
        if (s.phase === "vote") {
          if (voters.filter((v) => !s.cur.late.includes(v)).every((v) => s.votes[v])) closeMain(s, now);
        } else if (s.cur.late.every((v) => s.votes[v])) finishCount(s, now);
        return;
      }
      case "closeVote": {
        if (!isRunner) return "Only whoever runs the round closes the vote.";
        if (s.phase === "vote") closeMain(s, now);
        else if (s.phase === "late") finishCount(s, now);
        else return "Not now.";
        return;
      }
      case "tie":
      case "tieLots": {
        if (s.phase !== "tie") return "Not now.";
        if (!isRunner) return "Only whoever runs the round taps the result in.";
        const id = a.t === "tieLots" ? pickOne(s.tie.ids, rand) : a.id;
        if (!s.tie.ids.includes(id)) return "They aren't in the tie.";
        ev(s, now, "tie", a.t === "tieLots" ? `The tie was settled by lot: ${nm(s, id)}.` : `The tie went to ${nm(s, id)}.`);
        setKnife(s, id, now);
        return;
      }

      // ----- 3. Suck Up -----
      case "give": {
        if (s.phase !== "suckup") return "Favors are given during Suck Up.";
        if (now >= s.clock.endsAt) return "The clock ran out.";
        const p = P(s, by);
        if (!p || !p.alive) return "Only players still in can give a Favor.";
        if (p.gave) return "You already gave your Favor this round.";
        const f = p.favor;
        if (f === "dd" && p.ddSpent) return "Designated Driver works once a game.";
        if (f === "shot" && s.flipped) return "The Receipts are already out.";
        const t = P(s, a.to);
        if (!t || t.id === by) return "You can't do yourself a favor.";
        const rule = FAVORS[f].to;
        if (rule === "notknife" && t.id === s.knife) return "Not the Knife.";
        // A Favor its receiver can't use is lost, and still counts as given.
        const wasted = rule === "in" && !t.alive;
        if (!wasted) {
          if (f === "plus") s.pend.plus[t.id] = (s.pend.plus[t.id] || 0) + 1;
          else if (f === "late") s.pend.late.push(t.id);
          else if (f === "crash") s.pend.crash.push(t.id);
          else if (f === "dd") s.prot.push(t.id);
          else if (f === "smoke") {
            s.smoke.push(t.id);
            s.cutAt += CLOCK.smoke * S;
          } else if (f === "shot") {
            const k = s.peeks[t.id] || { left: 0, rounds: [] };
            k.left++;
            s.peeks[t.id] = k;
          }
        }
        if (f === "dd") p.ddSpent = true;
        p.gave = true;
        s.gifts.push({ from: p.id, to: t.id, f, wasted, refused: false });
        ev(s, now, "favor", `${p.name} gave ${t.name} the ${FAVORS[f].name}.` + (wasted ? " It's wasted on the dead." : ""));
        return;
      }
      case "refuse": {
        // The receiver may say no (or whoever runs the round takes it back):
        // a refused Favor has not been given.
        if (s.phase !== "suckup") return "Not now.";
        const g = s.gifts[a.i];
        if (!g || g.refused) return "Nothing to refuse.";
        if (by !== g.to && !isRunner) return "Only the one who got it can refuse it.";
        if (!g.wasted) {
          if (g.f === "plus") {
            if (!s.pend.plus[g.to]) return "Too late.";
            if (--s.pend.plus[g.to] === 0) delete s.pend.plus[g.to];
          } else if (g.f === "late" || g.f === "crash") {
            const list = s.pend[g.f];
            const at = list.lastIndexOf(g.to);
            if (at < 0) return "Too late.";
            list.splice(at, 1);
          } else if (g.f === "dd") {
            const at = s.prot.lastIndexOf(g.to);
            if (at >= 0) s.prot.splice(at, 1);
          } else if (g.f === "smoke") {
            if (now >= s.clock.endsAt) return "Too late.";
            const at = s.smoke.lastIndexOf(g.to);
            if (at >= 0) s.smoke.splice(at, 1);
            s.cutAt -= CLOCK.smoke * S;
          } else if (g.f === "shot") {
            const k = s.peeks[g.to];
            if (!k || k.left < 1) return "Too late: it was already used.";
            k.left--;
          }
        }
        g.refused = true;
        const giver = P(s, g.from);
        giver.gave = false;
        if (g.f === "dd") giver.ddSpent = false;
        ev(s, now, "favor", `${nm(s, g.to)} turned down the ${FAVORS[g.f].name}. ${giver.name} still has it.`);
        return;
      }
      case "peek": {
        const k = s.peeks[by];
        if (!k || k.left < 1) return "You have no Screenshot.";
        if (!s.receipts.some((r) => r.round === a.round) || k.rounds.includes(a.round)) return "Pick another round.";
        k.rounds.push(a.round);
        k.left--;
        return;
      }

      // ----- 4. Cut -----
      case "cut":
      case "cutLots": {
        if (s.phase !== "suckup") return "Not now.";
        if (now < s.cutAt - 1500) return "The clock is still running.";
        const stalled = now >= s.cutAt + CLOCK.stall * S;
        if (a.t === "cutLots") {
          if (!isRunner || !(stalled || isHost)) return "Not yet.";
          doCut(s, pickOne(cuttable(s), rand), now, "lots");
          return;
        }
        if (by !== s.knife && !(isRunner && (stalled || isHost))) return "Only the Knife cuts.";
        if (!cuttable(s).includes(a.target)) return "The Knife can't cut them.";
        doCut(s, a.target, now, by === s.knife ? "knife" : "stall");
        return;
      }

      // ----- 5. Beef -----
      case "hard": {
        if (!isRunner) return "Only whoever runs the round records that.";
        if (!P(s, a.id)) return "Who?";
        s.hard = a.on ? uniq([...s.hard, a.id]) : s.hard.filter((x) => x !== a.id);
        if (a.on) ev(s, now, "hard", `${nm(s, a.id)} broke a Pinky. That's a hard feeling.`);
        return;
      }
      case "leave": {
        // Someone has to go home. Between rounds only.
        if (!isHost) return "Only the host can do that.";
        if (s.phase !== "beef") return "Wait for Beef, between rounds.";
        const p = P(s, a.id);
        if (!p || p.gone) return "Who?";
        p.gone = true;
        if (p.alive) {
          p.alive = false;
          s.dead.push(p.id);
        }
        s.mc = jurors(s)[0] ?? null;
        ev(s, now, "leave", `${p.name} left the party.`);
        return;
      }
      case "next": {
        if (s.phase !== "beef") return "Not now.";
        if (!isRunner) return "Only whoever runs the round moves it on.";
        const inN = inPlayers(s).length;
        if (inN <= 1) {
          s.winner = inPlayers(s)[0]?.id ?? null;
          s.phase = "done";
          s.clock = null;
          s.endedAt = now;
        } else if (inN === 2) startLastCall(s, now);
        else if (!s.flipped && s.dead.length >= flipPoint(s.players.length)) {
          s.phase = "flip";
          s.clock = null;
          s.knife = null;
          s.shield = null;
          s.flip = { idx: 0, total: s.receipts.reduce((n, r) => n + r.votes.length, 0) };
          ev(s, now, "flip", "The Flip. The Receipts come out.");
        } else startRound(s, now);
        return;
      }

      // ----- The Flip -----
      case "flipNext": {
        if (s.phase !== "flip" || !isRunner) return "Not now.";
        if (a.all) {
          // jump to the end of the round being read
          let acc = 0;
          for (const r of s.receipts) {
            acc += r.votes.length;
            if (acc > s.flip.idx) break;
          }
          s.flip.idx = Math.min(acc, s.flip.total);
        } else s.flip.idx = Math.min(s.flip.idx + 1, s.flip.total);
        return;
      }
      case "flipDone": {
        if (s.phase !== "flip" || !isRunner) return "Not now.";
        s.flipped = true;
        s.flip = null;
        ev(s, now, "flip", "The Afterparty votes from now on.");
        startRound(s, now);
        return;
      }

      // ----- Last Call -----
      case "lcNext": {
        if (s.phase !== "lastcall" || !isRunner) return "Not now.";
        const lc = s.lc;
        const js = jurors(s);
        if (lc.step === "speech") {
          if (lc.i === 0) {
            lc.i = 1;
            s.clock = clock(now, CLOCK.speech, "speech");
          } else {
            lc.step = "questions";
            lc.i = 0;
            // Either one question each with 30 seconds an answer, or (a host
            // setting) every question on one clock.
            s.clock = s.opts.qClock ? clock(now, s.opts.qClock, "questions") : clock(now, CLOCK.answer, "answer");
            if (!js.length) {
              lc.step = "vote";
              s.clock = null;
            }
          }
        } else if (lc.step === "questions") {
          lc.i = s.opts.qClock ? js.length : lc.i + 1;
          s.clock = clock(now, CLOCK.answer, "answer");
          if (lc.i >= js.length) {
            lc.step = "vote";
            lc.i = 0;
            s.clock = null;
          }
        } else if (lc.step === "vote") {
          closeLastCall(s, rand);
        } else if (lc.step === "reveal") {
          if (lc.shown < lc.rev.length) lc.shown++;
          else crown(s, now, rand);
        } else return "Not now.";
        return;
      }
      case "lcVote": {
        if (s.phase !== "lastcall" || s.lc.step !== "vote") return "Not now.";
        if (!jurors(s).includes(by)) return "Only the Afterparty votes at Last Call.";
        if (s.lc.votes[by]) return "Your vote is already in.";
        if (!s.lc.order.includes(a.c)) return "Pick one of the two.";
        s.lc.votes[by] = a.c;
        if (jurors(s).every((j) => s.lc.votes[j])) closeLastCall(s, rand);
        return;
      }

      // ----- after -----
      case "again": {
        if (s.phase !== "done") return "Not now.";
        if (!P(s, by)) return "Who?";
        s.again[by] = !!a.yes;
        return;
      }
      default:
        return "Unknown move.";
    }
  }
}

function closeLastCall(s, rand) {
  const lc = s.lc;
  // Read them out in a shuffled order, with the MC's vote last: it breaks ties.
  const cast = jurors(s).filter((j) => lc.votes[j]);
  const rest = shuffle(
    cast.filter((j) => j !== s.mc),
    rand
  );
  lc.rev = cast.includes(s.mc) ? [...rest, s.mc] : rest;
  lc.shown = 0;
  lc.step = "reveal";
  s.clock = null;
}

// ---------- what each phone may see ----------

export function publicView(s, now = Date.now()) {
  const voting = s.phase === "vote" || s.phase === "late";
  let receipts = [];
  if (s.flipped || s.phase === "done") receipts = s.receipts;
  else if (s.phase === "flip") {
    // The reading: only what has been read out so far.
    let left = s.flip.idx;
    for (const r of s.receipts) {
      if (left <= 0) break;
      receipts.push({ ...r, votes: r.votes.slice(0, left), partial: left < r.votes.length });
      left -= r.votes.length;
    }
  }
  if (s.phase === "lastcall") receipts = s.receipts; // flipped is always true by now
  let lc = null;
  if (s.lc) {
    const { votes, rev, ...rest } = s.lc;
    lc = { ...rest, voted: Object.keys(votes), cast: rev ? rev.length : null, read: rev ? rev.slice(0, s.lc.shown).map((v) => ({ v, c: votes[v] })) : [] };
  }
  return {
    v: s.v,
    code: s.code,
    born: s.born,
    seq: s.seq,
    now,
    phase: s.phase,
    round: s.round,
    opts: s.opts,
    players: s.players.map(({ id, n, name, alive, gone, favor, ddSpent, gave, local, pub }) => ({ id, n, name, alive, gone, favor, ddSpent, gave, local, pub })),
    dead: s.dead,
    mc: s.mc,
    picker: s.picker,
    runner: runnerId(s),
    flipped: s.flipped,
    flipAt: flipPoint(s.players.length),
    knife: s.knife,
    shield: s.shield,
    lastKnife: s.lastKnife,
    cands: s.cands,
    crashers: s.crashers,
    pickable: s.pickable,
    voters: voting ? votersOf(s) : [],
    extra: s.cur.plus,
    late: s.cur.late,
    voted: Object.keys(s.votes),
    tally: voting && s.phase === "vote" ? null : s.tally,
    tie: s.tie,
    prot: s.prot,
    smoke: s.smoke,
    gifts: s.gifts,
    peekers: Object.fromEntries(Object.entries(s.peeks).map(([k, v]) => [k, v.left])),
    pend: s.pend,
    clock: s.clock,
    cutAt: s.cutAt,
    cuttable: s.phase === "suckup" ? cuttable(s) : [],
    lastCut: s.lastCut,
    hard: s.hard,
    flip: s.flip,
    lc,
    winner: s.winner,
    again: s.again,
    receipts,
    events: s.events.slice(-12),
    startedAt: s.startedAt,
    endedAt: s.endedAt,
  };
}

// Only the dead read the Receipts before the Flip. A Screenshot shows one round.
export function privateView(s, pid) {
  const p = P(s, pid);
  const out = { receipts: null, peek: null };
  if (!p || s.phase === "lobby") return out;
  if (!p.alive && !p.gone && !s.flipped) out.receipts = s.receipts;
  const k = s.peeks[pid];
  if (k && !s.flipped) {
    out.peek = { left: k.left, rounds: s.receipts.filter((r) => k.rounds.includes(r.round)) };
  }
  return out;
}

// A plain-text record of the game, for the playtest notes.
export function gameLog(s) {
  const name = (id) => (id == null ? "blank" : nm(s, id));
  const lines = [];
  lines.push(`# No Hard Feelings: game log`);
  lines.push("");
  lines.push(`- Players: ${s.players.length} (${s.players.map((p) => `${p.n} ${p.name}, ${FAVORS[p.favor]?.name ?? "no Favor"}`).join("; ")})`);
  if (s.startedAt) lines.push(`- Started: ${new Date(s.startedAt).toISOString()}`);
  if (s.endedAt) lines.push(`- Ended: ${new Date(s.endedAt).toISOString()} (${Math.round((s.endedAt - s.startedAt) / 60000)} minutes)`);
  lines.push(`- Flip at ${flipPoint(s.players.length)} dead. Suck Up clock: ${s.opts.courtCap ? `capped at ${s.opts.courtCap} s` : "30 s for each player still in"}.`);
  if (s.winner) lines.push(`- Winner: ${name(s.winner)}`);
  if (s.hard.length) lines.push(`- Broken Pinkies: ${s.hard.map(name).join(", ")}`);
  const again = Object.entries(s.again);
  if (again.length) lines.push(`- Play again tomorrow: ${again.filter(([, y]) => y).length} yes, ${again.filter(([, y]) => !y).length} no, of ${s.players.length}`);
  const given = new Set();
  for (const e of s.events) if (e.kind === "favor") for (const k of FAVOR_ORDER) if (e.text.endsWith(`the ${FAVORS[k].name}.`)) given.add(k);
  const dealt = uniq(s.players.map((p) => p.favor).filter(Boolean));
  if (dealt.length) lines.push(`- Favors never given: ${dealt.filter((k) => !given.has(k)).map((k) => FAVORS[k].name).join(", ") || "none"}`);
  lines.push("");
  lines.push("## The Receipts");
  for (const r of s.receipts) {
    lines.push("");
    lines.push(r.round === "lastcall" ? "Last Call" : `Round ${r.round}`);
    for (const { v, c } of r.votes) lines.push(`- ${name(v)} voted for ${name(c)}`);
    if (r.knife) lines.push(`- Knife: ${name(r.knife)}. Shield: ${r.shield ? name(r.shield) : "none"}. Cut: ${r.cut ? name(r.cut) : "?"}.`);
  }
  lines.push("");
  lines.push("## What happened");
  lines.push("");
  let t0 = s.startedAt || (s.events[0] && s.events[0].at) || 0;
  for (const e of s.events) {
    const m = Math.max(0, Math.round((e.at - t0) / 1000));
    lines.push(`- ${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")} R${e.r} ${e.text}`);
  }
  return lines.join("\n");
}
