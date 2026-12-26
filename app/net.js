// One phone's line to the room. Taps go up, this phone's own version of the game comes down.
// It drops and comes back all the time, because phones do.

const KEEP = 'nhf.games', DONE = 'nhf.done'
const read = () => { try { return JSON.parse(localStorage.getItem(KEEP) || '{}') || {} } catch { return {} } }
const write = (o) => { try { localStorage.setItem(KEEP, JSON.stringify(o)) } catch {} }
export const games = () => Object.entries(read()).map(([code, g]) => ({ code, ...g })).sort((a, b) => b.at - a.at)
export const remember = (code, g) => { const all = read(); all[code] = { ...all[code], ...g, at: Date.now() }; for (const k of Object.keys(all)) if (Date.now() - all[k].at > 60 * 864e5) { delete all[k]; try { localStorage.removeItem(SEEN + k) } catch {} } write(all) }
// Somebody else's seat on this phone, because their battery died. It gets its own line to the room.
export const guests = (code) => read()[code]?.more || []
export const setGuests = (code, more) => { const all = read(); if (all[code]) { all[code].more = more; write(all) } }
export const forget = (code) => { const all = read(); delete all[code]; write(all); try { localStorage.removeItem(SEEN + code); localStorage.setItem(DONE, [code, ...(localStorage.getItem(DONE) || '').split(',')].slice(0, 40).join(',')) } catch {} }
// a game this phone's finished with, so an old Home Screen icon doesn't keep walking back into it
export const finished = (code) => { try { return (localStorage.getItem(DONE) || '').split(',').includes(code) } catch { return false } }

// What this phone has already shown you, so nothing plays twice and nothing gets missed. Somebody else's seat on it has a page of its own.
const SEEN = 'nhf.seen.', READ = 'nhf.read'
let told = false
const page = (conn) => (conn.guest && !conn.look ? [sessionStorage, SEEN + conn.code + conn.guest] : [localStorage, SEEN + conn.code])
const pageOf = (conn) => { try { const [where, k] = page(conn); return JSON.parse(where.getItem(k) || '{}') || {} } catch { return {} } }
// In practice, if you watched the raccoon count on one phone, you don't have to sit through it again on the next. The notes are still whoever's they are.
export function seenIn(conn) { const o = pageOf(conn); if (conn.look) { delete o.mail; delete o.eyes } return o }
export function keepSeen(conn, o) { try { const [where, k] = page(conn); if (conn.look) { const { mail, eyes } = pageOf(conn); o = { ...o, mail, eyes } } where.setItem(k, JSON.stringify(o)) } catch {} }
// somebody's read you the rules, or you've read them yourself
export function knowsRules(yes) { if (yes) { told = true; try { localStorage.setItem(READ, '1') } catch {} } try { return told || localStorage.getItem(READ) === '1' } catch { return told } }
export const keyFor = (code) => read()[code]?.key || null

export async function call(path, body, key) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000)
  try {
    const res = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', signal: ctl.signal, credentials: 'same-origin', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(key ? { authorization: 'Bearer ' + key } : {}) }, body: body ? JSON.stringify(body) : undefined })
    return await res.json()
  } catch { return { no: 'net' } } finally { clearTimeout(t) }
}

