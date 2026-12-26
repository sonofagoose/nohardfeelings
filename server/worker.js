// The room service. Each game lives in its own little always-on object, so no phone runs the game,
// no phone is sent anything it shouldn't know, and it carries on while everybody's asleep.
// Two phones or twenty, one game or a thousand: it's the same code, and no game shares anything with another.
import { DurableObject } from 'cloudflare:workers'
import * as G from '../game/rules.js'
import * as T from '../game/taps.js'
import * as C from '../game/cast.js'
import * as P from './push.js'
import { askFor, forPhone } from '../game/practice.js'
import { tap as TAP, TITLE } from '../game/words.js'
import { newCode, plainCode, linkCode } from '../game/codes.js'
import { DAY, HOUR, MIN, SEC } from '../game/clock.js'

const json = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } })
const no = (key, status = 400) => json({ no: key }, status)
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296
const newKey = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replaceAll('+', '-').replaceAll('/', '_')
const hash = async (k) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(k))))].map((b) => b.toString(16).padStart(2, '0')).join('')
const readCookie = (req, code) => { for (const part of (req.headers.get('cookie') || '').split(';')) { const [k, v] = part.trim().split('='); if (k === 'nhf_' + code) return v || null } return null }
const setCookie = (url, code, key) => ({ 'set-cookie': `nhf_${code}=${key}; Path=/api/r/${code}; Max-Age=5184000; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}` })
const sweepAt = (room) => room.touched + (room.stage === 'over' ? 7 : room.stage === 'lobby' ? 2 : 30) * DAY

// What a phone sent, and never more than a small page of it.
async function small(req) {
  const r = req.body?.getReader(), d = new TextDecoder()
  let text = '', n = 0
  while (r) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > 4096) { await r.cancel(); return null } text += d.decode(value, { stream: true }) }
  try { const o = JSON.parse(text); return o && typeof o === 'object' ? o : null } catch { return null }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname.split('/').filter(Boolean)
    if (p[0] !== 'api') return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 })
    // only our own pages may talk to us
    const from = req.headers.get('origin')
    if (from && from !== url.origin) return no('odd', 403)
    const gate = env.GATE.get(env.GATE.idFromName(req.headers.get('cf-connecting-ip') || 'here'))
    try {
      if (p[1] === 'tap' && req.method === 'GET') return json({ key: await theStamp(env).key() })
      if (p[1] === 'new' && req.method === 'POST') {
        if (!(await gate.may('new'))) return no('slow', 429)
        const body = await small(req); if (!body) return no('odd')
        for (let i = 0; i < 12; i++) {
          const code = plainCode(newCode(rnd)), made = await env.ROOM.get(env.ROOM.idFromName(code)).open(code, { name: body.name, tz: body.tz }, url.origin)
          if (made.busy) continue
          return made.no ? no(made.no) : json(made, 200, setCookie(url, code, made.key))
        }
        return no('odd', 503)
      }
      if (p[1] === 'r' && p[2]) {
        const code = plainCode(p[2]); if (code !== p[2]) return no('nocode', 404)
        // An iPhone's Home Screen remembers nothing the page knew, so its copy starts with your seat already in the address.
        if (p[3] === 'app.webmanifest') {
          const me = url.searchParams.get('me') || ''; if (!/^[\w-]{32}$/.test(me)) return no('odd', 404)
          const app = await (await env.ASSETS.fetch(new URL('/manifest.webmanifest', url))).json()
          return new Response(JSON.stringify({ ...app, id: '/', scope: '/', start_url: `/${linkCode(code)}?me=${me}`, icons: app.icons.map((i) => ({ ...i, src: '/' + i.src })) }), { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'no-store' } })
        }
        // A tap from somebody inside goes straight to their game. Anybody still outside is counted, and so is every wrong guess.
        if (p[3] !== 'do' && !(await gate.may('look')) && !(p[3] === 'live' && readCookie(req, code))) return no('slow', 429)
        const res = await env.ROOM.get(env.ROOM.idFromName(code)).fetch(req)
        return (res.status === 404 || res.status === 401) && !(await gate.miss()) ? no('slow', 429) : res
      }
      return no('odd', 404)
    } catch (e) { console.error((e && e.stack) || e); return no('odd', 500) }
  },
}

