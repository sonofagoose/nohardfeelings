// The real MQTT client code against real MQTT brokers, run locally: two small
// brokers on this machine stand in for the public relays.

import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import aedes from "aedes";
import { WebSocketServer, createWebSocketStream } from "ws";
import mqtt from "mqtt";
import { MqttRelay, makeIdentity } from "../src/net.js";
import { Host, Client } from "../src/session.js";
import { runnerId, votersOf } from "../src/engine.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, label, ms = 8000) {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) assert.fail(`timed out waiting for: ${label}`);
    await sleep(10);
  }
}

async function localBroker() {
  const broker = aedes.createBroker();
  const http = createServer();
  const wss = new WebSocketServer({ server: http });
  wss.on("connection", (socket, req) => broker.handle(createWebSocketStream(socket), req));
  await new Promise((r) => http.listen(0, "127.0.0.1", r));
  const url = `ws://127.0.0.1:${http.address().port}/mqtt`;
  const close = () =>
    new Promise((r) => {
      for (const c of wss.clients) c.terminate();
      broker.close(() => http.close(() => r()));
    });
  return { url, close, broker };
}

test("phones link over two MQTT relays; one relay dying doesn't stop the party", async () => {
  const a = await localBroker();
  const b = await localBroker();
  const urls = [a.url, b.url, "ws://127.0.0.1:9/mqtt"]; // the third is always down
  const mem = new Map();
  const store = { get: (k) => mem.get(k) ?? null, set: (k, v) => mem.set(k, v), del: (k) => mem.delete(k) };
  const mk = () => {
    const r = new MqttRelay(mqtt.connect, urls);
    r.start();
    return r;
  };
  const hostMe = await makeIdentity();
  const host = await new Host({ code: "MQTT77", me: hostMe, relay: mk(), store }).init();
  host.do({ t: "addPlayer", id: hostMe.id, name: "Host", pub: hostMe.pub }, "host");
  const clients = [];
  for (let i = 1; i <= 4; i++) {
    const c = await new Client({ code: "MQTT77", me: await makeIdentity(), relay: mk() }).init();
    clients.push(c);
  }
  await until(() => host.relay.up === 2 && clients.every((c) => c.relay.up === 2), "two relays up, the dead one ignored");
  for (const [i, c] of clients.entries()) await c.join(`P${i + 1}`);
  await until(() => host.state.players.length === 5, "everyone joined through the relays");
  await until(() => clients.every((c) => c.joined), "each phone knows it is in");

  // Each message is sent through both relays; the phone must act on it once.
  host.do({ t: "start" }, "host");
  await until(() => clients.every((c) => c.view.phase !== "lobby"), "phones see the start");
  const s = host.state;
  const runner = runnerId(s);
  const act = (id, m) => (id === hostMe.id ? host.do(m, id) : clients.find((c) => c.me.id === id).do(m));
  act(runner, { t: "pick", ids: s.pickable.slice(0, 3) });
  await until(() => host.state.phase === "vote", "pick three lands once");

  // A phone that joins the relay late gets the kept state straight away.
  const lateRelay = mk();
  const late = await new Client({ code: "MQTT77", me: await makeIdentity(), relay: lateRelay }).init();
  await until(() => late.view && late.view.phase === "vote", "a late phone gets the current state");

  // One relay dies mid-vote. Votes still arrive through the other.
  await a.close();
  await until(() => host.relay.up === 1, "the host notices a relay is gone");
  for (const v of votersOf(host.state)) {
    const cand = host.state.cands.find((c) => c !== v);
    act(v, { t: "vote", choices: [cand] });
  }
  await until(() => host.state.phase === "suckup" || host.state.phase === "tie", "every vote counted once, over the surviving relay");
  const rec = host.state.receipts[0];
  assert.equal(rec.votes.length, 5, "exactly one vote each");
  host.stop();
  host.relay.stop();
  for (const c of [...clients, late]) {
    c.stop();
    c.relay.stop();
  }
  await b.close();
});
