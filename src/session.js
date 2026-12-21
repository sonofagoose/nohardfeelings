// Who holds what. The phone that starts the party is the Host: it runs the
// engine, keeps the votes and the Receipts, saves the game in its own storage
// and sends each other phone only what that player may see. Every other phone
// is a Client: it shows what the host sends and sends its player's moves back,
// again and again until the host has them.

import { newGame, apply, publicView, privateView, P } from "./engine.js";
import { roomKey, roomTopic, pairKey, seal, unseal } from "./net.js";

const BEAT = 4000;
const RETRY = 2500;

// Moves a player's own phone may send. Everything else is the host's.
const PLAYER_MOVES = new Set(["pick", "pickLot", "vote", "closeVote", "tie", "tieLots", "give", "refuse", "peek", "cut", "cutLots", "hard", "next", "flipNext", "flipDone", "lcNext", "lcVote", "again"]);

const packet = (from, kind, sealed) => JSON.stringify({ i: sealed.i, f: from, k: kind, d: sealed.d });
const EMPTY_PRIV = { receipts: null, peek: null };

export class Host {
  constructor({ code, me, relay, store, now = () => Date.now(), rand = Math.random }) {
    Object.assign(this, { code, me, relay, store, now, rand });
    this.role = "host";
    this.offset = 0;
    this.state = null;
    this.hist = [];
    this.acks = {};
    this.claims = [];
    this.sentPriv = {};
    this.pairs = new Map();
    this.onChange = () => {};
    this.q = Promise.resolve();
    this.inq = Promise.resolve();
    this.beats = 0;
  }

