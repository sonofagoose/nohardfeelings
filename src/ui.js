// Every screen, as a function from what this phone knows to a string of HTML.
// Nothing here changes the game: taps come back through data-a attributes and
// app.js turns them into moves.

import { GAME, STEPS, FAVORS, CLOCK, LIMITS, HOW_TO, HOW_TO_MORE } from "./names.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const fmt = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const who = (v, id) => v.players.find((p) => p.id === id);
const nm = (v, id) => esc(who(v, id)?.name ?? "?");
const list = (v, ids) => {
  const n = ids.map((id) => nm(v, id));
  return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n.at(-1)}`;
};
const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;

// Suck Up turns into Smoke Break and then Cut by the clock alone, so a sleeping
// host phone can't hold the round up.
export function stepNow(v, now) {
  if (v.phase !== "suckup") return v.phase;
  if (now < v.clock.endsAt) return "suckup";
  if (now < v.cutAt) return "smoke";
  return "cut";
}
export const stalled = (v, now) => v.phase === "suckup" && now >= v.cutAt + CLOCK.stall * 1000;

// What a seat has to do right now, if anything.
export function needs(v, id, now) {
  const p = who(v, id);
  if (!p) return null;
  if (v.phase === "vote" && v.voters.includes(id) && !v.late.includes(id) && !v.voted.includes(id)) return "vote";
  if (v.phase === "late" && v.late.includes(id) && !v.voted.includes(id)) return "vote";
  if (v.phase === "lastcall" && v.lc.step === "vote" && !p.alive && !p.gone && !v.lc.voted.includes(id)) return "vote";
  if (stepNow(v, now) === "cut" && v.knife === id) return "cut";
  return null;
}

const clockEl = (endsAt, cls = "") => `<div class="clock ${cls}" data-clock="${endsAt}" aria-live="off">0:00</div>`;

const btn = (a, label, { cls = "", data = {}, off = false } = {}) =>
  `<button class="btn ${cls}" data-a="${a}" ${Object.entries(data)
    .map(([k, val]) => `data-${k}="${esc(val)}"`)
    .join(" ")} ${off ? "disabled" : ""}>${label}</button>`;

function seatLine(v, p) {
  return `<span class="num">${p.n}</span><span class="nm">${esc(p.name)}</span>`;
}

// ---------- the table: everyone, at a glance ----------

function table(c) {
  const { v, now } = c;
  const step = stepNow(v, now);
  const chips = v.players
    .map((p) => {
      const marks = [];
      if (v.knife === p.id && v.phase !== "lobby") marks.push("🔪");
      if (v.shield === p.id) marks.push("🛡️");
      if (v.prot.includes(p.id)) marks.push("🚗");
      if (v.mc === p.id) marks.push("🎤");
      else if (!v.mc && v.picker === p.id && v.phase !== "lobby") marks.push("🎤");
      if (v.hard.includes(p.id)) marks.push("💔");
      const voting = v.phase === "vote" || v.phase === "late" || (v.phase === "lastcall" && v.lc.step === "vote");
      const votedList = v.phase === "lastcall" ? v.lc.voted : v.voted;
      const isVoter = v.phase === "lastcall" ? !p.alive && !p.gone : v.voters.includes(p.id);
      let vote = "";
      if (voting && isVoter) vote = votedList.includes(p.id) ? `<span class="vd in">in</span>` : `<span class="vd">…</span>`;
      const fav = p.favor && p.alive ? `<span class="fav ${p.gave || (p.favor === "dd" && p.ddSpent) || (p.favor === "shot" && v.flipped) ? "used" : ""}" title="${esc(FAVORS[p.favor].name)}">${FAVORS[p.favor].icon}</span>` : "";
      const cls = ["chip", p.alive ? "in" : "dead", p.id === c.actor ? "me" : "", v.cands.includes(p.id) && (step === "vote" || step === "late" || step === "tie") ? "up" : ""].join(" ");
      return `<button class="${cls}" data-a="peekSeat" data-id="${p.id}">${seatLine(v, p)}${fav}<span class="marks">${marks.join("")}</span>${vote}</button>`;
    })
    .join("");
  return `<section class="table" aria-label="Everyone at the table">${chips}</section>`;
}

// ---------- header ----------

function header(c) {
  const { v, now } = c;
  const step = stepNow(v, now);
  const at = { pick: 0, vote: 1, late: 1, tie: 1, suckup: 2, smoke: 2, cut: 3, beef: 4 }[step];
  let right = "";
  if (v.phase === "lastcall" || v.phase === "done" || v.phase === "lobby") right = "";
  else if (v.flipped) right = "The Afterparty votes now";
  else if (v.phase === "flip") right = "";
  else {
    const left = Math.max(0, v.flipAt - v.dead.length);
    right = left > 0 ? `${left} more dead and it flips` : "The Flip is next";
  }
  const title = v.phase === "lobby" ? "The guest list" : v.phase === "flip" ? "The Flip" : v.phase === "lastcall" ? "Last Call" : v.phase === "done" ? "It's over" : `Round ${v.round}`;
  const rail =
    at == null
      ? ""
      : `<ol class="steps">${STEPS.map((s, i) => `<li class="${i === at ? "now" : i < at ? "done" : ""} ${v.flipped && i === 0 ? "skip" : ""}">${s.name}</li>`).join("")}</ol>`;
  return `<header class="top">
    <div class="bar"><h1 class="where">${title}</h1><span class="note">${right}</span>${btn("menu", "Menu", { cls: "quiet menu" })}</div>
    ${rail}
  </header>`;
}

// ---------- the Receipts ----------

const voteWord = (v, id) => (id == null ? "blank" : nm(v, id));

function receiptGrid(v, recs) {
  if (!recs.length) return `<div class="paper"><p class="pline">Nothing on the Receipts yet.</p></div>`;
  const cols = recs.map((r) => (r.round === "lastcall" ? "Last" : `R${r.round}`));
  const rows = v.players
    .map((p) => {
      const cells = recs
        .map((r) => {
          const mine = r.votes.filter((x) => x.v === p.id);
          if (!mine.length) return `<td class="none"></td>`;
          return `<td>${mine.map((x) => voteWord(v, x.c)).join(" + ")}${r.late && r.late.includes(p.id) ? "*" : ""}</td>`;
        })
        .join("");
      return `<tr><th>${esc(p.name)}</th>${cells}</tr>`;
    })
    .join("");
  const foot = (label, key) => `<tr class="foot"><th>${label}</th>${recs.map((r) => `<td>${r[key] ? nm(v, r[key]) : ""}</td>`).join("")}</tr>`;
  const anyLate = recs.some((r) => r.late && r.late.length);
  return `<div class="paper">
    <p class="phead">${esc(GAME.title)}</p>
    <p class="pline">who voted for whom</p>
    <div class="pscroll"><table class="grid"><thead><tr><th></th>${cols.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows}</tbody>
    <tfoot>${foot("knife", "knife")}${foot("shield", "shield")}${foot("cut", "cut")}</tfoot></table></div>
    ${anyLate ? `<p class="pline">* voted last, after the count</p>` : ""}
    <p class="pline">thank you, come again</p>
  </div>`;
}

function receiptLines(v, recs, newest = false) {
  const out = recs
    .map((r, ri) => {
      const lines = r.votes
        .map((x, i) => {
          const fresh = newest && ri === recs.length - 1 && i === r.votes.length - 1;
          return `<p class="vline ${fresh ? "fresh" : ""}"><span>${nm(v, x.v)}</span><i></i><span>${voteWord(v, x.c)}</span></p>`;
        })
        .join("");
      const done = !r.partial && r.knife ? `<p class="pline">knife ${nm(v, r.knife)}, ${r.shield ? `shield ${nm(v, r.shield)}` : "no shield"}, cut ${r.cut ? nm(v, r.cut) : "nobody yet"}</p>` : "";
      return `<p class="pround">${r.round === "lastcall" ? "Last Call" : `Round ${r.round}`}</p>${lines}${done}`;
    })
    .join("");
  return `<div class="paper tape"><p class="phead">${esc(GAME.title)}</p>${out || `<p class="pline">the receipts are coming out</p>`}</div>`;
}

// ---------- stage: the one thing happening now ----------

function tally(v) {
  if (!v.tally) return "";
  const max = Math.max(1, ...Object.values(v.tally));
  return `<div class="tally">${v.cands
    .map((id) => {
      const n = v.tally[id] ?? 0;
      const mark = v.knife === id ? "🔪" : v.shield === id ? "🛡️" : "";
      return `<div class="trow"><span class="tname">${nm(v, id)} ${mark}</span><span class="tbar"><i style="width:${(n / max) * 100}%"></i></span><span class="tnum">${n}</span></div>`;
    })
    .join("")}</div>`;
}

function ballot(c, id, cands, count, label) {
  const { v, ui } = c;
  const picks = ui.ballot || [];
  const at = Math.min(picks.length, count - 1);
  const full = picks.length >= count;
  const p = who(v, id);
  const slabs = cands
    .map((cid) => {
      const self = cid === id;
      const sel = picks.filter((x) => x === cid).length;
      return `<button class="slab ${sel ? "sel" : ""}" data-a="ballot" data-id="${cid}" ${self || full ? "disabled" : ""}>${seatLine(v, who(v, cid))}${self ? `<span class="hint">that's you</span>` : sel ? `<span class="hint">${sel > 1 ? "both votes" : "your vote"}</span>` : ""}</button>`;
    })
    .join("");
  const blankSel = picks.filter((x) => x === null).length;
  const blank = v.phase === "lastcall" ? "" : `<button class="slab thin ${blankSel ? "sel" : ""}" data-a="ballot" data-id="" ${full ? "disabled" : ""}>Leave it blank${blankSel ? `<span class="hint">${blankSel > 1 ? "both votes" : "your vote"}</span>` : ""}</button>`;
  return `<h2 class="big">${label}</h2>
    ${count > 1 ? `<p class="sub">${esc(p.name)}, you hold a Plus-One: ${count} votes. ${full ? "Both picked." : `Pick vote ${at + 1} of ${count}.`}</p>` : c.seats.length > 1 ? `<p class="sub">${esc(p.name)}'s vote. Nobody else looks.</p>` : `<p class="sub">Nobody sees this but the dead.</p>`}
    <div class="slabs">${slabs}${blank}</div>
    <div class="row">${picks.length ? btn("ballotClear", "Start over", { cls: "quiet" }) : ""}${btn("drop", "Drop it in", { cls: "go", off: !full })}</div>`;
}

function passGate(c, ids, what) {
  const { v } = c;
  return `<h2 class="big">Pass the phone</h2><p class="sub">${what} Tap your own name, and only yours.</p>
    <div class="slabs">${ids.map((id) => `<button class="slab" data-a="seatVote" data-id="${id}">${seatLine(v, who(v, id))}</button>`).join("")}</div>`;
}

function giftsNow(c) {
  const { v, now } = c;
  if (!v.gifts.length) return "";
  const open = stepNow(v, now) === "suckup";
  return `<ul class="gifts">${v.gifts
    .map((g, i) => {
      if (g.refused) return "";
      const f = FAVORS[g.f];
      const canNo = open && (c.seats.includes(g.to) || c.canRun);
      return `<li><span>${f.icon} ${nm(v, g.from)} gave ${nm(v, g.to)} the ${f.name}${g.wasted ? " (wasted on the dead)" : ""}</span>${canNo ? btn("refuse", c.seats.includes(g.to) ? "No thanks" : "Take it back", { cls: "tiny", data: { i } }) : ""}</li>`;
    })
    .join("")}</ul>`;
}

function runnerBox(c, inner, note = "") {
  if (!c.canRun || !inner) return "";
  const v = c.v;
  const runner = who(v, v.runner);
  const self = c.actor === v.runner;
  const label = self ? `${v.mc ? "You're the MC." : "You're the acting MC this round."}` : `${esc(runner?.name ?? "The MC")} ${v.mc ? "is the MC" : "is the acting MC this round"}. This phone can run it for them.`;
  return `<div class="runner"><p class="rlabel">${label} ${note}</p><div class="row wrap">${inner}</div></div>`;
}

function stage(c) {
  const { v, now, ui, actor } = c;
  const me = who(v, actor);
  const step = stepNow(v, now);
  const multi = c.seats.length > 1;
  const pendingVotes = c.seats.filter((id) => needs(v, id, now) === "vote");
  const votingFor = multi ? (pendingVotes.includes(ui.voteFor) ? ui.voteFor : null) : pendingVotes[0] ?? null;

  switch (step) {
    case "pick": {
      const runner = who(v, v.runner);
      const crash = v.crashers.length ? `<p class="sub">${list(v, v.crashers)} crashed the party and ${v.crashers.length > 1 ? "are" : "is"} up as well.</p>` : "";
      let out = "";
      if (c.canRun) {
        const picks = ui.picks.filter((id) => v.pickable.includes(id));
        const over = now >= v.clock.endsAt;
        out = `<h2 class="big">Pick three for the Knife</h2>
          <p class="sub">${c.actor === v.runner ? "Your call." : `${esc(runner.name)}'s call${v.mc ? "" : ", as acting MC this round"}. Tap them in as they're named.`} ${v.lastKnife ? `Not ${nm(v, v.lastKnife)}, who held it last round.` : c.actor === v.runner ? "You can't pick yourself." : `Not ${esc(runner.name)}.`}</p>
          ${clockEl(v.clock.endsAt, "small")}
          <div class="slabs two">${v.pickable.map((id) => `<button class="slab ${picks.includes(id) ? "sel" : ""}" data-a="pickToggle" data-id="${id}">${seatLine(v, who(v, id))}</button>`).join("")}</div>
          ${crash}
          <div class="row">${over ? btn("pickLot", "Time's up: draw the rest", { cls: "quiet" }) : ""}${btn("pickGo", `Those three`, { cls: "go", off: picks.length !== 3 })}</div>`;
      } else {
        out = `<h2 class="big">${esc(runner.name)} picks three</h2><p class="sub">Three of you go up for the Knife. ${v.lastKnife ? `Not ${nm(v, v.lastKnife)}, who held it last round.` : ""}</p>${clockEl(v.clock.endsAt, "small")}${crash}`;
      }
      return out;
    }

    case "vote":
    case "late": {
      let out = "";
      const count = (id) => 1 + (v.extra[id] || 0);
      if (votingFor) {
        out = ballot(c, votingFor, v.cands, count(votingFor), step === "late" ? "Fashionably late. Who gets the Knife?" : "Who gets the Knife?");
      } else if (multi && pendingVotes.length) {
        out = passGate(c, pendingVotes, step === "late" ? "The late vote." : "Time to vote.");
      } else if (step === "late") {
        out = `<h2 class="big">${list(v, v.late.filter((id) => !v.voted.includes(id)))} votes last</h2><p class="sub">Fashionably late: 15 seconds, with the count in plain sight.</p>`;
      } else if (me && v.voters.includes(actor) && v.late.includes(actor)) {
        out = `<h2 class="big">You're fashionably late</h2><p class="sub">You vote after the count is up. Watch how it lands, then pick.</p>`;
      } else if (me && v.voters.includes(actor)) {
        out = `<h2 class="big">Your vote is in</h2><p class="sub">Lie about it if you like. The dead will know.</p>`;
      } else if (v.flipped) {
        out = `<h2 class="big">The Afterparty is voting</h2><p class="sub">${me && me.alive ? "You can only talk now. Up for the Knife: " : "Up for the Knife: "}${list(v, v.cands)}.</p>`;
      } else {
        out = `<h2 class="big">They're voting</h2><p class="sub">Up for the Knife: ${list(v, v.cands)}. It'll be on the Receipts in a minute.</p>`;
      }
      const inN = v.voters.filter((id) => v.voted.includes(id)).length;
      if (!v.flipped && step === "vote" && v.pickable.length && v.pickable.length <= 3) out += `<p class="fine">Only ${list(v, v.pickable)} could be picked, so nobody had to pick.</p>`;
      out += `<p class="count">${inN} of ${v.voters.length} in</p>${step === "late" ? tally(v) : ""}${clockEl(v.clock.endsAt, "small")}`;
      out += runnerBox(c, btn("closeVote", step === "late" ? "Close the late vote" : "Close the vote", { cls: "quiet" }), "Anyone who hasn't voted goes down as blank.");
      return out;
    }

    case "tie": {
      const ids = v.tie.ids;
      const rule = v.flipped
        ? "Players still in who aren't tied point at one, on three. Still level, the MC picks."
        : v.mc
          ? "The Afterparty points at one, on three. Still level, the players still in who aren't tied do. Still level, the MC picks."
          : "Everyone who isn't tied points at one, on three. Still level, draw lots.";
      return `<h2 class="big">Tie for the Knife</h2><p class="sub">${list(v, ids)}. ${rule}</p>${tally(v)}
        ${runnerBox(c, ids.map((id) => btn("tie", `${nm(v, id)} takes it`, { data: { id } })).join("") + btn("tieLots", "Draw lots", { cls: "quiet" }), "Tap in how the hands went.")}`;
    }

    case "suckup": {
      const k = who(v, v.knife);
      let head;
      if (actor === v.knife) head = `<h2 class="big">You hold the Knife</h2><p class="sub">Let them beg. You cut when the clock runs out, not before.</p>`;
      else if (actor === v.shield) head = `<h2 class="big">You hold the Shield</h2><p class="sub">${esc(k.name)} can't cut you this round. Enjoy it.</p>`;
      else if (me && !me.alive) head = `<h2 class="big">Go stir it up</h2><p class="sub">${esc(k.name)} holds the Knife. You know how they voted. They don't.</p>`;
      else head = `<h2 class="big">Suck up to ${esc(k.name)}</h2><p class="sub">${v.shield ? `${nm(v, v.shield)} holds the Shield and is safe.` : "No Shield this round."} Anyone else can go.</p>`;
      return `${head}${clockEl(v.clock.endsAt)}${tally(v)}${giftsNow(c)}`;
    }

    case "smoke": {
      const idx = Math.min(v.smoke.length - 1, Math.floor((now - v.clock.endsAt) / (CLOCK.smoke * 1000)));
      const with_ = v.smoke[idx];
      return `<h2 class="big">Smoke break</h2><p class="sub">${nm(v, with_)} and ${nm(v, v.knife)}, alone. Everyone else, out of earshot.</p>${clockEl(v.clock.endsAt + (idx + 1) * CLOCK.smoke * 1000)}`;
    }

    case "cut": {
      const k = who(v, v.knife);
      const late = stalled(v, now);
      const mine = c.seats.includes(v.knife) && (!multi || actor === v.knife);
      let out;
      if (mine) {
        out = `<h2 class="big">Time. Who goes?</h2><p class="sub">Say it out loud, then tap it.</p>
          <div class="slabs">${v.cuttable.map((id) => `<button class="slab ${ui.cut === id ? "sel" : ""}" data-a="cutPick" data-id="${id}">${seatLine(v, who(v, id))}</button>`).join("")}</div>
          ${ui.cut && v.cuttable.includes(ui.cut) ? `<div class="row">${btn("cutGo", `Cut ${nm(v, ui.cut)}. ${GAME.killLine}`, { cls: "go" })}</div>` : ""}`;
      } else if (multi && c.seats.includes(v.knife)) {
        out = `<h2 class="big">Time. ${esc(k.name)} cuts</h2><p class="sub">Pass the phone to ${esc(k.name)}.</p><div class="row">${btn("seat", `I'm ${esc(k.name)}`, { cls: "go", data: { id: v.knife } })}</div>`;
      } else {
        out = `<h2 class="big">Time. ${esc(k.name)} cuts</h2><p class="sub">${late ? "The Knife is stalling. The MC names the cut, and it still counts as the Knife's." : "Ten seconds to name someone."}</p>`;
      }
      // The MC's way to name the cut: always there once the Knife stalls, and
      // on the host's phone for a Knife on another phone who said it out loud.
      // Never beside the Knife's own buttons.
      if (!mine && (late || (c.role === "host" && !c.seats.includes(v.knife)))) {
        out += runnerBox(
          c,
          v.cuttable.map((id) => btn("cutFor", `Cut ${nm(v, id)}`, { cls: "quiet", data: { id } })).join("") + btn("cutLots", "Draw lots", { cls: "quiet" }),
          late ? "The Knife stalled: name the cut." : "If the Knife said it out loud, tap it in here."
        );
      }
      return out;
    }

    case "beef": {
      const lc = v.lastCut;
      const t = lc ? who(v, lc.target) : null;
      const iAmCut = lc && lc.target === actor;
      const inN = v.players.filter((p) => p.alive).length;
      const nextLabel = inN <= 2 ? "Start Last Call" : !v.flipped && v.dead.length >= v.flipAt ? "Do the Flip" : "Next round";
      const how = !lc ? "" : lc.how === "lots" ? "Drawn by lot. " : lc.how === "stall" ? "Named by the MC for a stalling Knife. " : "";
      const head = !lc
        ? `<h2 class="big">Any beef?</h2>`
        : iAmCut
          ? `<h2 class="huge">You're dead</h2><p class="kill">${GAME.killLine}</p><p class="sub">Welcome to the Afterparty. ${v.flipped ? "You vote now." : "You can read the Receipts now. Say anything about them, true or not. Never show your screen."}${lc.firstDead ? " You're the MC: you run the rounds from here." : ""}</p>`
          : `<h2 class="huge">${esc(t.name)} is dead</h2><p class="kill">${GAME.killLine}</p>${how || lc.firstDead ? `<p class="sub">${how}${lc.firstDead ? `${esc(t.name)} is the MC now and runs the rounds.` : ""}</p>` : ""}`;
      const hard = v.hard.length ? `<p class="sub">Broken Pinkies so far: ${list(v, v.hard)}.</p>` : "";
      return `${head}<h3 class="mid">Any beef?</h3><p class="sub">A broken promise? Say it now. The Afterparty rules by thumbs.</p>${clockEl(v.clock.endsAt, "small")}${hard}
        ${runnerBox(c, btn("sheet", "Mark a broken Pinky", { cls: "quiet", data: { s: "hard" } }) + btn("next", nextLabel, { cls: "go" }))}`;
    }

    case "flip": {
      const done = v.flip.idx >= v.flip.total;
      return `<h2 class="big">The Receipts come out</h2><p class="sub">${done ? "That's every vote. The dead do the voting from here." : "Every vote of every round, read out loud by the MC."}</p>
        ${receiptLines(v, v.receipts, true)}
        ${runnerBox(c, done ? btn("flipDone", "Hand the vote to the Afterparty", { cls: "go" }) : btn("flipAll", "Rest of this round", { cls: "quiet" }) + btn("flipNext", "Read the next vote", { cls: "go" }), `${v.flip.idx} of ${v.flip.total} read.`)}`;
    }

    case "lastcall": {
      const lc = v.lc;
      const [a, b] = lc.order;
      const js = v.dead.filter((id) => !who(v, id).gone);
      if (lc.step === "speech") {
        const sp = lc.order[lc.i];
        return `<h2 class="big">${nm(v, sp)} speaks</h2><p class="sub">One minute. Why you, and not ${nm(v, lc.order[1 - lc.i])}?</p>${clockEl(v.clock.endsAt)}
          ${runnerBox(c, btn("lcNext", lc.i === 0 ? `${nm(v, b)}'s turn` : "On to the questions", { cls: "go" }))}`;
      }
      if (lc.step === "questions") {
        const one = v.opts.qClock > 0;
        const j = js[lc.i];
        return `<h2 class="big">${one ? "The dead ask" : `${nm(v, j)} asks`}</h2><p class="sub">${one ? "Any of the dead, any question, until the clock runs out." : `One question, to ${nm(v, a)}, ${nm(v, b)} or both. 30 seconds to answer.`} The Receipts are open: check anything.</p>${clockEl(v.clock.endsAt)}
          ${runnerBox(c, btn("lcNext", one || lc.i >= js.length - 1 ? "On to the vote" : `${nm(v, js[lc.i + 1])}'s question`, { cls: "go" }))}`;
      }
      if (lc.step === "vote") {
        let out;
        if (votingFor) out = ballot(c, votingFor, lc.order, 1, "Who wins?");
        else if (multi && pendingVotes.length) out = passGate(c, pendingVotes, "The last vote.");
        else if (me && !me.alive) out = `<h2 class="big">Your vote is in</h2><p class="sub">It gets read out with your name on it.</p>`;
        else out = `<h2 class="big">The Afterparty decides</h2><p class="sub">${nm(v, a)} or ${nm(v, b)}. The people you cut pick the winner.</p>`;
        return `${out}<p class="count">${lc.voted.length} of ${js.length} in</p>${runnerBox(c, btn("lcNext", "Close the vote", { cls: "quiet" }), "Anyone who hasn't voted doesn't count.")}`;
      }
      // reveal
      const lines = lc.read.map((x, i) => `<p class="vline ${i === lc.read.length - 1 ? "fresh" : ""}"><span>${nm(v, x.v)}</span><i></i><span>${nm(v, x.c)}</span></p>`).join("");
      const n = (id) => lc.read.filter((x) => x.c === id).length;
      const all = lc.read.length >= lc.cast;
      return `<h2 class="big">${nm(v, a)} ${n(a)}, ${nm(v, b)} ${n(b)}</h2><p class="sub">${all ? "Every vote is out. Hard feelings come last." : "One vote at a time."}</p>
        <div class="paper tape"><p class="phead">Last Call</p>${lines || `<p class="pline">${lc.cast} votes, face down</p>`}</div>
        ${runnerBox(c, btn("lcNext", all ? "Add the hard feelings and call it" : "Turn over the next vote", { cls: "go" }))}`;
    }

    case "done": {
      const lc = v.lc;
      if (!lc || !v.winner) return `<h2 class="huge">It's over</h2>`;
      const [a, b] = lc.order;
      const loser = v.winner === a ? b : a;
      const bonus = [a, b].filter((id) => lc.bonus[id]).map((id) => `${nm(v, id === a ? b : a)} broke a Pinky: one more for ${nm(v, id)}.`);
      const tb = lc.tiebreak ? (lc.tiebreak === "lots" ? "Level, and nobody voted: drawn by lot." : `Level, so it went to ${nm(v, lc.tiebreak)}'s vote.`) : "";
      const polled = Object.keys(v.again).length;
      const yes = Object.values(v.again).filter(Boolean).length;
      const mineAgain = c.seats.filter((id) => !(id in v.again));
      const poll = mineAgain.length
        ? `<h3 class="mid">${multi ? `${nm(v, mineAgain[0])}: would you play again tomorrow?` : "Would you play this again tomorrow?"}</h3><div class="row">${btn("again", "Yes", { cls: "go", data: { id: mineAgain[0], yes: 1 } })}${btn("again", "No", { data: { id: mineAgain[0], yes: 0 } })}</div>`
        : `<p class="sub">Play again tomorrow: ${yes} yes, ${polled - yes} no, ${v.players.length - polled} still to answer.</p>`;
      return `<h2 class="huge">${nm(v, v.winner)} wins</h2><p class="kill">${GAME.killLine}</p>
        <p class="sub">${lc.totals[v.winner]} to ${lc.totals[loser]} over ${nm(v, loser)}. ${bonus.join(" ")} ${tb}</p>
        ${poll}
        <div class="row wrap">${btn("sheet", "Read the Receipts", { data: { s: "receipts" } })}${c.role === "host" ? btn("copyLog", "Copy the game log", { cls: "quiet" }) + btn("rematch", "Deal again, same people", { cls: "quiet" }) : ""}</div>`;
    }
  }
  return "";
}