// guest: whoever else is on this phone. look: they're pretend, and you're only holding their phone for a minute.
export function connect(code, key, guest = '', look = false) {
  let ws = null, dead = false, tries = 0, timer = 0, beat = 0, pong = 0, rev = 0, quiet = 0
  const subs = new Set(), state = { view: null, mail: [], status: 'joining', waiting: null, no: null, offset: 0 }
  const say = () => { for (const f of subs) f({ ...state }) }
  const stop = (no) => { if (dead) return; state.no = no; dead = true; if (!guest) forget(code); say() }
  // The room sends what's changed since last time. A tap's own answer is a whole view, and counts only if it's newer.
  const got = (m) => {
    if (m.no) return stop(m.no)
    if ('over' in m) { state.over = m.over; return say() }
    if (m.aloud) { state.aloud = { ...m.aloud, at: Date.now(), n: state.view?.round?.n }; return say() }
    if (m.waiting) { state.waiting = m.waiting; state.status = 'on'; return say() }
    if (!m.view) return
    if (m.all) state.mail = m.mail || []
    else if (m.mail?.length) { const have = new Set(state.mail.map((x) => x.i)); state.mail = [...state.mail, ...m.mail.filter((x) => !have.has(x.i))] }
    if (m.full || m.rev > rev) {
      const view = m.full || m.whole ? m.view : { ...state.view, ...m.view }
      for (const k of m.gone || []) delete view[k]
      if (view.stage !== 'knife') state.over = null
      rev = m.rev; state.view = view; state.offset = view.now - Date.now()
    }
    state.waiting = null; state.status = 'on'; say()
  }
  const lost = () => { quiet ||= setTimeout(() => { quiet = 0; state.status = 'off'; say() }, 2500) }
  // it won't open: is the game even there, and are we still in it?
  const check = async () => { const x = await call('r/' + code, null, key); if (x.no === 'nocode') stop('gone'); else if (!x.no && !x.known) stop('signedout') }
  const open = () => {
    if (dead || (ws && ws.readyState < 2)) return
    clearTimeout(timer)
    const mine = (ws = new WebSocket(location.origin.replace(/^http/, 'ws') + `/api/r/${code}/live`)), v = state.view
    mine.onopen = () => { tries = 0; clearTimeout(quiet); quiet = 0; pong = Date.now(); mine.send(JSON.stringify({ hello: 1, key, here: document.visibilityState !== 'hidden', m: state.mail.length ? state.mail[state.mail.length - 1].i + 1 : 0, game: v?.game, alive: v?.you.alive })) }
    mine.onmessage = (e) => { pong = Date.now(); clearTimeout(quiet); quiet = 0; if (e.data === 'pong') { if (state.status === 'off') { state.status = 'on'; say() } return } try { got(JSON.parse(e.data)) } catch (x) { console.error(x) } }
    mine.onclose = () => { if (ws !== mine) return; ws = null; if (dead) return; lost(); if (++tries === 2) check(); timer = setTimeout(open, Math.min(4000, 200 * 2 ** tries)) }
    mine.onerror = () => mine.close()
  }
  const wake = () => {
    if (dead) return
    if (document.visibilityState === 'hidden') { try { ws?.send(JSON.stringify({ here: false })) } catch {} return }
    if (!ws || ws.readyState !== 1 || Date.now() - pong > 25000) { try { ws?.close() } catch {} ws = null; open() } else { ws.send(JSON.stringify({ here: true })); ws.send('ping') }
  }
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake); addEventListener('offline', lost); addEventListener('pageshow', wake)
  beat = setInterval(() => { if (ws?.readyState === 1 && document.visibilityState !== 'hidden') { if (Date.now() - pong > 25000) { ws.close(); ws = null; open() } else ws.send('ping') } }, 9000)
  open()
  return {
    code, key, guest, look,
    // practice: pick up somebody's phone, ask to see something, or get on with it
    pickUp: (seat) => call(`r/${code}/look`, { seat }, key), wish: (k) => call(`r/${code}/wish`, { k }, key), skip: () => call(`r/${code}/skip`, {}, key),
    tapMe: (to, first) => call(`r/${code}/tap`, { to, first }, key),
    hover(id) { try { ws?.readyState === 1 && ws.send(JSON.stringify({ over: id })) } catch {} },
    sub(f) { subs.add(f); f({ ...state }); return () => subs.delete(f) },
    async act(a) {
      const id = Math.random().toString(36).slice(2, 12)
      for (let i = 0; i < 4; i++) { const r = await call(`r/${code}/do`, { a, id }, key); if (r.no !== 'net') { if (r.view) got({ view: r.view, rev: r.rev, whole: 1 }); return r } await new Promise((f) => setTimeout(f, 500 * (i + 1))) }
      return { no: 'net' }
    },
    close() { dead = true; clearInterval(beat); clearTimeout(timer); clearTimeout(quiet); document.removeEventListener('visibilitychange', wake); removeEventListener('online', wake); removeEventListener('offline', lost); removeEventListener('pageshow', wake); try { ws?.close() } catch {} },
  }
}
