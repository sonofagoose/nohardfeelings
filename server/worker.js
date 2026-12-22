// The room service. Each game lives in its own little always-on object, so no phone runs the game,
// no phone is sent anything it shouldn't know, and it carries on while everybody's asleep.
// Two phones or twenty, one game or a thousand: it's the same code, and no game shares anything with another.
import { DurableObject } from 'cloudflare:workers'
import * as G from '../game/rules.js'
import { newCode, plainCode } from '../game/codes.js'
import { DAY, MIN } from '../game/clock.js'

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
      if (p[1] === 'new' && req.method === 'POST') {
        if (!(await gate.may('new'))) return no('slow', 429)
        const body = await small(req); if (!body) return no('odd')
        for (let i = 0; i < 12; i++) {
          const code = plainCode(newCode(rnd)), made = await env.ROOM.get(env.ROOM.idFromName(code)).open(code, { name: body.name, tz: body.tz })
          if (made.busy) continue
          return made.no ? no(made.no) : json(made, 200, setCookie(url, code, made.key))
        }
        return no('odd', 503)
      }
      if (p[1] === 'r' && p[2]) {
        const code = plainCode(p[2]); if (code !== p[2]) return no('nocode', 404)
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

export class Room extends DurableObject {
  room = null; keys = {}; saved = 0; skew = 0; seen = []; told = new Map(); rev = 0

  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mail (game INTEGER, i INTEGER, j TEXT, PRIMARY KEY (game, i))')
      const got = await ctx.storage.get(['room', 'keys', 'skew'])
      this.keys = got.get('keys') || {}; this.skew = got.get('skew') || 0; this.room = got.get('room') || null
      if (this.room) { this.room.mail = ctx.storage.sql.exec('SELECT j FROM mail WHERE game = ? ORDER BY i', this.room.game).toArray().map((r) => JSON.parse(r.j)); this.saved = this.room.mail.length }
    })
  }

  now() { return Date.now() + this.skew }
  online() { const s = new Set(); for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a?.on && a.seat && a.here) s.add(a.seat) } return s }
  env2() { return { now: this.now(), rnd, online: this.online() } }

  async open(code, who) {
    if (this.room) return { busy: true }
    this.room = G.create({ code, now: this.now(), tz: who.tz })
    try {
      const { seat } = G.arrive(this.room, who, this.env2()), key = newKey()
      this.keys[await hash(key)] = { seat }
      await this.done()
      return { code, seat, key }
    } catch (e) { this.room = null; if (e instanceof G.Nope) return { no: e.message }; throw e }
  }

  async who(key) { return key ? this.keys[await hash(key)] || null : null }
  async caller(req) { return (await this.who((req.headers.get('authorization') || '').replace(/^Bearer /, ''))) || (await this.who(readCookie(req, this.room.code))) }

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
    if (what === '' && req.method === 'GET') { const me = await this.caller(req); return json({ code: this.room.code, stage: this.room.stage, people: this.room.seats.length, you: !!me?.seat, known: !!me }) }
    if (req.method !== 'POST') return no('odd', 405)
    const body = await small(req); if (!body) return no('odd')
    try {
      const ctx = this.env2(), code = this.room.code; G.tick(this.room, ctx)
      if (what === 'in' || what === 'me') {
        const got = what === 'in' ? G.arrive(this.room, body, ctx) : G.claim(this.room, body, ctx)
        if (!got) return no('nobody')
        const key = newKey(); this.keys[await hash(key)] = what === 'in' ? got : { claim: got.claim }
        await this.done(); return json({ code, key }, 200, setCookie(url, code, key))
      }
      const me = await this.caller(req)
      if (!me?.seat) return no('nobody', 401)
      if (what === 'do') {
        // the same tap sent twice because the signal dropped only counts once
        if (typeof body.id === 'string' && body.id.length < 40) { const id = me.seat + body.id; if (this.seen.includes(id)) return json({ ok: 1 }); this.seen.push(id); if (this.seen.length > 200) this.seen.shift() }
        const seat = me.seat; G.act(this.room, seat, body.a, ctx); await this.done()
        return json({ ok: 1, rev: this.rev, view: G.seatOf(this.room, seat) ? G.view(this.room, seat, this.env2()) : undefined })
      }
      if (what === 'skip' && this.env.TEST_CLOCK === '1') { this.skew += Number(body.ms) || 0; await this.ctx.storage.put('skew', this.skew); G.tick(this.room, this.env2()); await this.done(); return json({ ok: 1 }) }
      return no('odd', 404)
    } catch (e) { if (e instanceof G.Nope) { await this.done(); return no(e.message, 200) } throw e } // the game said no, and that's an answer
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 600) return ws.close(1008, 'odd')
    let m; try { m = JSON.parse(raw) } catch { return }
    if (!m || typeof m !== 'object') return
    const a = ws.deserializeAttachment(); if (!a) return
    if (m.hello) {
      const me = (typeof m.key === 'string' && (await this.who(m.key))) || this.keys[a.cookie]
      if (!me || !this.room) { ws.send(JSON.stringify({ no: this.room ? 'signedout' : 'gone' })); return ws.close(4001, 'nobody') }
      ws.serializeAttachment({ sid: a.sid, ...me, here: m.here !== false, on: true })
      this.tellAll(ws); return this.send(ws, this.env2(), { game: m.game, alive: m.alive, m: Number(m.m) })
    }
    if ('over' in m) {
      const r = this.room, t = Date.now()
      if (!a.on || !a.seat || r?.stage !== 'knife' || G.now3(r).knife !== a.seat || t - (this.swung || 0) < 40) return
      const over = G.options(r).includes(m.over) ? m.over : null
      this.swung = t; for (const w of this.ctx.getWebSockets()) if (w !== ws && w.deserializeAttachment()?.seat) try { w.send(JSON.stringify({ over })) } catch {}
      return
    }
    if ('here' in m && a.on) { ws.serializeAttachment({ ...a, here: !!m.here }); this.tellAll() }
  }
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
    const old = b && !b.waiting ? b : null, v = G.view(room, a.seat, ctx), is = {}, view = {}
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
    const bye = (ws, why) => { try { ws.send(JSON.stringify({ no: why })) } catch {} ws.serializeAttachment(null); ws.close(4001, why) }
    for (const e of out) {
      if (e.k === 'claimed') { // the old phone's out, the new one's in
        for (const ws of whose('seat', e.seat)) bye(ws, 'signedout')
        for (const [h, v] of Object.entries(this.keys)) if (v.seat === e.seat) delete this.keys[h]; else if (v.claim === e.claim) this.keys[h] = { seat: e.seat }
        for (const ws of whose('claim', e.claim)) { const { claim, ...a } = ws.deserializeAttachment(); ws.serializeAttachment({ ...a, seat: e.seat }) }
      }
      if (e.k === 'noclaim' || e.k === 'nodoor') { const f = e.k.slice(2); for (const [h, v] of Object.entries(this.keys)) if (v[f] === e[f]) delete this.keys[h]; for (const ws of whose(f, e[f])) bye(ws, e.k) }
    }
    // the door opened: whoever was knocking has a seat now, under the same number
    for (const v of Object.values(this.keys)) if (v.door && G.seatOf(room, v.door)) { v.seat = v.door; delete v.door }
    for (const ws of socks) { const a = ws.deserializeAttachment(); if (a?.door && G.seatOf(room, a.door)) { const { door, ...b } = a; ws.serializeAttachment({ ...b, seat: door }) } }
    for (const [h, v] of Object.entries(this.keys)) if (v.seat && !G.seatOf(room, v.seat)) delete this.keys[h]
    const sql = this.ctx.storage.sql
    if (room.mail.length < this.saved) { sql.exec('DELETE FROM mail'); this.saved = 0 }
    for (const m of room.mail.slice(this.saved)) sql.exec('INSERT OR REPLACE INTO mail VALUES (?, ?, ?)', room.game, m.i, JSON.stringify(m))
    this.saved = room.mail.length
    const { mail, ...rest } = room
    await this.ctx.storage.put({ room: rest, keys: this.keys })
    this.tellAll()
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 20, Math.min(G.nextAlarm(room) ?? Infinity, sweepAt(room)) - this.skew))
  }

  async alarm() {
    const room = this.room; if (!room) return
    if (this.now() >= sweepAt(room)) { for (const ws of this.ctx.getWebSockets()) ws.close(4001, 'gone'); await this.ctx.storage.deleteAll(); this.room = null; this.keys = {}; return }
    G.tick(room, this.env2()); await this.done()
  }
}