// Counts wrong guesses and new games from one connection. Forgets by itself.
export class Gate extends DurableObject {
  wrong = []; made = []
  may(what) { const t = Date.now(); this.wrong = this.wrong.filter((x) => t - x < 10 * MIN); this.made = this.made.filter((x) => t - x < 60 * MIN); if (what === 'new') { if (this.made.length >= 40) return false; this.made.push(t) } return this.wrong.length < 40 }
  miss() { this.wrong.push(Date.now()); return this.may('look') }
}

const theStamp = (env) => env.STAMP.get(env.STAMP.idFromName('the one'))
// Signs for the game when it knocks on Google's or Apple's door. It makes its own key, once, and the key never leaves here.
export class Stamp extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.blockConcurrencyWhile(async () => { this.pair = await ctx.storage.get('pair'); this.passes = (await ctx.storage.get('passes')) || {}; if (!this.pair) await ctx.storage.put('pair', (this.pair = await P.newPair())) })
  }
  key() { return this.pair.pub }
  async pass(where, site) {
    const t = Date.now(), had = this.passes[where]; if (had?.site === site && t - had.at < 6 * HOUR) return had.pass
    const pass = await P.pass(this.pair, where, site, t); this.passes[where] = { at: t, site, pass }; await this.ctx.storage.put('passes', this.passes); return pass
  }
}

