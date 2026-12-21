import test from "node:test";
import assert from "node:assert/strict";
import { Host, Client } from "../src/session.js";
import { MemoryHub, makeIdentity, roomTopic, roomKey, unseal } from "../src/net.js";
import { votersOf, votesNeeded, cuttable, inPlayers, runnerId, jurors } from "../src/engine.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, label, ms = 6000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) assert.fail(`timed out waiting for: ${label}`);
    await sleep(5);
  }
}

function memStore() {
  const m = new Map();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => m.set(k, v), del: (k) => m.delete(k), m };
}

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

async function party(n, { drop = 0, seed = 1 } = {}) {
  const hub = new MemoryHub();
  hub.rand = rng(seed + 99);
  const store = memStore();
  const clock = { t: 1_000_000 };
  const now = () => clock.t;
  const hostMe = await makeIdentity();
  const hostRelay = hub.relay();
  hostRelay.start();
  const host = await new Host({ code: "TEST42", me: hostMe, relay: hostRelay, store, now, rand: rng(seed) }).init();
  assert.equal(host.do({ t: "addPlayer", id: hostMe.id, name: "Host", pub: hostMe.pub }, "host"), null);
  const clients = [];
  for (let i = 1; i < n; i++) {
    const me = await makeIdentity();
    const relay = hub.relay();
    relay.start();
    const c = await new Client({ code: "TEST42", me, relay, now }).init();
    clients.push(c);
    await c.join(`P${i}`);
  }
  await until(() => host.state.players.length === n, "everyone joined");
  hub.drop = drop;
  return { hub, store, clock, host, clients, hostMe, now };
}

// Whoever the engine says should act, acts from their own phone.
function actor(p, id) {
  if (id === p.hostMe.id) return { do: (a) => p.host.do(a, id) };
  const c = p.clients.find((x) => x.me.id === id);
  return { do: (a) => c.do(a) };
}

async function playGame(p, rand, checks = () => {}) {
  const { host, clock } = p;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  let guard = 0;
  while (host.state.phase !== "done") {
    assert.ok(guard++ < 400, "game should end");
    const s = host.state;
    const seq = s.seq;
    const run = runnerId(s);
    checks(p);
    if (s.phase === "pick") actor(p, run).do({ t: "pick", ids: [...s.pickable].sort(() => rand() - 0.5).slice(0, 3) });
    else if (s.phase === "vote" || s.phase === "late") {
      const todo = votersOf(s).filter((v) => !s.votes[v] && (s.phase === "late") === s.cur.late.includes(v));
      const v = todo[0];
      const ok = [null, ...s.cands.filter((c) => c !== v)];
      actor(p, v).do({ t: "vote", choices: Array.from({ length: votesNeeded(s, v) }, () => pick(ok)) });
    } else if (s.phase === "tie") actor(p, run).do({ t: "tie", id: pick(s.tie.ids) });
    else if (s.phase === "suckup") {
      const giver = inPlayers(s).find((q) => !q.gave && !(q.favor === "dd" && q.ddSpent) && !(q.favor === "smoke"));
      if (giver && clock.t < s.clock.endsAt - 5000 && rand() < 0.7) {
        const to = pick(s.players.filter((q) => q.id !== giver.id)).id;
        actor(p, giver.id).do({ t: "give", to });
      } else {
        clock.t = s.cutAt + 10;
        actor(p, s.knife).do({ t: "cut", target: pick(cuttable(s)) });
      }
    } else if (s.phase === "beef") actor(p, run).do({ t: "next" });
    else if (s.phase === "flip") actor(p, run).do(s.flip.idx < s.flip.total ? { t: "flipNext", all: true } : { t: "flipDone" });
    else if (s.phase === "lastcall") {
      if (s.lc.step === "vote") {
        const j = jurors(s).find((x) => !s.lc.votes[x]);
        actor(p, j).do({ t: "lcVote", c: pick(s.lc.order) });
      } else actor(p, run).do({ t: "lcNext" });
    }
    await until(() => host.state.seq > seq, `a move in ${s.phase}`);
    clock.t += 1000;
  }
}

test("a full game across separate phones; each phone sees only what it may", async () => {
  const p = await party(7, { seed: 3 });
  assert.equal(p.host.do({ t: "start" }, "host"), null);
  let sawPrivate = 0;
  await playGame(p, rng(5), ({ host, clients }) => {
    const s = host.state;
    for (const c of clients) {
      if (!c.view) continue;
      // Before the Flip no phone of a player still in holds any votes.
      const me = c.view.players.find((x) => x.id === c.me.id);
      if (c.view.born === s.born && !c.view.flipped && c.view.phase !== "flip" && c.view.phase !== "done" && me && me.alive) {
        assert.deepEqual(c.view.receipts, []);
        if (!c.privView.peek) assert.equal(c.privView.receipts, null);
      }
      if (c.privView.receipts) sawPrivate++;
    }
  });
  assert.ok(sawPrivate > 0, "the dead got the Receipts on their own phones");
  await until(() => p.clients.every((c) => c.view && c.view.phase === "done" && c.view.winner === p.host.state.winner), "every phone shows the winner");
  for (const c of p.clients) assert.equal(c.pending.length, 0);
  p.host.stop();
  p.clients.forEach((c) => c.stop());
});

