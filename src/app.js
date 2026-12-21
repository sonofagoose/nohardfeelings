// The app around the screens: which party this phone is in, whether it hosts,
// what was tapped, the ticking clock, the buzzer. All the browser-only pieces
// (the MQTT client, the QR drawer) are passed in, so this file also runs under
// tests with stand-ins.

import { Host, Client } from "./session.js";
import { MqttRelay, makeIdentity, randomId } from "./net.js";
import { renderApp, stepNow, needs, fmt } from "./ui.js";
import { gameLog } from "./engine.js";
import { CODE_WORDS, FAVORS } from "./names.js";

const EVENT_TOASTS = new Set(["favor", "hard", "tie", "leave"]);

// A small DOM patcher: make `parent` look like `html`, reusing the elements
// that are already there.
export function morph(parent, html) {
  const tpl = parent.ownerDocument.createElement("template");
  tpl.innerHTML = html;
  syncKids(parent, tpl.content);
}
// Two nodes are "the same thing" when they have the same tag and the same
// identity: what a tap on them does (data-a and friends), their id or name,
// and whether they are a clock. Colour and state are not identity.
function keyOf(el) {
  if (el.nodeType !== 1) return `#${el.nodeType}`;
  const bits = [];
  for (const { name, value } of el.attributes) {
    if (name === "data-clock") bits.push("clock");
    else if (name === "data-theme") continue;
    else if (name.startsWith("data-") || name === "name" || name === "id") bits.push(`${name}=${value}`);
  }
  return `${el.nodeName}|${bits.sort().join("|")}`;
}
// Only things with an identity of their own are worth looking for further
// along; a bare paragraph is matched in place or not at all.
const strong = (el) => el.nodeType === 1 && (el.hasAttribute("data-a") || el.hasAttribute("data-form") || el.hasAttribute("data-clock") || el.hasAttribute("data-hold") || !!el.id);
function comesLater(n, key) {
  for (; n; n = n.nextSibling) if (keyOf(n) === key) return true;
  return false;
}
function syncKids(oldP, newP) {
  let o = oldP.firstChild;
  let n = newP.firstChild;
  while (n) {
    const nNext = n.nextSibling;
    const k = keyOf(n);
    if (o && keyOf(o) === k) {
      patch(o, n);
      o = o.nextSibling;
    } else if (!o) {
      oldP.appendChild(n);
    } else {
      // Is the wanted node already here, a little further along? Then move it
      // up, so a button keeps being the same button when one appears or goes
      // away beside it.
      let m = null;
      if (strong(n)) for (m = o.nextSibling; m && keyOf(m) !== k; m = m.nextSibling);
      if (m) {
        oldP.insertBefore(m, o);
        patch(m, n);
      } else if (strong(o) && comesLater(nNext, keyOf(o))) {
        oldP.insertBefore(n, o);
      } else {
        const oNext = o.nextSibling;
        oldP.replaceChild(n, o);
        o = oNext;
      }
    }
    n = nNext;
  }
  while (o) {
    const next = o.nextSibling;
    oldP.removeChild(o);
    o = next;
  }
}
function patch(o, n) {
  if (o.nodeType !== 1) {
    if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
    return;
  }
  const input = o.nodeName === "INPUT";
  for (const { name, value } of [...n.attributes]) {
    if (name === "open" || (name === "value" && input)) continue;
    if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  }
  for (const { name } of [...o.attributes]) {
    if (name === "open") continue;
    if (!n.hasAttribute(name)) o.removeAttribute(name);
  }
  // A clock's digits are painted by the ticker, and a box keeps what was typed.
  if (o.hasAttribute("data-clock") || input) return;
  syncKids(o, n);
}
// For the tests: what the page holds, with the parts the page owns left out.
export function pageShape(node) {
  const c = node.cloneNode(true);
  c.querySelectorAll("[data-clock]").forEach((el) => {
    el.textContent = "";
    el.setAttribute("class", el.getAttribute("class").replace(/\b(hot|over)\b/g, "").replace(/\s+/g, " ").trim());
  });
  c.querySelectorAll("[open]").forEach((el) => el.removeAttribute("open"));
  c.querySelectorAll("input").forEach((el) => el.removeAttribute("value"));
  return c.innerHTML;
}