export class Room extends DurableObject {
  room = null; keys = {}; cast = C.newCast(); saved = 0; skew = 0; seen = []; told = new Map(); rev = 0; mornings = {}; site = ''

  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mail (game INTEGER, i INTEGER, j TEXT, PRIMARY KEY (game, i))')
      const got = await ctx.storage.get(['room', 'keys', 'cast', 'skew', 'mornings', 'site'])
      this.mornings = got.get('mornings') || {}; this.site = got.get('site') || ''; this.keys = got.get('keys') || {}; this.skew = got.get('skew') || 0; this.room = got.get('room') || null; this.cast = got.get('cast') || C.newCast(); this.was = this.room?.stage
      if (this.room) { this.room.mail = ctx.storage.sql.exec('SELECT j FROM mail WHERE game = ? ORDER BY i', this.room.game).toArray().map((r) => JSON.parse(r.j)); this.saved = this.room.mail.length }
    })
  }

  now() { return Date.now() + this.skew }
  // Whose page is open and in front of them. A phone checks in every nine seconds, so one that hasn't for a while is dead or in a tunnel.
  online() { const s = new Set(); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a?.on && a.seat && a.here && Date.now() - Math.max(a.at || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0)) < 40 * SEC) s.add(a.seat) } return s }
  // Anybody pretend is there whenever somebody real is. In a long game they're always about.
  env2() {
    const now = this.now(), online = this.online()
    if (this.room && (online.size || !C.live(this.room, now))) for (const s of this.room.seats) if (s.pretend) online.add(s.id)
    return { now, rnd, online }
  }
  // Pretend people whose phone somebody real is looking at. They don't do anything themselves until it's handed back.
  away() { const s = new Set(); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a?.look && a.on) s.add(a.seat) } return s }
  view(seat, ctx) { const v = G.view(this.room, seat, ctx); if (G.solo(this.room)) v.practice = forPhone(this.room, this.cast); return v }
  // to every phone in the game, whatever's on it
  say(o, but) { const m = JSON.stringify(o); for (const ws of this.ctx.getWebSockets()) if (ws !== but && ws.deserializeAttachment()?.seat) try { ws.send(m) } catch {} }

  async open(code, who, site) {
    if (this.room) return { busy: true }
    this.site = site; await this.ctx.storage.put('site', site)
    this.room = G.create({ code, now: this.now(), tz: who.tz }); this.cast = C.newCast()
    try {
      const { seat } = G.arrive(this.room, who, this.env2()), key = newKey()
      this.keys[await hash(key)] = { seat }
      await this.done()
      return { code, seat, key }
    } catch (e) { this.room = null; if (e instanceof G.Nope) return { no: e.message }; throw e }
  }

  async who(key) { return key ? this.keys[await hash(key)] || null : null }
  // a phone that says who it is, is that and nobody else. The cookie's for one that's forgotten.
  async caller(req) { return this.who((req.headers.get('authorization') || '').replace(/^Bearer /, '') || readCookie(req, this.room.code)) }

  async fetch(req) {
    const url = new URL(req.url), what = url.pathname.split('/').filter(Boolean)[3] || ''
    if (!this.room) return no('nocode', 404)
    if (what === 'live') {
      if (req.headers.get('upgrade') !== 'websocket') return no('odd', 426)
      const c = readCookie(req, this.room.code), h = c && (await hash(c))
      if (h && !this.keys[h]) return no('nobody', 401)
      const pair = new WebSocketPair()
      this.ctx.acceptWebSocket(pair[1]); pair[1].serializeAttachment({ sid: newKey(), cookie: h })
      return new Response(null, { status: 101, webSocket: pair[0] })
    }
    if (what === '' && req.method === 'GET') { const me = await this.caller(req); return json({ code: this.room.code, stage: this.room.stage, people: G.real(this.room).length, you: !!me?.seat, known: !!me }) }
    if (req.method !== 'POST') return no('odd', 405)
    const body = await small(req); if (!body) return no('odd')
    try {
      const ctx = this.env2(), code = this.room.code; G.tick(this.room, ctx)
      if (what === 'in' || what === 'me') {
        // a friend's phone looking after somebody whose battery's dead: it says who's asking, and it keeps its own seat
        const by = body.friend ? (await this.caller(req))?.seat : null; if (body.friend && !by) return no('nobody', 401)
        const got = what === 'in' ? G.arrive(this.room, body, ctx) : G.claim(this.room, { name: body.name, by }, ctx)
        if (!got) return no('nobody')
        const key = newKey(); this.keys[await hash(key)] = what === 'in' ? got : { claim: got.claim }
        await this.done(); return json({ code, key }, 200, by ? {} : setCookie(url, code, key))
      }
      const me = await this.caller(req)
      if (!me?.seat) return no('nobody', 401)
      if (what === 'do') {
        // the same tap sent twice because the signal dropped only counts once
        if (typeof body.id === 'string' && body.id.length < 40) { const id = me.seat + body.id; if (this.seen.includes(id)) return json({ ok: 1 }); this.seen.push(id); if (this.seen.length > 200) this.seen.shift() }
        const seat = me.seat; G.act(this.room, seat, body.a, ctx); await this.done()
        return json({ ok: 1, rev: this.rev, view: G.seatOf(this.room, seat) ? this.view(seat, this.env2()) : undefined })
      }
      if (what === 'tap' && !me.look) { // where to knock when this phone's page is closed, or never mind
        const to = body.to ? P.goodPlace(body.to, this.env.TEST_CLOCK === '1') : null
        if (body.to && !to) return no('cant', 200)
        for (const k of Object.values(this.keys)) if (k.seat === me.seat && k.tap && k.tap.endpoint === to?.endpoint) delete k.tap
        if (to) me.tap = to; else delete me.tap
        await this.ctx.storage.put('keys', this.keys)
        if (to && body.first) this.ctx.waitUntil(this.knock([[me, { title: TITLE, body: TAP.test, tag: 'game', ttl: 60 }]]))
        return json({ ok: 1 })
      }
      if (what === 'skip' && this.env.TEST_CLOCK === '1' && body.ms) { await this.ahead(Number(body.ms) || 0); G.tick(this.room, this.env2()); await this.done(); return json({ ok: 1 }) }
      // Practice is one real person and nobody else but pretend ones. They can pick up anybody's phone, ask to see something, or skip ahead.
      if (G.solo(this.room) && !me.look) {
        if (what === 'look') {
          const s = G.seatOf(this.room, body.seat); if (!s?.pretend || s.left) return no('odd', 200)
          const key = newKey(), h = await hash(key); this.putDown(); this.keys[h] = { seat: s.id, look: true }
          await this.done(); return json({ key })
        }
        if (what === 'wish') { if (!askFor(this.room, this.cast, body.k)) return no('odd', 200); await this.done(); return json({ ok: 1 }) }
        if (what === 'skip') { await this.ahead(C.skipAhead(this.room, this.cast, ctx, this.away())); await this.done(); return json({ ok: 1 }) }
      }
      return no('odd', 404)
    } catch (e) { if (e instanceof G.Nope) { await this.done(); return no(e.message, 200) } throw e } // the game said no, and that's an answer
  }

  async ahead(ms) { this.skew += ms; await this.ctx.storage.put('skew', this.skew) }
  bye(ws, why) { try { ws.send(JSON.stringify({ no: why })) } catch {} ws.serializeAttachment(null); ws.close(4001, why) }
  // Whoever was looking at somebody pretend's phone isn't any more.
  putDown() {
    for (const [h, v] of Object.entries(this.keys)) if (v.look) delete this.keys[h]
    for (const ws of this.ctx.getWebSockets()) if (ws.deserializeAttachment()?.look) this.bye(ws, 'signedout')
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 600) return ws.close(1008, 'odd')
    let m; try { m = JSON.parse(raw) } catch { return }
    if (!m || typeof m !== 'object') return
    const a = ws.deserializeAttachment(); if (!a) return
    if (m.hello) {
      const me = typeof m.key === 'string' && m.key ? await this.who(m.key) : this.keys[a.cookie]
      if (!me || !this.room) { ws.send(JSON.stringify({ no: this.room ? 'signedout' : 'gone' })); return ws.close(4001, 'nobody') }
      ws.serializeAttachment({ sid: a.sid, seat: me.seat, look: me.look, door: me.door, claim: me.claim, here: m.here !== false, on: true, at: Date.now() })
      this.tellAll(ws); this.send(ws, this.env2(), { game: m.game, alive: m.alive, m: Number(m.m) }); return this.cameBack()
    }
    if ('over' in m) {
      const r = this.room, t = Date.now()
      if (!a.on || !a.seat || r?.stage !== 'knife' || G.now3(r).knife !== a.seat || t - (this.swung || 0) < 40) return
      const over = G.options(r).includes(m.over) ? m.over : null
      this.swung = t; return this.say({ over }, ws)
    }
    if ('here' in m && a.on) { ws.serializeAttachment({ ...a, here: !!m.here, at: Date.now() }); this.tellAll(); return this.cameBack() }
  }
  // The pretend people sit still while there's nobody there to see it, so they need a nudge when somebody's back.
  async cameBack() { if (this.room?.seats.some((s) => s.pretend)) await this.arm() }
  webSocketClose(ws) { this.left(ws) }
  webSocketError(ws) { this.left(ws) }
  left(ws) { const a = ws.deserializeAttachment(); if (a) this.told.delete(a.sid); try { ws.serializeAttachment(null) } catch {} this.tellAll(ws) }

  // One phone's own version of the game, and only what's different from the last thing it was told,
  // so a tap costs a few hundred letters a phone, however many phones there are and however long they've been playing.
  send(ws, ctx, has) {
    const a = ws.deserializeAttachment(); if (!a?.on) return
    const put = (o) => { try { ws.send(JSON.stringify(o)) } catch {} }
    const room = this.room, b = has ? null : this.told.get(a.sid)
    if (!a.seat) { if (!b) put({ waiting: a.door ? 'door' : 'claim' }); return this.told.set(a.sid, { waiting: true, is: {} }) }
    const me = G.seatOf(room, a.seat)
    if (!me) { put({ no: 'kicked' }); return ws.close(4001, 'kicked') }
    const old = b && !b.waiting ? b : null, v = this.view(a.seat, ctx), is = {}, view = {}
    for (const k in v) { const j = JSON.stringify(v[k]); if (j === undefined) continue; is[k] = j; if (old?.is[k] !== j) view[k] = v[k] }
    const got = old || has || {}, all = got.game !== room.game || got.alive !== me.alive || !(got.m >= 0)
    put({ rev: this.rev, full: old ? undefined : 1, view, gone: old ? Object.keys(old.is).filter((k) => !(k in is)) : undefined, all: all || undefined, mail: G.mailFor(room, a.seat, all ? 0 : got.m) })
    this.told.set(a.sid, { is, game: room.game, alive: me.alive, m: room.mail.length })
  }
  tellAll(but) {
    if (!this.room) return
    this.rev = Math.max(this.rev + 1, Date.now())
    const ctx = this.env2(); for (const ws of this.ctx.getWebSockets()) if (ws !== but) this.send(ws, ctx)
  }

  // After anything happens: remember it, tell every phone its own version, and set the next alarm.
  async done() {
    const room = this.room, out = room.out, socks = this.ctx.getWebSockets(); room.out = []
    const whose = (f, x) => socks.filter((ws) => { const a = ws.deserializeAttachment(); return a && a[f] && a[f] === x })
    C.catchUp(room, this.cast)
    // Back at the fridge. Nobody's got anybody else's phone, and if you skipped ahead, it's the real time again.
    if (room.stage === 'lobby' && this.was && this.was !== 'lobby') { this.putDown(); if (this.skew) await this.ahead(-this.skew) }
    this.was = room.stage
    for (const e of out) {
      if (e.k === 'claimed') { // the old phone's out, the new one's in
        for (const ws of whose('seat', e.seat)) this.bye(ws, 'signedout')
        for (const [h, v] of Object.entries(this.keys)) if (v.seat === e.seat) delete this.keys[h]; else if (v.claim && v.claim === e.claim) this.keys[h] = { seat: e.seat }
        for (const ws of whose('claim', e.claim)) { const { claim, ...a } = ws.deserializeAttachment(); ws.serializeAttachment({ ...a, seat: e.seat }) }
      }
      if (e.k === 'noclaim' || e.k === 'nodoor') { const f = e.k.slice(2); for (const [h, v] of Object.entries(this.keys)) if (v[f] === e[f]) delete this.keys[h]; for (const ws of whose(f, e[f])) this.bye(ws, e.k) }
    }
    // the door opened: whoever was knocking has a seat now, under the same number
    for (const v of Object.values(this.keys)) if (v.door && G.seatOf(room, v.door)) { v.seat = v.door; delete v.door }
    for (const ws of socks) { const a = ws.deserializeAttachment(); if (a?.door && G.seatOf(room, a.door)) { const { door, ...b } = a; ws.serializeAttachment({ ...b, seat: door }) } }
    for (const [h, v] of Object.entries(this.keys)) if (v.seat && !G.seatOf(room, v.seat)) delete this.keys[h]
    const sql = this.ctx.storage.sql
    if (room.mail.length < this.saved) { sql.exec('DELETE FROM mail'); this.saved = 0 }
    for (const m of room.mail.slice(this.saved)) sql.exec('INSERT OR REPLACE INTO mail VALUES (?, ?, ?)', room.game, m.i, JSON.stringify(m))
    this.saved = room.mail.length
    const { mail, ...rest } = room, by = T.taps(room, out, this.online(), this.now(), this.mornings)
    await this.ctx.storage.put({ room: rest, keys: this.keys, cast: this.cast, mornings: this.mornings })
    this.tellAll()
    this.ctx.waitUntil(this.knock(Object.values(this.keys).filter((k) => k.tap && by[k.seat]).flatMap((k) => Object.values(by[k.seat]).map((n) => [k, n]))))
    await this.arm()
  }

  // Wake up for whatever's next: something in the game, somebody pretend picking up their phone, somebody's morning, or throwing the whole thing out.
  async arm() {
    const room = this.room, now = this.now(), look = this.online().size || !C.live(room, now) ? C.nextLook(room, this.cast, now) : Infinity
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 20, Math.min(G.nextAlarm(room) ?? Infinity, look, sweepAt(room), ...Object.values(this.mornings)) - this.skew))
  }

  async knock(list) {
    if (!list.length) return
    const stamp = theStamp(this.env), passes = {}, page = `${this.site}/${linkCode(this.room.code)}`, seats = {}
    for (const k of Object.values(this.keys)) if (k.tap) (seats[k.tap.endpoint] ||= new Set()).add(k.seat)
    let lost = false
    await Promise.all(list.map(async ([k, n]) => {
      try {
        const to = k.tap, where = new URL(to.endpoint).origin, two = seats[to.endpoint]?.size > 1 // two people on one phone: say whose it is
        if (await P.knock(to, { ...n, title: two ? `${G.seatOf(this.room, k.seat)?.name}: ${n.title}` : n.title, tag: two ? k.seat + ' ' + n.tag : n.tag, turn: undefined, navigate: page }, await (passes[where] ||= stamp.pass(where, this.site)))) return
        if (k.tap === to) { delete k.tap; lost = true }
      } catch (e) { console.warn('a tap got lost', String(e?.name)) }
    }))
    if (lost && this.room) await this.ctx.storage.put('keys', this.keys)
  }

  async alarm() {
    const room = this.room; if (!room) return
    if (this.now() >= sweepAt(room)) { for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'gone'); await this.ctx.storage.deleteAll(); this.room = null; this.keys = {}; return }
    const ctx = this.env2(), was = JSON.stringify(this.mornings)
    // if somebody pretend gets confused, that's no reason to stop the game
    let did = false; try { const x = C.turns(room, this.cast, ctx, { away: this.away() }); did = x.did; if (x.aloud) this.say({ aloud: x.aloud }); if ('over' in x) this.say({ over: x.over }) } catch (e) { console.error((e && e.stack) || e); did = true }
    if (G.tick(room, ctx)) did = true
    for (const [id, at] of Object.entries(this.mornings)) if (this.now() >= at) { delete this.mornings[id]; const e = T.todo(room, id); if (e) room.out.push({ ...e, to: [id] }) }
    if (did || was !== JSON.stringify(this.mornings)) return this.done()
    // They looked at their phones and put them down again. In a long game this goes to sleep in between, so write down what they were thinking.
    if (!C.live(room, ctx.now)) await this.ctx.storage.put('cast', this.cast)
    await this.arm()
  }
}
