// The screens, driven the way a table would: real taps on the real DOM (jsdom),
// with an in-memory stand-in for the relays. One test plays a whole game on one
// phone passed around; one plays it across six separate phones.

import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { boot, morph, pageShape } from "../src/app.js";
import { MemoryHub } from "../src/net.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, label, ms = 8000) {
  const t0 = Date.now();
  for (;;) {
    const out = fn();
    if (out) return out;
    if (Date.now() - t0 > ms) assert.fail(`timed out waiting for: ${label}`);
    await sleep(10);
  }
}

function phone(hub, clock, hash = "") {
  const dom = new JSDOM(`<!doctype html><html><head><meta name="theme-color" content=""></head><body><div id="app"></div></body></html>`, {
    url: `https://example.test/nohardfeelings/${hash ? "#" + hash : ""}`,
    pretendToBeVisual: true,
  });
  const win = dom.window;
  const errors = [];
  const root = win.document.getElementById("app");
  const ready = boot({
    root,
    window: win,
    makeRelay: () => hub.relay(),
    qr: () => "<svg></svg>",
    build: "test",
    now: () => clock.t,
    checkPage: true,
    onError: (e) => errors.push(e),
  });
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const tap = (el) => el.dispatchEvent(new win.MouseEvent("click", { bubbles: true, cancelable: true }));
  const submit = (formName, value) => {
    const form = $(`form[data-form="${formName}"]`);
    assert.ok(form, `form ${formName} is on screen`);
    form.querySelector("input").value = value;
    form.dispatchEvent(new win.Event("submit", { bubbles: true, cancelable: true }));
  };
  return { win, root, ready, errors, $, $$, tap, submit, text: () => root.textContent };
}

// One sensible tap on this phone, if there is one. Returns what it did.
function step(p) {
  const { $, $$, tap } = p;
  const on = (sel) => $$(sel).filter((el) => !el.disabled);
  let el;
  if ((el = on('[data-a="drop"]')[0])) return tap(el), "drop";
  if ((el = on('.stage [data-a="ballot"]')[0])) return tap(el), "ballot";
  if ((el = on('[data-a="seatVote"]')[0])) return tap(el), "seatVote";
  if ((el = on('[data-a="pickGo"]')[0])) return tap(el), "pickGo";
  if ((el = on('[data-a="pickToggle"]:not(.sel)')[0]) && $$('[data-a="pickToggle"].sel').length < 3) return tap(el), "pickToggle";
  if ((el = on('[data-a="tie"]')[0])) return tap(el), "tie";
  if ((el = on('[data-a="cutGo"]')[0])) return tap(el), "cutGo";
  if ((el = on('[data-a="cutPick"]:not(.sel)')[0]) && !$('[data-a="cutPick"].sel')) return tap(el), "cutPick";
  if ((el = on('.stage [data-a="seat"]')[0])) return tap(el), "seat";
  if ((el = on('[data-a="next"]')[0])) return tap(el), "next";
  if ((el = on('[data-a="flipDone"]')[0])) return tap(el), "flipDone";
  if ((el = on('[data-a="flipNext"]')[0])) return tap(el), "flipNext";
  if ((el = on('[data-a="lcNext"].go')[0])) return tap(el), "lcNext";
  if ((el = on('[data-a="again"]')[0])) return tap(el), "again";
  return null;
}

