// Checks the public relays for real, from wherever this runs (a laptop, or the
// repo's Actions): can each one be reached, does a message make the round
// trip, does it keep the last message for a phone that joins late? Then six
// pretend phones play a whole game through them.
//
//   npm run relays
//
// In GitHub Actions each result is also written as a notice on the run.

import mqtt from "mqtt";
import { MqttRelay, PUBLIC_RELAYS, makeIdentity, randomId } from "../src/net.js";
import { Host, Client } from "../src/session.js";
import { votersOf, votesNeeded, cuttable, inPlayers, runnerId, jurors } from "../src/engine.js";
import { FAVORS } from "../src/names.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const notice = (title, msg) => {
  console.log(`${title}: ${msg}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::notice title=${title}::${msg}`);
};
const host = (url) => url.replace(/^wss?:\/\/([^@/]*@)?/, "").replace(/[:/].*$/, "");

function connect(url) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const c = mqtt.connect(url, { clientId: "nhfchk_" + randomId(10), clean: true, keepalive: 20, reconnectPeriod: 0, connectTimeout: 12000 });
    const done = (ok, why) => resolve({ c, ok, ms: Date.now() - t0, why });
    c.once("connect", () => done(true));
    c.once("error", (e) => done(false, e.message));
    setTimeout(() => done(false, "timeout"), 13000);
  });
}

async function checkOne(url) {
  const topic = `nhf1/check/${randomId(12)}`;
  const a = await connect(url);
  if (!a.ok) {
    try { a.c.end(true); } catch {}
    return { url, up: false, why: a.why };
  }
  const b = await connect(url);
  const out = { url, up: true, connectMs: a.ms, trip: null, kept: false };
  if (b.ok) {
    const got = new Promise((resolve) => {
      b.c.on("message", (t, p) => resolve(p.toString()));
      setTimeout(() => resolve(null), 8000);
    });
    await new Promise((r) => b.c.subscribe(topic, { qos: 1 }, r));
    const t0 = Date.now();
    a.c.publish(topic, "x".repeat(6000), { qos: 1, retain: true });
    const msg = await got;
    if (msg && msg.length === 6000) out.trip = Date.now() - t0;
    // A phone that joins late should get the last message at once.
    const late = await connect(url);
    if (late.ok) {
      const kept = new Promise((resolve) => {
        late.c.on("message", () => resolve(true));
        setTimeout(() => resolve(false), 6000);
      });
      late.c.subscribe(topic, { qos: 1 });
      out.kept = await kept;
      late.c.end(true);
    }
    a.c.publish(topic, "", { qos: 1, retain: true }); // clear what we left behind
    await sleep(300);
  }
  a.c.end(true);
  try { b.c.end(true); } catch {}
  return out;
}

async function until(fn, label, ms = 30000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) throw new Error(`timed out waiting for: ${label}`);
    await sleep(25);
  }
}

