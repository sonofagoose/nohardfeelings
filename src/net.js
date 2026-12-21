// How the phones talk. The site is static files, so there is no server of our
// own: phones pass sealed messages through free public MQTT relays over secure
// WebSockets. Several relays are used at once and duplicates are dropped, so one
// relay going down doesn't stop the party.
//
// Nothing readable ever reaches a relay:
//   - what everyone may see is sealed with a key made from the party code;
//   - a vote is sealed so only the host's phone can open it;
//   - the Receipts are sealed separately for each dead player's phone.

const te = new TextEncoder();
const td = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

function b64(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function unb64(str) {
  const s = atob(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export const randomId = (n = 10) => {
  const a = new Uint8Array(n);
  globalThis.crypto.getRandomValues(a);
  return [...a].map((b) => "abcdefghjkmnpqrstuvwxyz23456789"[b % 31]).join("");
};

async function aesFrom(bytes) {
  return subtle().importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function roomKey(code) {
  return aesFrom(await subtle().digest("SHA-256", te.encode(`nhf1|key|${code}`)));
}

export async function roomTopic(code) {
  return "nhf1/" + hex(await subtle().digest("SHA-256", te.encode(`nhf1|topic|${code}`))).slice(0, 20);
}

export async function makeIdentity() {
  const kp = await subtle().generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  return {
    id: randomId(10),
    priv: await subtle().exportKey("jwk", kp.privateKey),
    pub: await subtle().exportKey("jwk", kp.publicKey),
  };
}

// The key two phones share: made from my private key and your public key.
export async function pairKey(privJwk, pubJwk) {
  const priv = await subtle().importKey("jwk", privJwk, { name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
  const pub = await subtle().importKey("jwk", pubJwk, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const bits = await subtle().deriveBits({ name: "ECDH", public: pub }, priv, 256);
  return aesFrom(await subtle().digest("SHA-256", bits));
}

export async function seal(key, obj) {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle().encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(obj)));
  return { i: b64(iv), d: b64(ct) };
}

export async function unseal(key, { i, d }) {
  const pt = await subtle().decrypt({ name: "AES-GCM", iv: unb64(i) }, key, unb64(d));
  return JSON.parse(td.decode(pt));
}

// Free public MQTT relays. The first answers on the ordinary https port, so it
// gets through networks that block everything else; the rest are spares.
// `npm run relays` checks each one for real. (mqtt.eclipseprojects.io was tried
// and dropped: it did not answer.)
export const PUBLIC_RELAYS = [
  "wss://public:public@public.cloud.shiftr.io",
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081/mqtt",
];

// One logical pub/sub line over several MQTT relays.
export class MqttRelay {
  constructor(connect, urls = PUBLIC_RELAYS) {
    this.connect = connect;
    this.urls = urls;
    this.clients = [];
    this.topics = new Set();
    this.seen = new Map();
    this.onMessage = () => {};
    this.onStatus = () => {};
    this.up = 0;
  }
  start() {
    for (const url of this.urls) {
      let c;
      try {
        c = this.connect(url, {
          clientId: "nhf_" + randomId(12),
          clean: true,
          keepalive: 20,
          reconnectPeriod: 1500,
          connectTimeout: 8000,
          resubscribe: true,
        });
      } catch {
        continue;
      }
      c.nhfUrl = url.replace(/\/\/[^@/]*@/, "//"); // never show a login in the status list
      c.on("connect", () => {
        for (const t of this.topics) c.subscribe(t, { qos: 1 });
        this.#status();
      });
      c.on("close", () => this.#status());
      c.on("offline", () => this.#status());
      c.on("error", () => {});
      c.on("message", (topic, payload) => {
        const str = payload.toString();
        // The same sealed message arrives once per relay: keep the first.
        const key = str.slice(0, 48);
        if (this.seen.has(key)) return;
        this.seen.set(key, 1);
        if (this.seen.size > 600) this.seen.delete(this.seen.keys().next().value);
        this.onMessage(topic, str);
      });
      this.clients.push(c);
    }
  }
  #status() {
    this.up = this.clients.filter((c) => c.connected).length;
    this.onStatus(this.up, this.clients.length);
  }
  status() {
    return this.clients.map((c) => ({ url: c.nhfUrl, up: !!c.connected }));
  }
  subscribe(topic) {
    this.topics.add(topic);
    for (const c of this.clients) if (c.connected) c.subscribe(topic, { qos: 1 });
  }
  publish(topic, str, retain = false) {
    for (const c of this.clients) if (c.connected) c.publish(topic, str, { qos: 1, retain });
  }
  kick() {
    for (const c of this.clients) if (!c.connected) try { c.reconnect(); } catch {}
  }
  stop() {
    for (const c of this.clients) try { c.end(true); } catch {}
    this.clients = [];
  }
}

// An in-memory stand-in for the relays, for tests and for one-phone games.
export class MemoryHub {
  constructor() {
    this.retained = new Map();
    this.ends = new Set();
    this.drop = 0; // chance a message is lost, for tests
    this.rand = Math.random;
  }
  relay() {
    const hub = this;
    const end = {
      topics: new Set(),
      up: 1,
      onMessage: () => {},
      onStatus: () => {},
      online: true,
      start() {
        hub.ends.add(end);
        queueMicrotask(() => end.onStatus(1, 1));
      },
      status: () => [{ url: "memory", up: end.online }],
      subscribe(topic) {
        end.topics.add(topic);
        const r = hub.retained.get(topic);
        if (r != null && end.online) queueMicrotask(() => end.onMessage(topic, r));
      },
      publish(topic, str, retain = false) {
        if (!end.online) return;
        if (retain) hub.retained.set(topic, str);
        for (const e of hub.ends) {
          if (!e.online || !e.topics.has(topic)) continue;
          if (hub.drop && hub.rand() < hub.drop) continue;
          queueMicrotask(() => e.onMessage(topic, str));
        }
      },
      kick() {},
      stop() {
        hub.ends.delete(end);
      },
    };
    return end;
  }
}