test("the page is patched in place: right every time, and a button stays the same button", () => {
  const doc = new JSDOM("<!doctype html><div id=a></div>").window.document;
  const root = doc.getElementById("a");
  const show = (html) => {
    morph(root, html);
    const want = doc.createElement("div");
    want.innerHTML = html;
    assert.equal(pageShape(root), pageShape(want));
  };
  // A clock and a box of buttons are both plain <div>s; one must never be taken for the other.
  show(`<h2>Sam is dead</h2><p class="kill">x</p><h3>Any beef?</h3><div class="clock small" data-clock="5">0:10</div><p>Broken: Jess</p>
    <div class="runner"><p>MC</p><div class="row"><button data-a="next">Do the Flip</button></div></div>`);
  show(`<h2>The Receipts come out</h2><p>Every vote</p>
    <div class="paper tape"><p>the receipts are coming out</p></div>
    <div class="runner"><p>MC</p><div class="row"><button data-a="flipAll">Rest</button><button data-a="flipNext">Read the next vote</button></div></div>`);
  assert.ok(root.querySelector('[data-a="flipNext"]'), "the MC's buttons are on the page");
  assert.equal(root.querySelector("[data-clock]"), null, "and the old clock is gone");
  // A button that appears beside another doesn't replace it, and neither does one that leaves.
  show(`<div class="row"><button data-a="drop" disabled>Drop it in</button></div>`);
  const drop = root.querySelector('[data-a="drop"]');
  show(`<div class="row"><button data-a="ballotClear">Start over</button><button data-a="drop">Drop it in</button></div>`);
  assert.equal(root.querySelector('[data-a="drop"]'), drop);
  assert.equal(drop.disabled, false);
  show(`<div class="row"><button data-a="drop" disabled>Drop it in</button></div>`);
  assert.equal(root.querySelector('[data-a="drop"]'), drop);
  // Names leave a list from the middle; the ones that stay are the same elements.
  show(`<div><button data-a="seatVote" data-id="a">A</button><button data-a="seatVote" data-id="b">B</button><button data-a="seatVote" data-id="c">C</button></div><p>0 of 3</p><div class="clock" data-clock="9">0:09</div>`);
  const c = root.querySelector('[data-id="c"]');
  root.querySelector("[data-clock]").textContent = "0:07";
  show(`<div><button data-a="seatVote" data-id="a">A</button><button data-a="seatVote" data-id="c">C</button></div><p>1 of 3</p><div class="clock" data-clock="9">0:00</div>`);
  assert.equal(root.querySelector('[data-id="c"]'), c);
  assert.equal(root.querySelector("[data-clock]").textContent, "0:07", "a running clock keeps its digits");
  // What is typed in a box stays typed.
  show(`<form data-form="join"><input name="name" value=""><button>Join</button></form>`);
  root.querySelector("input").value = "Mo";
  show(`<p>Someone joined</p><form data-form="join"><input name="name" value=""><button>Join</button></form>`);
  assert.equal(root.querySelector("input").value, "Mo");
});

test("one phone, passed around: a whole game by taps", async () => {
  const hub = new MemoryHub();
  const clock = { t: 5_000_000 };
  const p = phone(hub, clock);
  const { app } = await p.ready;
  assert.match(p.text(), /no hard\s*feelings/);
  p.tap(p.$('[data-a="host"]'));
  await until(() => p.$(".code"), "the lobby with its code");
  assert.ok(p.$(".qr svg"), "a QR code to join");
  p.submit("join", "Moth");
  for (const n of ["Jess", "Sam", "Dee", "Ben", "Fay"]) p.submit("addLocal", n);
  await until(() => p.$$(".guests li").length === 6, "six on the list");
  assert.match(p.text(), /It flips at 3 dead/);
  p.tap(p.$('[data-a="start"]'));
  await until(() => app.session.state.phase !== "lobby", "the game starts");
  assert.ok(p.$(".steps .now"), "the five steps are on screen");
  assert.ok(p.$(".seats"), "seat tabs for a shared phone");

  let gave = false;
  let refused = false;
  let peeked = false;
  let guard = 0;
  while (app.session.state.phase !== "done" || p.$('[data-a="again"]')) {
    assert.ok(guard++ < 3000, `stuck in ${app.session.state.phase}`);
    const s = app.session.state;
    // During Suck Up: give one Favor by taps, turn one down, then let the clock run out.
    if (s.phase === "suckup" && clock.t < s.clock.endsAt) {
      const giveBtn = p.$('.mebar [data-a="sheet"][data-s="give"]');
      if (!gave && giveBtn) {
        p.tap(giveBtn);
        const slab = p.$$('.sheet [data-a="give"]').find((b) => !b.disabled);
        assert.ok(slab, "someone to give the Favor to");
        p.tap(slab);
        gave = true;
        assert.equal(app.session.state.gifts.length, 1);
        assert.match(p.text(), /gave/);
        continue;
      }
      const no = p.$('[data-a="refuse"]');
      if (gave && !refused && no) {
        p.tap(no);
        refused = true;
        assert.equal(app.session.state.gifts[0].refused, true);
        continue;
      }
      clock.t = s.cutAt + 50;
      app.session.onChange();
      continue;
    }
    // A dead seat reads the Receipts once, behind the press-and-hold cover.
    if (!peeked && s.phase === "beef" && s.dead.length && !s.flipped) {
      const dead = s.dead[0];
      const tab = p.$$('.seats [data-a="seat"]').find((b) => b.dataset.id === dead);
      if (tab) {
        p.tap(tab);
        const open = p.$('.mebar [data-a="sheet"][data-s="receipts"]');
        assert.ok(open, "a dead seat can open the Receipts");
        p.tap(open);
        assert.ok(p.$(".sheet .hold .cover"), "covered until pressed");
        assert.ok(p.$(".sheet .grid"), "the grid of who voted for whom");
        p.tap(p.$('.sheet [data-a="closeSheet"]'));
        peeked = true;
        continue;
      }
    }
    const did = step(p);
    if (!did) {
      clock.t += 1000;
      app.session.onChange();
      await sleep(1);
    }
    assert.deepEqual(p.errors, []);
  }
  assert.ok(gave && refused && peeked);
  assert.match(p.text(), /wins/);
  assert.match(p.text(), /Play again tomorrow: \d yes/);
  assert.ok(p.$('[data-a="copyLog"]'));
  // Everything is saved on the phone: a reload comes back to the same game.
  const saved = p.win.localStorage.getItem(`nhf.host.${app.code}`);
  assert.ok(saved && JSON.parse(saved).state.phase === "done");
  (await p.ready).stop();
  app.session.stop();
});