// ---------- the bar at the bottom: you ----------

function meBar(c) {
  const { v, now, actor } = c;
  const me = who(v, actor);
  const step = stepNow(v, now);
  if (!me) return `<footer class="mebar"><p class="you">Watching. This screen shows what everyone can see.</p>${v.flipped || v.phase === "done" ? btn("sheet", "The Receipts", { data: { s: "receipts" } }) : ""}</footer>`;
  const bits = [];
  if (me.alive && me.favor) {
    const f = FAVORS[me.favor];
    const spent = (me.favor === "dd" && me.ddSpent) || (me.favor === "shot" && v.flipped);
    const state = spent ? "Spent." : me.gave ? "Given this round." : step === "suckup" ? "" : "Give it during Suck Up.";
    const can = step === "suckup" && !me.gave && !spent;
    bits.push(`<div class="favor ${spent || me.gave ? "used" : ""}"><span class="ficon">${f.icon}</span><div class="ftext"><strong>${f.name}</strong><span>${f.line} ${state}</span></div>${can ? btn("sheet", "Give it", { cls: "go small", data: { s: "give" } }) : ""}</div>`);
  }
  const holds = [];
  const plus = v.pend.plus[actor] || 0;
  if (plus) holds.push(`➕ ${plus > 1 ? `${plus} extra votes` : "an extra vote"} next Vote`);
  if (v.pend.late.includes(actor)) holds.push("🕶️ you vote last next Vote");
  if (v.pend.crash.includes(actor)) holds.push("🚪 you're up for the Knife next Vote");
  if (v.prot.includes(actor)) holds.push("🚗 you can't be cut this round");
  if (v.smoke.includes(actor)) holds.push("🚬 20 seconds alone with the Knife after the clock");
  if (v.hard.includes(actor)) holds.push("💔 a broken Pinky: one vote against you at Last Call");
  if (holds.length) bits.push(`<p class="holds">${holds.join("<br>")}</p>`);
  const peek = c.priv.peek;
  if (peek && (peek.left > 0 || peek.rounds.length)) bits.push(`<div class="row">${btn("sheet", peek.left > 0 ? "📸 Use your Screenshot" : "📸 Your Screenshot", { cls: peek.left > 0 ? "go small" : "small", data: { s: "shot" } })}</div>`);
  if (v.flipped || v.phase === "done") bits.push(`<div class="row">${btn("sheet", "🧾 The Receipts", { cls: "small", data: { s: "receipts" } })}</div>`);
  else if (!me.alive && !me.gone) bits.push(`<div class="row">${btn("sheet", "🧾 Read the Receipts", { cls: "go small", data: { s: "receipts" } })}</div>`);
  const status = me.alive ? "still in" : me.gone ? "gone home" : v.mc === actor ? "dead, and the MC" : "dead, at the Afterparty";
  return `<footer class="mebar"><p class="you"><span class="num">${me.n}</span><strong>${esc(me.name)}</strong> <span>${status}</span></p>${bits.join("")}</footer>`;
}