test("messages get lost: moves are re-sent until the host has them", async () => {
  const p = await party(6, { seed: 8 });
  // Faster retries so the test doesn't crawl.
  for (const c of p.clients) {
    clearInterval(c.timer);
    c.timer = setInterval(() => c.tick(), 20);
  }
  clearInterval(p.host.timer);
  p.host.timer = setInterval(() => p.host.do({ t: "noop" }, "host"), 1e9);
  const beat = setInterval(() => p.clients.forEach((c) => c.hello()), 30);
  p.hub.drop = 0.35;
  assert.equal(p.host.do({ t: "start" }, "host"), null);
  await playGame(p, rng(6));
  p.hub.drop = 0;
  p.clients.forEach((c) => c.hello());
  await until(() => p.clients.every((c) => c.view && c.view.phase === "done"), "every phone caught up");
  clearInterval(beat);
  p.host.stop();
  p.clients.forEach((c) => c.stop());
});

test("the host's phone reloads mid-game and carries on from its own storage", async () => {
  const p = await party(5, { seed: 12 });
  assert.equal(p.host.do({ t: "start" }, "host"), null);
  const s0 = p.host.state;
  p.host.do({ t: "pick", ids: s0.pickable.slice(0, 3) }, runnerId(s0) === p.hostMe.id ? p.hostMe.id : "host");
  await until(() => p.host.state.phase === "vote", "vote opens");
  const voter = p.clients[0];
  await until(() => voter.view && voter.view.phase === "vote", "client sees the vote");
  const cand = p.host.state.cands.find((c) => c !== voter.me.id);
  voter.do({ t: "vote", choices: [cand] });
  await until(() => p.host.state.votes[voter.me.id], "vote arrives");
  // Reload: a new Host object on the same storage and identity.
  p.host.stop();
  p.host.relay.stop();
  const relay = p.hub.relay();
  relay.start();
  const host2 = await new Host({ code: "TEST42", me: p.hostMe, relay, store: p.store, now: p.now, rand: rng(2) }).init();
  assert.equal(host2.state.phase, "vote");
  assert.deepEqual(host2.state.votes[voter.me.id], [cand]);
  // The same vote sent again is not counted twice, and a new one still lands.
  const other = p.clients[1];
  other.do({ t: "vote", choices: [null] });
  await until(() => host2.state.votes[other.me.id], "a vote after the reload");
  host2.undo();
  assert.equal(host2.state.votes[other.me.id], undefined, "undo takes back the last move");
  await until(() => other.view.seq === host2.state.seq, "phones follow the undo");
  host2.stop();
  p.clients.forEach((c) => c.stop());
});

test("nothing readable is on the wire, and a vote can't be opened with the party code", async () => {
  const p = await party(5, { seed: 20 });
  const wire = [];
  const spy = p.hub.relay();
  spy.start();
  const topic = await roomTopic("TEST42");
  spy.subscribe(`${topic}/h`);
  spy.subscribe(`${topic}/s`);
  for (const c of p.clients) spy.subscribe(`${topic}/p/${c.me.id}`);
  spy.onMessage = (t, s) => wire.push({ t, s });
  assert.equal(p.host.do({ t: "start" }, "host"), null);
  const s0 = p.host.state;
  actor(p, runnerId(s0)).do({ t: "pick", ids: s0.pickable.slice(0, 3) });
  await until(() => p.host.state.phase === "vote", "vote opens");
  const voter = p.clients.find((c) => true);
  await until(() => voter.view && voter.view.phase === "vote", "client sees the vote");
  const cand = p.host.state.cands.find((c) => c !== voter.me.id);
  voter.do({ t: "vote", choices: [cand] });
  await until(() => p.host.state.votes[voter.me.id], "vote arrives");
  const rk = await roomKey("TEST42");
  const votes = wire.filter((w) => w.t.endsWith("/h") && JSON.parse(w.s).k === "p");
  assert.ok(votes.length >= 1);
  for (const w of wire) {
    assert.ok(!w.s.includes("Host") && !w.s.includes("choices"), "plain text on the wire");
  }
  for (const w of votes) await assert.rejects(unseal(rk, JSON.parse(w.s)), "the party code alone must not open a vote");
  p.host.stop();
  p.clients.forEach((c) => c.stop());
});

test("a player moves to a new phone once the host says yes", async () => {
  const p = await party(5, { seed: 30 });
  assert.equal(p.host.do({ t: "start" }, "host"), null);
  const old = p.clients[2];
  const seat = old.me.id;
  const me = await makeIdentity();
  const relay = p.hub.relay();
  relay.start();
  const fresh = await new Client({ code: "TEST42", me, relay, now: p.now }).init();
  await until(() => fresh.view, "new phone sees the party");
  assert.equal(fresh.joined, false);
  await fresh.claim(seat);
  await until(() => p.host.claims.length === 1, "host is asked");
  p.host.approveClaim(0, true);
  await until(() => fresh.joined, "new phone has the seat");
  assert.equal(p.host.state.players.some((x) => x.id === seat), false);
  // The host can also take a seat onto its own phone.
  const other = p.clients[3].me.id;
  assert.equal(p.host.takeSeat(other), null);
  assert.ok(p.host.state.players.find((x) => x.local));
  p.host.stop();
  [...p.clients, fresh].forEach((c) => c.stop());
});