  static saved(store, code) {
    try {
      const raw = store.get(`nhf.host.${code}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async init() {
    this.rk = await roomKey(this.code);
    this.topic = await roomTopic(this.code);
    const saved = Host.saved(this.store, this.code);
    if (saved && saved.state) {
      this.state = saved.state;
      this.acks = saved.acks || {};
      this.hist = saved.hist || [];
    } else {
      this.state = newGame(this.code, this.now());
    }
    this.relay.onMessage = (t, s) => (this.inq = this.inq.then(() => this.#onPacket(t, s)).catch(() => {}));
    this.relay.subscribe(`${this.topic}/h`);
    this.#save();
    this.#broadcast(true);
    this.timer = setInterval(() => this.#beat(), BEAT);
    return this;
  }

  stop() {
    clearInterval(this.timer);
  }

  get view() {
    if (!this.state) return null; // still loading
    return { ...publicView(this.state, this.now()), hostId: this.me.id, hostPub: this.me.pub, acks: this.acks };
  }
  priv(pid) {
    return this.state ? privateView(this.state, pid) : EMPTY_PRIV;
  }
  hostAgo() {
    return 0;
  }

  // A move made on this phone: by the host ("host"), by the host's own player,
  // or by a player who is playing on the host's phone.
  do(action, as = this.me.id) {
    const r = apply(this.state, { ...action, by: as }, { now: this.now(), rand: this.rand });
    if (r.error) return r.error;
    this.#commit(r.state);
    return null;
  }

  canUndo() {
    return !!this.state && this.hist.length > 0;
  }
  undo() {
    if (!this.hist.length) return;
    const prev = this.hist.pop();
    // Keep the count going up so every phone takes the older state as newer.
    this.state = { ...prev, seq: this.state.seq + 1 };
    this.sentPriv = {};
    this.#save();
    this.#broadcast(true);
    this.onChange();
  }

  approveClaim(i, yes) {
    const c = this.claims[i];
    if (!c) return;
    this.claims.splice(i, 1);
    if (yes) {
      const err = this.do({ t: "rebind", id: c.seat, newId: c.from, pub: c.pub, local: false }, "host");
      if (!err) this.acks[c.from] = 0;
    }
    this.onChange();
  }

  // Take a seat onto this phone (its own phone died or never joined).
  takeSeat(id) {
    const newId = "L" + Math.floor(this.rand() * 1e9).toString(36) + this.state.seq;
    return this.do({ t: "rebind", id, newId, pub: null, local: true }, "host");
  }

  reset() {
    try {
      this.store.del(`nhf.host.${this.code}`);
    } catch {}
  }

  // Deal again with the same people: a fresh game under the same party code.
  rematch() {
    const old = this.state;
    const s = newGame(this.code, Math.max(this.now(), old.born + 1));
    s.opts = old.opts;
    s.players = old.players
      .filter((p) => !p.gone)
      .map((p, i) => ({ id: p.id, n: i + 1, name: p.name, alive: true, gone: false, favor: null, ddSpent: false, gave: false, local: p.local, pub: p.pub }));
    s.seq = old.seq + 1;
    this.hist = [];
    this.state = s;
    this.sentPriv = {};
    this.#save();
    this.#broadcast(true);
    this.onChange();
  }

  #commit(state) {
    this.hist.push(this.state);
    if (this.hist.length > 30) this.hist.shift();
    this.state = state;
    this.#save();
    this.#broadcast();
    this.onChange();
  }

  #save() {
    try {
      this.store.set(`nhf.host.${this.code}`, JSON.stringify({ state: this.state, acks: this.acks, hist: this.hist.slice(-8) }));
    } catch {}
  }

  #beat() {
    this.beats++;
    this.#broadcast(this.beats % 3 === 0);
  }

  #broadcast(forcePriv = false) {
    const view = this.view;
    const state = this.state;
    this.q = this.q
      .then(async () => {
        this.relay.publish(`${this.topic}/s`, packet("h", "r", await seal(this.rk, { t: "state", view })), true);
        for (const p of state.players) {
          if (p.local || !p.pub || p.id === this.me.id) continue;
          const priv = privateView(state, p.id);
          const body = JSON.stringify(priv);
          if (!forcePriv && this.sentPriv[p.id] === body) continue;
          this.sentPriv[p.id] = body;
          const key = await this.#pair(p);
          this.relay.publish(`${this.topic}/p/${p.id}`, packet("h", "p", await seal(key, { t: "priv", born: state.born, seq: state.seq, priv })), true);
        }
      })
      .catch(() => {});
  }

  async #pair(p) {
    const k = p.id + "|" + (p.pub && p.pub.x);
    if (!this.pairs.has(k)) this.pairs.set(k, await pairKey(this.me.priv, p.pub));
    return this.pairs.get(k);
  }

  async #onPacket(topic, str) {
    let pkt;
    try {
      pkt = JSON.parse(str);
    } catch {
      return;
    }
    if (!pkt || pkt.f === "h") return;
    if (pkt.k === "r") {
      let m;
      try {
        m = await unseal(this.rk, pkt);
      } catch {
        return;
      }
      if (m.t === "hello") {
        delete this.sentPriv[pkt.f];
        this.#broadcast();
      } else if (m.t === "join") {
        if (P(this.state, pkt.f)) return this.#broadcast();
        if (this.state.phase === "lobby") {
          const err = this.do({ t: "addPlayer", id: pkt.f, name: m.name, pub: m.pub }, "host");
          if (err) this.#broadcast();
        }
      } else if (m.t === "claim") {
        const seat = P(this.state, m.seat);
        if (!seat || P(this.state, pkt.f)) return;
        if (!this.claims.some((c) => c.from === pkt.f)) this.claims.push({ from: pkt.f, seat: m.seat, pub: m.pub });
        else this.claims.find((c) => c.from === pkt.f).seat = m.seat;
        this.onChange();
      }
      return;
    }
    if (pkt.k === "p") {
      const p = P(this.state, pkt.f);
      if (!p || !p.pub) return;
      let m;
      try {
        m = await unseal(await this.#pair(p), pkt);
      } catch {
        return;
      }
      if (m.t !== "act" || !m.a || !PLAYER_MOVES.has(m.a.t)) return;
      if (!(m.c > (this.acks[p.id] || 0))) return this.#broadcast(); // already handled
      this.acks[p.id] = m.c;
      const err = this.do(m.a, p.id);
      if (err) {
        this.#save();
        this.#broadcast();
        const key = await this.#pair(p);
        this.relay.publish(`${this.topic}/p/${p.id}`, packet("h", "p", await seal(key, { t: "nope", c: m.c, msg: err })), false);
      }
    }
  }
}

export class Client {
  constructor({ code, me, relay, now = () => Date.now() }) {
    Object.assign(this, { code, me, relay, now });
    this.role = "client";
    this.view = null;
    this.privView = EMPTY_PRIV;
    this.privSeq = -1;
    this.offset = 0;
    this.haveOffset = false;
    this.lastHeard = 0;
    this.pending = [];
    this.lastC = 0;
    this.wantJoin = null;
    this.wantClaim = null;
    this.onChange = () => {};
    this.onNope = () => {};
    this.inq = Promise.resolve();
    this.hostKey = null;
    this.privBacklog = [];
  }

  async init() {
    this.rk = await roomKey(this.code);
    this.topic = await roomTopic(this.code);
    this.relay.onMessage = (t, s) => (this.inq = this.inq.then(() => this.#onPacket(t, s)).catch(() => {}));
    this.relay.subscribe(`${this.topic}/s`);
    this.relay.subscribe(`${this.topic}/p/${this.me.id}`);
    this.timer = setInterval(() => this.tick(), RETRY);
    this.hello();
    return this;
  }

  stop() {
    clearInterval(this.timer);
  }

  priv(pid) {
    return pid === this.me.id ? this.privView : EMPTY_PRIV;
  }
  hostAgo() {
    return this.lastHeard ? this.now() - this.lastHeard : Infinity;
  }
  get joined() {
    return !!(this.view && this.view.players.some((p) => p.id === this.me.id));
  }

  async #sendRoom(body) {
    this.relay.publish(`${this.topic}/h`, packet(this.me.id, "r", await seal(this.rk, body)), false);
  }
  hello() {
    return this.#sendRoom({ t: "hello" });
  }
  join(name) {
    this.wantJoin = name;
    return this.#sendRoom({ t: "join", name, pub: this.me.pub });
  }
  claim(seat) {
    this.wantClaim = seat;
    return this.#sendRoom({ t: "claim", seat, pub: this.me.pub });
  }

  // A move by this phone's player. Kept and re-sent until the host has it.
  do(action) {
    const c = Math.max(this.now(), this.lastC + 1);
    this.lastC = c;
    this.pending.push({ c, a: action });
    this.#sendAct(this.pending[this.pending.length - 1]);
    this.onChange();
    return null;
  }
  async #sendAct(item) {
    if (!this.view || !this.view.hostPub) return;
    if (!this.hostKey) this.hostKey = await pairKey(this.me.priv, this.view.hostPub);
    this.relay.publish(`${this.topic}/h`, packet(this.me.id, "p", await seal(this.hostKey, { t: "act", c: item.c, a: item.a })), false);
  }
  isPending(type) {
    return this.pending.some((p) => p.a.t === type);
  }

  tick() {
    if (!this.view || this.hostAgo() > BEAT * 2.5) this.hello();
    if (this.wantJoin && !this.joined && this.view && this.view.phase === "lobby") this.join(this.wantJoin);
    if (this.wantClaim && !this.joined) this.claim(this.wantClaim);
    for (const item of this.pending) this.#sendAct(item);
  }

  async #onPacket(topic, str) {
    let pkt;
    try {
      pkt = JSON.parse(str);
    } catch {
      return;
    }
    if (!pkt || pkt.f !== "h") return;
    if (topic.endsWith("/s")) {
      let m;
      try {
        m = await unseal(this.rk, pkt);
      } catch {
        return;
      }
      const v = m.view;
      if (!v) return;
      const cur = this.view;
      const newer = !cur || v.born > cur.born || (v.born === cur.born && (v.seq > cur.seq || (v.seq === cur.seq && v.now >= cur.now)));
      // The clock: the host's time minus ours. A delayed message makes the gap
      // look smaller than it is, so keep the largest we have seen.
      const gap = v.now - this.now();
      if (!this.haveOffset || gap > this.offset) {
        this.offset = gap;
        this.haveOffset = true;
      }
      this.lastHeard = this.now();
      if (!newer) return;
      if (cur && v.born !== cur.born) {
        this.privView = EMPTY_PRIV;
        this.privSeq = -1;
        this.pending = [];
      }
      if (!cur || JSON.stringify(v.hostPub) !== JSON.stringify(cur.hostPub)) this.hostKey = null;
      this.view = v;
      const ack = (v.acks && v.acks[this.me.id]) || 0;
      this.pending = this.pending.filter((p) => p.c > ack);
      if (this.joined) {
        this.wantJoin = null;
        this.wantClaim = null;
      }
      if (this.privBacklog.length) {
        const backlog = this.privBacklog;
        this.privBacklog = [];
        for (const b of backlog) await this.#onPriv(b);
      }
      this.onChange();
      return;
    }
    await this.#onPriv(pkt);
  }

  async #onPriv(pkt) {
    if (!this.view || !this.view.hostPub) {
      this.privBacklog = [pkt];
      return;
    }
    if (!this.hostKey) this.hostKey = await pairKey(this.me.priv, this.view.hostPub);
    let m;
    try {
      m = await unseal(this.hostKey, pkt);
    } catch {
      return;
    }
    if (m.t === "priv") {
      if (m.born !== this.view.born) return;
      if (m.seq < this.privSeq) return;
      this.privSeq = m.seq;
      this.privView = m.priv || EMPTY_PRIV;
      this.onChange();
    } else if (m.t === "nope") {
      this.pending = this.pending.filter((p) => p.c !== m.c);
      this.onNope(m.msg);
      this.onChange();
    }
  }
}