test("six phones: join by code, play to the end, only the dead see the Receipts", async () => {
  const hub = new MemoryHub();
  const clock = { t: 9_000_000 };
  const host = phone(hub, clock);
  const h = await host.ready;
  host.tap(host.$('[data-a="host"]'));
  await until(() => host.$(".code"), "the host's lobby");
  const code = h.app.code;
  host.submit("join", "Moth");
  const guests = [];
  for (const n of ["Jess", "Sam", "Dee", "Ben", "Fay"]) {
    const g = phone(hub, clock, code);
    await g.ready;
    await until(() => g.$('form[data-form="join"]'), `${n} sees the guest list`);
    g.submit("join", n);
    guests.push(g);
  }
  await until(() => host.$$(".guests li").length === 6, "everyone on the host's list");
  for (const g of guests) await until(() => /You're in/.test(g.text()), "guest is told they're in");
  host.tap(host.$('[data-a="start"]'));
  const all = [host, ...guests];
  const apps = [];
  for (const p of all) apps.push((await p.ready).app);
  await until(() => apps.every((a) => a.session.view && a.session.view.phase !== "lobby"), "every phone sees the game start");

  let guard = 0;
  const state = () => h.app.session.state;
  while (state().phase !== "done") {
    assert.ok(guard++ < 4000, `stuck in ${state().phase}`);
    const s = state();
    // Before the Flip, the phone of anyone still in never has a vote on it.
    if (!s.flipped && s.phase !== "flip") {
      for (let i = 1; i < all.length; i++) {
        const a = apps[i];
        const me = s.players.find((x) => x.id === a.me.id);
        if (me && me.alive && a.session.view && a.session.view.born === s.born) {
          assert.equal(a.session.privView.receipts, null);
          assert.deepEqual(a.session.view.receipts, []);
          assert.equal(all[i].$('[data-s="receipts"]'), null, "no Receipts button for a player still in");
        }
      }
    }
    if (s.phase === "suckup" && clock.t < s.cutAt) {
      clock.t = s.cutAt + 50;
      for (const a of apps) a.session.onChange();
      await sleep(5);
      continue;
    }
    let did = false;
    for (const p of all) if (step(p)) did = true;
    await sleep(did ? 4 : 12);
    if (!did) clock.t += 500;
    for (const p of all) assert.deepEqual(p.errors, []);
  }
  for (const p of all) await until(() => /wins/.test(p.text()), "every phone shows the winner");
  // A dead player's phone held the Receipts before the Flip.
  assert.ok(guests.some((g) => g.$('[data-s="receipts"]')), "the Receipts are open to all at the end");
  for (const p of all) (await p.ready).stop();
  for (const a of apps) a.session.stop();
});

test("a phone that opens the link after the game started can watch, or ask for a seat", async () => {
  const hub = new MemoryHub();
  const clock = { t: 1_000_000 };
  const host = phone(hub, clock);
  const h = await host.ready;
  host.tap(host.$('[data-a="host"]'));
  await until(() => host.$(".code"), "lobby");
  host.submit("join", "Moth");
  for (const n of ["A", "B", "C", "D"]) host.submit("addLocal", n);
  host.tap(host.$('[data-a="start"]'));
  await until(() => h.app.session.state.phase !== "lobby", "started");
  const late = phone(hub, clock, h.app.code);
  const l = await late.ready;
  await until(() => /already started/.test(late.text()), "the late phone is told");
  const seat = h.app.session.state.players.find((x) => x.local);
  late.tap(late.$$('[data-a="claim"]').find((b) => b.dataset.id === seat.id));
  await until(() => h.app.session.claims.length === 1, "the host is asked");
  await until(() => /A new phone wants a seat/.test(host.text()), "the host sees a banner");
  host.tap(host.$('.banner [data-a="sheet"]'));
  host.tap(host.$('[data-a="claimYes"]'));
  await until(() => l.app.session.joined, "the late phone has the seat");
  await until(() => late.$(".mebar .you"), "and shows its player");
  assert.match(late.$(".mebar .you").textContent, new RegExp(seat.name));
  assert.deepEqual(late.errors, []);
  assert.deepEqual(host.errors, []);
  h.stop();
  l.stop();
  h.app.session.stop();
  l.app.session.stop();
});