export async function boot(env) {
  const root = env.root;
  const win = env.window || globalThis;
  const doc = root.ownerDocument;
  const loc = win.location;
  const ls = env.storage || win.localStorage;
  // Everything this phone keeps is under "nhf."; a rehearsal tab (?p=2) keeps
  // its own copy so one browser can pretend to be several phones.
  const key = (k) => (env.ns ? k.replace(/^nhf\./, `nhf.${env.ns}.`) : k);
  const store = {
    get: (k) => {
      try {
        return ls.getItem(key(k));
      } catch {
        return null;
      }
    },
    set: (k, v) => {
      try {
        ls.setItem(key(k), v);
      } catch {}
    },
    del: (k) => {
      try {
        ls.removeItem(key(k));
      } catch {}
    },
  };

  const blankUi = () => ({ sheet: null, picks: [], ballot: [], voteFor: null, cut: null, asId: null, name: store.get("nhf.name") || "", toast: null, optsOpen: false, watching: false, claiming: null, sure: null });
  const app = { screen: "home", code: null, session: null, relay: null, me: null, ui: blankUi(), lastHtml: "", openedAt: 0, lastEvent: 0, phaseKey: "", needKey: "", sfx: {}, qr: {}, audio: null, wake: null };

  // This phone's identity: an id and a key pair, made once and kept.
  try {
    app.me = JSON.parse(store.get("nhf.me"));
  } catch {}
  if (!app.me || !app.me.id || !app.me.priv) {
    app.me = await makeIdentity();
    store.set("nhf.me", JSON.stringify(app.me));
  }

  // Game time. Tests pass their own clock in; a phone uses its own.
  const clockNow = env.now || (() => Date.now());

  const session = () => app.session;
  const view = () => (app.session ? app.session.view : null);

  function ctx() {
    const s = app.session;
    const v = view();
    const now = clockNow() + (s ? s.offset : 0);
    let seats = [];
    let actor = null;
    if (v) {
      seats = v.players.filter((p) => p.id === app.me.id || (s.role === "host" && p.local)).map((p) => p.id);
      actor = seats.includes(app.ui.asId) ? app.ui.asId : seats.includes(app.me.id) ? app.me.id : seats[0] ?? null;
    }
    const relays = app.relay && app.relay.status ? app.relay.status() : [];
    const joinUrl = app.code ? `${loc.origin}${loc.pathname}#${app.code}` : "";
    if (app.code && env.qr && !app.qr[app.code]) app.qr[app.code] = env.qr(joinUrl);
    const hosting = store.get("nhf.hosting");
    return {
      screen: app.screen,
      code: app.code,
      v,
      now,
      ui: app.ui,
      me: app.me,
      role: s ? s.role : null,
      seats,
      actor,
      priv: s && actor ? s.priv(actor) : { receipts: null, peek: null },
      canRun: !!v && (s.role === "host" || seats.includes(v.runner)),
      canUndo: !!s && s.role === "host" && s.canUndo(),
      claims: s && s.role === "host" ? s.claims : [],
      relays,
      offline: relays.length > 0 && !relays.some((r) => r.up) && Date.now() - app.openedAt > 6000,
      hostAgo: s ? s.hostAgo() : 0,
      qr: app.qr[app.code] || "",
      joinShort: `${loc.host}${loc.pathname}`.replace(/\/(index\.html)?$/, ""),
      build: env.build || "dev",
      resume: hosting && store.get(`nhf.host.${hosting}`) ? hosting : null,
      slow: Date.now() - app.openedAt > 9000,
      watching: app.ui.watching,
      claiming: app.ui.claiming,
    };
  }

  function render() {
    const c = ctx();
    let html;
    try {
      html = renderApp(c);
    } catch (e) {
      html = `<main class="home"><h1 class="title small">Something broke</h1><p class="lede">Reload the page. The party is saved on the host's phone.</p><p class="fine">${String(e && e.message).replace(/[<>&]/g, "")}</p></main>`;
      if (env.onError) env.onError(e);
    }
    if (html !== app.lastHtml) {
      // Change only what changed. Buttons that stay on screen stay the same
      // elements, so a tap in progress is never lost when someone else's vote
      // lands, and what is typed in a box stays typed.
      morph(root, html);
      app.lastHtml = html;
      if (env.checkPage) {
        // Tests only: the patched page must be exactly the page as written.
        const want = doc.createElement("div");
        want.innerHTML = html;
        if (pageShape(root) !== pageShape(want) && env.onError) env.onError(new Error("The patched page is not the page as written."));
      }
      const fresh = root.querySelector(".vline.fresh");
      if (fresh && fresh.scrollIntoView) fresh.scrollIntoView({ block: "nearest" });
      const themeEl = root.querySelector("[data-theme]");
      const meta = doc.querySelector('meta[name="theme-color"]');
      const theme = themeEl ? themeEl.dataset.theme : "in";
      if (meta) meta.setAttribute("content", theme === "knife" ? "#ffe500" : theme === "in" ? "#ff4d97" : "#000000");
      if (doc.body) doc.body.dataset.theme = theme;
    }
    paintClocks(c.now);
  }

  function paintClocks(now) {
    root.querySelectorAll("[data-clock]").forEach((el) => {
      const left = Number(el.dataset.clock) - now;
      const text = fmt(left);
      if (el.textContent !== text) el.textContent = text;
      el.classList.toggle("hot", left <= 10000);
      el.classList.toggle("over", left <= 0);
    });
  }

  function toast(text) {
    app.ui.toast = text;
    clearTimeout(app.toastTimer);
    app.toastTimer = setTimeout(() => {
      app.ui.toast = null;
      render();
    }, 3400);
    render();
  }

  // ----- sound and buzz -----
  function beep(freq, ms, vol = 0.25) {
    try {
      const AC = win.AudioContext || win.webkitAudioContext;
      if (!AC) return;
      if (!app.audio) app.audio = new AC();
      const a = app.audio;
      if (a.state === "suspended") a.resume();
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = "square";
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + ms / 1000);
      o.connect(g).connect(a.destination);
      o.start();
      o.stop(a.currentTime + ms / 1000);
    } catch {}
  }
  const buzz = (pattern) => {
    try {
      win.navigator.vibrate && win.navigator.vibrate(pattern);
    } catch {}
  };

  function tick() {
    const v = view();
    if (v && v.phase === "suckup" && v.clock) {
      const now = clockNow() + app.session.offset;
      const left = v.clock.endsAt - now;
      const key = `${v.born}:${v.round}`;
      if (app.sfx.key !== key) app.sfx = { key, sec: null, rang: false, cut: false };
      if (left > 0 && left <= 10000) {
        const sec = Math.ceil(left / 1000);
        if (app.sfx.sec !== sec) {
          app.sfx.sec = sec;
          beep(880, 70, 0.12);
        }
      }
      if (left <= 0 && !app.sfx.rang) {
        app.sfx.rang = true;
        if (left > -4000) {
          beep(220, 900, 0.3);
          buzz([300, 100, 300]);
        }
      }
      if (now >= v.cutAt && !app.sfx.cut && v.cutAt > v.clock.endsAt) {
        app.sfx.cut = true;
        if (now - v.cutAt < 4000) {
          beep(220, 900, 0.3);
          buzz([300, 100, 300]);
        }
      }
    }
    render();
  }

  // ----- what a change from the host means for this phone -----
  function onSessionChange() {
    const v = view();
    if (v) {
      const key = `${v.born}:${v.round}:${v.phase}:${v.lc ? v.lc.step : ""}`;
      if (key !== app.phaseKey) {
        app.phaseKey = key;
        Object.assign(app.ui, { picks: [], ballot: [], voteFor: null, cut: null });
        if (["give", "hard", "shot"].includes(app.ui.sheet) && v.phase !== "suckup" && v.phase !== "beef") app.ui.sheet = null;
      }
      // Say what just happened, once.
      const last = v.events[v.events.length - 1];
      if (last && last.i > app.lastEvent) {
        const first = app.lastEvent === 0;
        app.lastEvent = last.i;
        if (!first && EVENT_TOASTS.has(last.kind)) {
          app.ui.toast = last.text;
          clearTimeout(app.toastTimer);
          app.toastTimer = setTimeout(() => {
            app.ui.toast = null;
            render();
          }, 3400);
        }
      }
      // A buzz when it's this phone's turn.
      const c = ctx();
      const need = c.seats.map((id) => needs(v, id, c.now) || "").join(",") + "|" + key;
      if (need !== app.needKey) {
        app.needKey = need;
        if (c.seats.some((id) => needs(v, id, c.now))) buzz(120);
      }
      if (app.ui.claiming && c.seats.length) app.ui.claiming = null;
    }
    render();
  }

  // ----- starting and leaving a party -----
  async function enter(code) {
    await leaveSession();
    app.code = code;
    app.screen = "party";
    app.openedAt = Date.now();
    app.ui = blankUi();
    app.lastEvent = 0;
    app.relay = env.makeRelay ? env.makeRelay() : new MqttRelay(env.connect, env.relays);
    app.relay.onStatus = () => render();
    app.relay.start();
    const hosting = store.get("nhf.hosting") === code;
    app.session = hosting ? new Host({ code, me: app.me, relay: app.relay, store, now: clockNow }) : new Client({ code, me: app.me, relay: app.relay, now: clockNow });
    app.session.onChange = onSessionChange;
    if (!hosting) app.session.onNope = (m) => toast(m);
    await app.session.init();
    onSessionChange();
  }

  async function leaveSession() {
    if (app.session) app.session.stop();
    if (app.relay) app.relay.stop();
    app.session = null;
    app.relay = null;
    app.code = null;
    app.screen = "home";
  }

  function route() {
    const code = decodeURIComponent(loc.hash.replace(/^#/, ""))
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 8);
    if (!code) {
      leaveSession().then(() => {
        app.ui = blankUi();
        render();
      });
      return Promise.resolve();
    }
    if (code === app.code) return Promise.resolve();
    return enter(code).catch((e) => {
      if (env.onError) env.onError(e);
      toast("Couldn't open that party.");
    });
  }

  function newCode() {
    const w = CODE_WORDS[Math.floor(Math.random() * CODE_WORDS.length)];
    return w + String(10 + Math.floor(Math.random() * 90));
  }

  // ----- moves -----
  function move(a, as) {
    const s = session();
    if (!s) return;
    const err = s.role === "host" ? s.do(a, as) : s.do(a);
    if (err) toast(err);
    else render();
  }
  // A move by whoever runs the round. On the host's phone it goes in as the host.
  const run = (a) => move(a, session().role === "host" ? "host" : app.me.id);

  const actions = {
    host() {
      const code = newCode();
      store.set("nhf.hosting", code);
      loc.hash = code;
    },
    resume() {
      loc.hash = store.get("nhf.hosting");
    },
    menu() {
      app.ui.sheet = "menu";
      app.ui.sure = null;
    },
    sheet(d) {
      app.ui.sheet = d.s;
    },
    closeSheet() {
      app.ui.sheet = null;
      app.ui.sure = null;
    },
    leave() {
      const s = session();
      if (s && s.role === "host" && s.state.phase !== "lobby" && s.state.phase !== "done" && app.ui.sure !== "leave") {
        app.ui.sure = "leave";
        toast("That ends the game for everyone. Tap it again to end it.");
        return;
      }
      if (s && s.role === "host") {
        s.reset();
        store.del("nhf.hosting");
      }
      loc.hash = "";
      if (!loc.hash) route();
    },
    start: () => move({ t: "start" }, "host"),
    kick: (d) => move({ t: "removePlayer", id: d.id }, "host"),
    opt(d) {
      app.ui.optsOpen = true;
      move({ t: "opt", [d.k]: Number(d.val) }, "host");
    },
    pickToggle(d) {
      const p = app.ui.picks;
      if (p.includes(d.id)) app.ui.picks = p.filter((x) => x !== d.id);
      else if (p.length < 3) p.push(d.id);
    },
    pickGo() {
      run({ t: "pick", ids: app.ui.picks });
    },
    pickLot() {
      run({ t: "pickLot", ids: app.ui.picks });
    },
    seat(d) {
      Object.assign(app.ui, { asId: d.id, ballot: [], voteFor: null, cut: null });
    },
    seatVote(d) {
      Object.assign(app.ui, { asId: d.id, voteFor: d.id, ballot: [] });
    },
    ballot(d) {
      app.ui.ballot.push(d.id ? d.id : null);
    },
    ballotClear() {
      app.ui.ballot = [];
    },
    drop() {
      const c = ctx();
      const v = c.v;
      const pending = c.seats.filter((id) => needs(v, id, c.now) === "vote");
      const seat = c.seats.length > 1 ? app.ui.voteFor : pending[0];
      if (!seat) return;
      const picks = app.ui.ballot;
      if (v.phase === "lastcall") move({ t: "lcVote", c: picks[0] }, seat);
      else move({ t: "vote", choices: picks }, seat);
      Object.assign(app.ui, { ballot: [], voteFor: null });
      toast("Dropped in.");
    },
    closeVote: () => run({ t: "closeVote" }),
    tie: (d) => run({ t: "tie", id: d.id }),
    tieLots: () => run({ t: "tieLots" }),
    give(d) {
      const c = ctx();
      move({ t: "give", to: d.id }, c.actor);
      app.ui.sheet = null;
    },
    refuse(d) {
      const c = ctx();
      const g = c.v.gifts[Number(d.i)];
      if (!g) return;
      if (c.seats.includes(g.to)) move({ t: "refuse", i: Number(d.i) }, g.to);
      else run({ t: "refuse", i: Number(d.i) });
    },
    peek(d) {
      move({ t: "peek", round: Number(d.r) }, ctx().actor);
    },
    cutPick(d) {
      app.ui.cut = d.id;
    },
    cutGo() {
      const v = view();
      move({ t: "cut", target: app.ui.cut }, v.knife);
      app.ui.cut = null;
    },
    cutFor: (d) => run({ t: "cut", target: d.id }),
    cutLots: () => run({ t: "cutLots" }),
    hard(d) {
      run({ t: "hard", id: d.id, on: !view().hard.includes(d.id) });
    },
    next: () => run({ t: "next" }),
    flipNext: () => run({ t: "flipNext" }),
    flipAll: () => run({ t: "flipNext", all: true }),
    flipDone: () => run({ t: "flipDone" }),
    lcNext: () => run({ t: "lcNext" }),
    again: (d) => move({ t: "again", yes: d.yes === "1" }, d.id),
    undo() {
      session().undo();
      toast("Took back the last step.");
    },
    rematch() {
      session().rematch();
    },
    async copyLog() {
      const text = gameLog(session().state);
      try {
        await win.navigator.clipboard.writeText(text);
        toast("Game log copied.");
      } catch {
        toast("Couldn't copy. Long-press the log in the menu instead.");
      }
    },
    takeSeat(d) {
      const err = session().takeSeat(d.id);
      if (err) toast(err);
    },
    claimYes: (d) => session().approveClaim(Number(d.i), true),
    claimNo: (d) => session().approveClaim(Number(d.i), false),
    gone(d) {
      move({ t: "leave", id: d.id }, "host");
      app.ui.sheet = null;
    },
    claim(d) {
      app.ui.claiming = d.id;
      session().claim(d.id);
    },
    watch() {
      app.ui.watching = true;
    },
    peekSeat(d) {
      const p = view().players.find((x) => x.id === d.id);
      if (!p || !p.favor) return;
      const f = FAVORS[p.favor];
      toast(`${p.name} holds the ${f.name}. ${f.line}`);
    },
  };

  const forms = {
    join(data) {
      const name = String(data.name || "").trim();
      if (!name) return toast("Type a name.");
      store.set("nhf.name", name);
      app.ui.name = name;
      const s = session();
      if (s.role === "host") move({ t: "addPlayer", id: app.me.id, name, pub: app.me.pub }, "host");
      else {
        s.join(name);
        toast("Asking the host to let you in.");
      }
    },
    addLocal(data, form) {
      const name = String(data.name || "").trim();
      if (!name) return;
      const input = form.querySelector("input");
      if (input) input.value = "";
      move({ t: "addPlayer", id: "L" + randomId(8), name, local: true }, "host");
    },
    code(data) {
      const code = String(data.code || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");
      if (code.length < 4) return toast("Type the party code, like TACO 37.");
      loc.hash = code;
    },
  };

  root.addEventListener("click", (e) => {
    const el = e.target.closest ? e.target.closest("[data-a]") : null;
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.a];
    if (!fn) return;
    wake();
    const out = fn({ ...el.dataset });
    if (out && out.then) out.then(render, render);
    render();
  });
  root.addEventListener("submit", (e) => {
    const form = e.target;
    const fn = forms[form.dataset.form];
    if (!fn) return;
    e.preventDefault();
    wake();
    const data = {};
    form.querySelectorAll("input[name]").forEach((i) => (data[i.name] = i.value));
    fn(data, form);
    render();
  });
  // Press and hold to read the Receipts: nothing shows on a phone left lying around.
  const hold = (on) => doc.body && doc.body.classList.toggle("holding", on);
  root.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest("[data-hold]")) hold(true);
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave", "blur"]) win.addEventListener(t, () => hold(false));
  root.addEventListener("contextmenu", (e) => {
    if (e.target.closest && e.target.closest("[data-hold]")) e.preventDefault();
  });

  // Keep the screen on during a party, and catch up the moment the phone wakes.
  async function wake() {
    try {
      if (app.screen === "party" && win.navigator.wakeLock && (!app.wake || app.wake.released)) app.wake = await win.navigator.wakeLock.request("screen");
    } catch {}
  }
  doc.addEventListener("visibilitychange", () => {
    if (doc.visibilityState !== "visible") return;
    wake();
    if (app.relay && app.relay.kick) app.relay.kick();
    if (app.session && app.session.hello) app.session.hello();
    render();
  });

  win.addEventListener("hashchange", () => route());
  app.timer = setInterval(tick, 250);
  await route();
  render();
  return { app, render, route, actions, forms, ctx, stop: () => clearInterval(app.timer) };
}