async function playThrough(urls) {
  const code = "CHK" + randomId(5).toUpperCase();
  const clock = { t: Date.now() };
  const now = () => clock.t;
  const mem = new Map();
  const store = { get: (k) => mem.get(k) ?? null, set: (k, v) => mem.set(k, v), del: (k) => mem.delete(k) };
  const mk = () => {
    const r = new MqttRelay(mqtt.connect, urls);
    r.start();
    return r;
  };
  const hostMe = await makeIdentity();
  const h = await new Host({ code, me: hostMe, relay: mk(), store, now }).init();
  h.do({ t: "addPlayer", id: hostMe.id, name: "Host", pub: hostMe.pub }, "host");
  const clients = [];
  for (let i = 1; i <= 5; i++) {
    const me = await makeIdentity();
    const c = await new Client({ code, me, relay: mk(), now }).init();
    clients.push(c);
  }
  await until(() => h.relay.up > 0 && clients.every((c) => c.relay.up > 0), "every phone connected");
  const tJoin = Date.now();
  for (const [i, c] of clients.entries()) await c.join(`P${i + 1}`);
  await until(() => h.state.players.length === 6, "five phones joined");
  const joinMs = Date.now() - tJoin;
  h.do({ t: "start" }, "host");
  const actor = (id) => (id === hostMe.id ? { do: (a) => h.do(a, id) } : { do: (a) => clients.find((x) => x.me.id === id).do(a) });
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let moves = 0;
  let worst = 0;
  while (h.state.phase !== "done") {
    const s = h.state;
    const seq = s.seq;
    const run = runnerId(s);
    const t0 = Date.now();
    if (s.phase === "pick") actor(run).do({ t: "pick", ids: [...s.pickable].sort(() => Math.random() - 0.5).slice(0, 3) });
    else if (s.phase === "vote" || s.phase === "late") {
      const v = votersOf(s).find((x) => !s.votes[x] && (s.phase === "late") === s.cur.late.includes(x));
      // the phone must have seen the vote open before it can answer
      const cl = clients.find((x) => x.me.id === v);
      if (cl) await until(() => cl.view && cl.view.seq >= seq, "a phone sees the vote");
      actor(v).do({ t: "vote", choices: Array.from({ length: votesNeeded(s, v) }, () => pick([null, ...s.cands.filter((c) => c !== v)])) });
    } else if (s.phase === "tie") actor(run).do({ t: "tie", id: pick(s.tie.ids) });
    else if (s.phase === "suckup") {
      // Only a give the rules allow: a refused move would never be answered.
      const giver = inPlayers(s).find((q) => !q.gave && !(q.favor === "dd" && q.ddSpent) && !(q.favor === "shot" && s.flipped));
      const takers = giver ? s.players.filter((q) => q.id !== giver.id && !(FAVORS[giver.favor].to === "notknife" && q.id === s.knife)) : [];
      if (takers.length && clock.t < s.clock.endsAt - 5000 && Math.random() < 0.7) actor(giver.id).do({ t: "give", to: pick(takers).id });
      else {
        clock.t = s.cutAt + 10;
        actor(s.knife).do({ t: "cut", target: pick(cuttable(s)) });
      }
    } else if (s.phase === "beef") actor(run).do({ t: "next" });
    else if (s.phase === "flip") actor(run).do(s.flip.idx < s.flip.total ? { t: "flipNext", all: true } : { t: "flipDone" });
    else if (s.phase === "lastcall") {
      if (s.lc.step === "vote") actor(jurors(s).find((x) => !s.lc.votes[x])).do({ t: "lcVote", c: pick(s.lc.order) });
      else actor(run).do({ t: "lcNext" });
    }
    await until(() => h.state.seq > seq, `a move in ${s.phase}`);
    worst = Math.max(worst, Date.now() - t0);
    moves++;
    clock.t += 1000;
  }
  await until(() => clients.every((c) => c.view && c.view.phase === "done" && c.view.winner === h.state.winner), "every phone shows the winner");
  const deadGotReceipts = clients.filter((c) => !h.state.players.find((p) => p.id === c.me.id).alive).length;
  h.stop();
  h.relay.stop();
  for (const c of clients) {
    c.stop();
    c.relay.stop();
  }
  return { moves, worst, joinMs, deadGotReceipts };
}

// NHF_RELAYS=ws://localhost:9001,wss://… checks other relays than the built-in ones.
const RELAYS = process.env.NHF_RELAYS ? process.env.NHF_RELAYS.split(",") : PUBLIC_RELAYS;
const results = [];
for (const url of RELAYS) {
  const r = await checkOne(url).catch((e) => ({ url, up: false, why: String(e.message || e) }));
  results.push(r);
  notice(
    `Relay ${host(url)}`,
    r.up ? `reached in ${r.connectMs} ms; round trip ${r.trip == null ? "FAILED" : r.trip + " ms"}; keeps the last message for late phones: ${r.kept ? "yes" : "no"}` : `NOT reached (${r.why})`
  );
}
const good = results.filter((r) => r.up && r.trip != null).map((r) => r.url);
if (!good.length) {
  notice("Relay check", "No relay carried a message. Phones could not link from here.");
  process.exit(1);
}
try {
  const g = await playThrough(good);
  notice("Whole game over the relays", `six phones, ${g.moves} moves, slowest move ${g.worst} ms, five joins in ${g.joinMs} ms, through ${good.length} relay(s): ${good.map(host).join(", ")}`);
} catch (e) {
  notice("Whole game over the relays", `FAILED: ${e.message}`);
  process.exit(1);
}
process.exit(0);