function seatsBar(c) {
  if (c.seats.length < 2) return "";
  const { v, now } = c;
  return `<nav class="seats" aria-label="Seats on this phone"><span>On this phone</span>${c.seats
    .map((id) => `<button class="seat ${id === c.actor ? "on" : ""} ${needs(v, id, now) ? "need" : ""}" data-a="seat" data-id="${id}">${nm(v, id)}</button>`)
    .join("")}</nav>`;
}

// ---------- sheets ----------

function sheet(c) {
  const { v, ui, actor, now } = c;
  if (!ui.sheet) return "";
  let body = "";
  let title = "";
  const me = v ? who(v, actor) : null;
  switch (ui.sheet) {
    case "menu": {
      title = "Menu";
      const host = c.role === "host";
      body = `<div class="col">
        ${btn("sheet", "How to play", { data: { s: "rules" } })}
        ${v && v.phase !== "lobby" ? btn("sheet", "Who holds which Favor", { data: { s: "favors" } }) : ""}
        ${host && v && v.phase !== "lobby" ? btn("undo", "Undo the last step", { off: !c.canUndo }) : ""}
        ${host && v ? btn("sheet", "Seats and phones", { data: { s: "phones" } }) : ""}
        ${host && v && v.phase === "beef" ? btn("sheet", "Someone has to go home", { data: { s: "leave" } }) : ""}
        ${btn("sheet", "Connection", { data: { s: "net" } })}
        ${btn("leave", host ? "End this party" : "Leave this party", { cls: "quiet" })}
      </div><p class="fine">${esc(GAME.title)}, rules version ${GAME.rules}, build ${esc(c.build)}.</p>`;
      break;
    }
    case "rules": {
      title = "How to play";
      body = `<p class="lede">${esc(GAME.tagline)} Nobody has a secret role. Every betrayal is somebody's choice.</p>
        <ol class="howto">${HOW_TO.map(([h, t]) => `<li><strong>${h}.</strong> ${esc(t)}</li>`).join("")}</ol>
        ${HOW_TO_MORE.map(([h, t]) => `<p><strong>${h}.</strong> ${esc(t)}</p>`).join("")}
        <p><strong>The one law.</strong> ${esc(GAME.law)}</p>
        <h3 class="mid">The seven Favors</h3>
        <ul class="flist">${Object.values(FAVORS).map((f) => `<li><span class="ficon">${f.icon}</span><div><strong>${f.name}</strong><br>${esc(f.line)}</div></li>`).join("")}</ul>`;
      break;
    }
    case "favors": {
      title = "Who holds which Favor";
      body = `<ul class="flist">${v.players
        .map((p) => {
          const f = FAVORS[p.favor];
          if (!f) return "";
          const st = !p.alive ? "dead: out of the game" : (p.favor === "dd" && p.ddSpent) || (p.favor === "shot" && v.flipped) ? "spent" : p.gave ? "given this round" : "ready";
          return `<li class="${p.alive ? "" : "gone"}"><span class="ficon">${f.icon}</span><div><strong>${esc(p.name)}: ${f.name}</strong><br>${esc(f.line)} <em>${st}</em></div></li>`;
        })
        .join("")}</ul><p class="fine">A Favor is said out loud at the table, then tapped. The one who gets it can say no.</p>`;
      break;
    }
    case "give": {
      const f = me && FAVORS[me.favor];
      if (!f) break;
      title = `Give the ${f.name}`;
      body = `<p class="lede">${f.icon} ${esc(f.line)} Say it out loud first. ${esc(GAME.law)}</p>
        <div class="slabs">${v.players
          .filter((p) => p.id !== actor)
          .map((p) => {
            const no = f.to === "notknife" && p.id === v.knife;
            const waste = f.to === "in" && !p.alive;
            return `<button class="slab ${p.alive ? "" : "deadslab"}" data-a="give" data-id="${p.id}" ${no ? "disabled" : ""}>${seatLine(v, p)}<span class="hint">${no ? "not the Knife" : waste ? "dead: it'd be wasted" : p.alive ? "" : "dead"}</span></button>`;
          })
          .join("")}</div>`;
      break;
    }
    case "hard": {
      title = "Broken Pinkies";
      body = `<p class="lede">Tap whoever the Afterparty ruled broke a sworn promise. It's one vote against them at Last Call.</p>
        <div class="slabs">${v.players.map((p) => `<button class="slab ${v.hard.includes(p.id) ? "sel" : ""}" data-a="hard" data-id="${p.id}">${seatLine(v, p)}<span class="hint">${v.hard.includes(p.id) ? "💔 broken" : ""}</span></button>`).join("")}</div>`;
      break;
    }
    case "leave": {
      title = "Someone has to go home";
      body = `<p class="lede">A player still in who leaves is cut on the spot. A dead one just stops voting.</p>
        <div class="slabs">${v.players
          .filter((p) => !p.gone)
          .map((p) => `<button class="slab" data-a="gone" data-id="${p.id}">${seatLine(v, p)}<span class="hint">${p.alive ? "still in" : "dead"}</span></button>`)
          .join("")}</div>`;
      break;
    }
    case "receipts": {
      title = "The Receipts";
      const open = v.flipped || v.phase === "done";
      const recs = open ? v.receipts : c.priv.receipts;
      if (!recs) {
        body = `<p class="lede">Only the dead read the Receipts before the Flip.</p>`;
      } else if (open) {
        body = receiptGrid(v, recs);
      } else {
        body = `<p class="lede">Yours to read, not to show. Say anything about them, true or not. Showing your screen to a player still in is cheating.</p>
          <div class="hold" data-hold="1"><div class="cover">Press and hold to read</div>${receiptGrid(v, recs)}</div>`;
      }
      break;
    }
    case "shot": {
      title = "Your Screenshot";
      const peek = c.priv.peek;
      if (!peek) {
        body = `<p class="lede">No Screenshot in hand.</p>`;
        break;
      }
      const rounds = v.round ? Array.from({ length: v.round }, (_, i) => i + 1).filter((r) => r < v.round || v.tally) : [];
      const pickable = rounds.filter((r) => !peek.rounds.some((x) => x.round === r));
      body = `<p class="lede">One look at one round. Say anything about it. Show nobody.</p>
        ${peek.left > 0 ? `<div class="row wrap">${pickable.map((r) => btn("peek", `Round ${r}`, { data: { r } })).join("")}</div>` : ""}
        ${peek.rounds.length ? `<div class="hold" data-hold="1"><div class="cover">Press and hold to read</div>${receiptLines(v, peek.rounds)}</div>` : ""}`;
      break;
    }
    case "phones": {
      title = "Seats and phones";
      const claims = c.claims || [];
      body = `${claims.length ? `<h3 class="mid">A new phone wants in</h3>${claims.map((cl, i) => `<div class="claim"><p>A phone says it's <strong>${nm(v, cl.seat)}</strong>. Check with them across the table.</p><div class="row">${btn("claimYes", "That's them", { cls: "go small", data: { i } })}${btn("claimNo", "No", { cls: "small", data: { i } })}</div></div>`).join("")}` : ""}
        <p class="lede">Anyone whose phone died, or who never had one, can play on this phone. They vote here when it's passed to them.</p>
        <div class="slabs">${v.players
          .map((p) => {
            const mine = p.id === c.me.id;
            return `<div class="slab static">${seatLine(v, p)}<span class="hint">${mine ? "this phone (you)" : p.local ? "on this phone" : "their own phone"}</span>${!mine && !p.local ? btn("takeSeat", "Move here", { cls: "tiny", data: { id: p.id } }) : ""}</div>`;
          })
          .join("")}</div>
        <p class="fine">To move a seat to a new phone: open the party link on it, tap that name, and say yes here.</p>`;
      break;
    }
    case "net": {
      title = "Connection";
      const rows = (c.relays || []).map((r) => `<li><span class="dot ${r.up ? "up" : ""}"></span>${esc(r.url.replace(/^wss:\/\//, "").replace(/[:/].*$/, ""))} <em>${r.up ? "connected" : "not connected"}</em></li>`).join("");
      body = `<p class="lede">Phones pass sealed messages through free public relays. One connected relay is enough.</p><ul class="net">${rows || "<li>No relays: this phone is playing alone.</li>"}</ul>
        <p class="fine">${c.role === "host" ? "This phone holds the votes and the Receipts. Keep it awake and on this page. If every relay drops, add the players to this phone under Seats and phones and pass it around." : `Last heard from the host's phone ${c.hostAgo === Infinity ? "never" : Math.round(c.hostAgo / 1000) + " seconds ago"}.`}</p>`;
      break;
    }
  }
  return `<div class="scrim" data-a="closeSheet"></div><section class="sheet" role="dialog" aria-label="${esc(title)}"><div class="shead"><h2>${esc(title)}</h2>${btn("closeSheet", "Close", { cls: "quiet small" })}</div><div class="sbody">${body}</div></section>`;
}

// ---------- lobby ----------

function lobby(c) {
  const { v, ui } = c;
  const n = v.players.length;
  const host = c.role === "host";
  const meIn = !!who(v, c.me.id);
  const roster = v.players.length
    ? `<ol class="guests">${v.players.map((p) => `<li>${seatLine(v, p)}<span class="hint">${p.id === c.me.id ? "you" : p.local ? (host ? "on this phone" : "on the host's phone") : ""}</span>${host && p.id !== c.me.id ? btn("kick", "Remove", { cls: "tiny", data: { id: p.id } }) : ""}</li>`).join("")}</ol>`
    : `<p class="sub">Nobody yet.</p>`;
  if (!host) {
    return `<h2 class="big">${meIn ? `You're in, ${nm(v, c.me.id)}` : "Get on the list"}</h2>
      ${meIn ? `<p class="sub">You're number ${who(v, c.me.id).n}. Waiting for the host to deal the Favors.</p>` : joinForm(c, "I'm in")}
      ${roster}`;
  }
  const short = n < LIMITS.min;
  return `<div class="invite"><div class="qr">${c.qr || ""}</div><div><h2 class="code">${esc(v.code.slice(0, -2))} ${esc(v.code.slice(-2))}</h2><p class="sub">Scan to join. Or open <strong>${esc(c.joinShort)}</strong> and type the code.</p></div></div>
    ${meIn ? "" : `<div class="panel"><p class="sub">Playing too? Put yourself on the list.</p>${joinForm(c, "I'm in")}</div>`}
    ${roster}
    <form class="addrow" data-form="addLocal"><input id="localName" name="name" maxlength="14" placeholder="Someone without a phone" autocomplete="off" enterkeyhint="done" /><button class="btn small" type="submit">Add</button></form>
    <p class="fine">People you add here vote on this phone when it's passed to them. One phone is enough for the whole game.</p>
    <details class="opts" ${ui.optsOpen ? "open" : ""}><summary>Clocks</summary>
      <p class="sub">Suck Up</p><div class="row wrap">${[[0, "30 seconds each"], [180, "cap at 3:00"], [150, "cap at 2:30"]].map(([val, label]) => btn("opt", label, { cls: `small ${v.opts.courtCap === val ? "sel" : ""}`, data: { k: "courtCap", val } })).join("")}</div>
      <p class="sub">Last Call questions</p><div class="row wrap">${[[0, "one each"], [240, "one 4 minute clock"], [300, "one 5 minute clock"]].map(([val, label]) => btn("opt", label, { cls: `small ${v.opts.qClock === val ? "sel" : ""}`, data: { k: "qClock", val } })).join("")}</div>
    </details>
    <div class="row">${btn("start", "Deal the Favors and start", { cls: "go", off: short })}</div>
    <p class="fine">${short ? `${LIMITS.min} to ${LIMITS.max} players. ${n} so far.` : `${n} players. It flips at ${Math.floor(n / 2)} dead.`}</p>`;
}

function joinForm(c, label) {
  return `<form class="addrow" data-form="join"><input id="myName" name="name" maxlength="14" placeholder="Your name" autocomplete="off" enterkeyhint="go" value="${esc(c.ui.name || "")}" /><button class="btn go small" type="submit">${label}</button></form>`;
}

// ---------- whole screens ----------

function home(c) {
  return `<main class="home">
    <h1 class="title">no hard<br>feelings</h1>
    <p class="lede">${esc(GAME.tagline)}</p>
    <div class="col">${btn("host", "Start a party", { cls: "go" })}${c.resume ? btn("resume", `Back to party ${esc(c.resume)}`, {}) : ""}</div>
    <form class="addrow" data-form="code"><input id="code" name="code" maxlength="7" placeholder="Party code" autocapitalize="characters" autocomplete="off" enterkeyhint="go" /><button class="btn small" type="submit">Join</button></form>
    <p class="fine">5 to 10 players, one table. One phone can run the whole game, or everyone joins on their own.</p>
    <div class="row">${btn("sheet", "How to play", { cls: "quiet", data: { s: "rules" } })}</div>
  </main>${sheet(c)}`;
}

function waiting(c) {
  const up = (c.relays || []).filter((r) => r.up).length;
  return `<main class="home"><h1 class="title small">${esc(c.code.slice(0, -2))} ${esc(c.code.slice(-2))}</h1>
    <p class="lede">${up ? "Looking for that party." : "Connecting."}</p>
    <p class="fine">${c.slow ? "Nothing yet. Check the code with the host, and that their phone is awake and on the party page." : ""}</p>
    <div class="row">${btn("leave", "Back", { cls: "quiet" })}</div></main>`;
}

function claimScreen(c) {
  const { v } = c;
  return `<h2 class="big">This party already started</h2>
    <p class="sub">${c.claiming ? `Asked the host to let this phone be ${nm(v, c.claiming)}. They have to say yes on their phone.` : "On a new phone? Tap your name and the host says yes. Otherwise you can watch."}</p>
    <div class="slabs">${v.players.map((p) => `<button class="slab ${c.claiming === p.id ? "sel" : ""}" data-a="claim" data-id="${p.id}">${seatLine(v, p)}</button>`).join("")}</div>`;
}

export function renderApp(c) {
  if (c.screen === "home") return home(c);
  if (!c.v) return waiting(c) + sheet(c);
  const { v, now } = c;
  const step = stepNow(v, now);
  const me = who(v, c.actor);
  let theme = "in";
  if (v.phase === "flip" || v.phase === "done" || v.phase === "lastcall") theme = "show";
  else if (!me) theme = v.phase === "lobby" ? "in" : "show";
  else if (!me.alive) theme = "dead";
  else if (v.knife === c.actor && v.phase === "suckup") theme = "knife";
  const banner = c.role !== "host" && c.hostAgo > 13000 ? `<p class="banner">The host's phone went quiet. Wake it up and keep it on the party page.</p>` : c.offline ? `<p class="banner">No connection. ${c.role === "host" ? "Phones on this party can't hear you until it's back." : "Trying again."}</p>` : "";
  const claims = c.role === "host" && c.claims && c.claims.length && c.ui.sheet !== "phones" ? `<p class="banner">${btn("sheet", "A new phone wants a seat", { cls: "tiny", data: { s: "phones" } })}</p>` : "";
  const toast = c.ui.toast ? `<div class="toast" role="status">${esc(c.ui.toast)}</div>` : "";
  let mainHtml;
  if (v.phase === "lobby") mainHtml = lobby(c);
  else if (c.role !== "host" && !me && !c.watching) mainHtml = claimScreen(c) + `<div class="row">${btn("watch", "Just watch", { cls: "quiet" })}</div>`;
  else mainHtml = stage(c);
  const inGame = v.phase !== "lobby";
  return `<div class="app theme-${theme} step-${step}" data-theme="${theme}">
    ${header(c)}${banner}${claims}${inGame ? seatsBar(c) : ""}
    <main class="stage">${mainHtml}</main>
    ${inGame ? table(c) : ""}
    ${inGame && (me || c.watching || c.role === "host") ? meBar(c) : ""}
    ${toast}
  </div>${sheet(c)}`;
}
