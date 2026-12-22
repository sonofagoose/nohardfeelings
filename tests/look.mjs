// A picture of every screen, without playing a whole game to get to it.
//   node tests/look.mjs folder [part of a name, or several with | between them]
import { createRequire } from 'node:module'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { build } from 'vite'
import * as G from '../game/rules.js'
import * as W from '../game/words.js'
import { SEC, MIN, HOUR } from '../game/clock.js'
import { table, maybe, dice, pick } from './table.js'
const { chromium } = createRequire(import.meta.url)('playwright')

const NAMES = ['Ren', 'Tasha', 'Theo', 'Wes', 'Priya', 'Kelsey', 'Dom', 'Odell', 'Gloria', 'Hollis', 'Mina', 'Bea', 'Ray', 'Simone', 'Greg', 'Imani', 'Fern', 'Sam', 'Lorna', 'Christopher J']
// Play at random until something's true, then stop the clock.
function until(n, when, opt = {}) {
  for (let seed = opt.seed || 1; seed < 900; seed++) {
    const t = table(n, { ...opt, seed }), rnd = dice(seed * 31 + n); t.room.seats.forEach((s, i) => (s.name = NAMES[i]))
    const names = (id) => t.room.seats.find((s) => s.id === id)?.name
    if (opt.lobby) return t
    t.go()
    for (let i = 0; i < 2600 && t.room.stage !== 'over'; i++) {
      const who = when(t.room, t); if (who) return { ...t, who: who === true ? t.ids[0] : who }
      const id = pick(rnd, t.ids), v = G.view(t.room, id, t.ctx), a = maybe(v, rnd)
      if (a?.t === 'got') a.text = pick(rnd, W.PILE.got)
      if (a?.t === 'note') { const k = v.round?.knife === a.to ? 'beg' : 'plea'; a.k = 'beg'; a.text = W.lineFor(k, { seed: 'x', n: i }, { a: 'Dom', b: 'Wes' }) }
      if (v.stage === 'save' && v.round.up.includes(id) && rnd() < 0.2) { try { const to = pick(rnd, t.ids.filter((x) => x !== id)), up = v.round.up.filter((x) => x !== id && x !== to); t.act(id, { t: 'deal', to, cut: up[0], text: W.deal.cut(names(up[0])) }) } catch {} }
      if (a) { try { t.act(id, a) } catch (e) { if (!(e instanceof G.Nope)) throw e } }
      if (rnd() < 0.6) t.later(rnd() * { days: 50 * MIN, slow: 2 * MIN }[G.paceOf(t.room, t.ctx.now)] || rnd() * 5 * SEC)
    }
    const who = when(t.room, t); if (who) return { ...t, who: who === true ? t.ids[0] : who }
  }
  throw new Error('never happened')
}
const r = (room) => G.now3(room), not = (room, l, f = () => true) => room.seats.find((s) => !l.includes(s.id) && f(s))?.id
const at = (stage, f = () => true) => (room, t) => room.stage === stage && f(r(room), room, t)
const all = ['count', 'floor', 'wrong']
const wait = (t, ms) => { t.ctx.now += ms; return t }
const scenes = {
  'lobby, whoever started it': () => until(7, null, { lobby: 1 }),
  'lobby, everybody else': () => { const t = until(7, null, { lobby: 1 }); return { ...t, who: t.ids[3] } },
  'lobby, twelve': () => until(12, null, { lobby: 1 }),
  'lobby, two': () => until(2, null, { lobby: 1 }),
  'lobby, somebody sent you the link': () => { const t = until(5, null, { lobby: 1 }); t.room.seats[3].ask = true; return { ...t, who: t.ids[3] } },
  'lobby, one of you’s somewhere else': () => until(5, null, { lobby: 1, far: [3] }),
  'lobby, and it’s you': () => { const t = until(5, null, { lobby: 1, far: [3] }); return { ...t, who: t.ids[3] } },
  'reading it': () => until(7, at('read', (_, room) => room.reader), { heard: false }),
  'being read to': () => until(7, at('read', (_, room) => not(room, [room.reader])), { heard: false }),
  'being read to, somewhere else': () => until(7, at('read', (_, room) => room.seats[3].id), { heard: false, far: [3] }),
  'up, and one of you’s somewhere else': () => until(7, at('save', (x) => x.n === 2 && !x.up.includes('s4') && x.up[0]), { far: [3] }),
  'you’re somewhere else, might be cut': () => wait(until(7, at('knife', (x) => x.n === 2 && x.up.includes('s4') && x.knife !== 's4' && 's4'), { far: [3] }), 9 * SEC),
  'they’re caught, and they’re not here': () => wait(until(7, at('after', (x, room) => x.words?.broke?.length && x.words.who === 's4' && not(room, [x.cut, 's4'], (s) => s.alive)), { far: [3] }), 5 * SEC),
  'the last night, did you turn up': () => until(12, at('save', (x, room) => G.view(room, room.seats[2].id, { now: room.due - 5 * MIN }).tonight && not(room, x.up, (s) => s.alive)), { apart: true }),
  'up, first round': () => until(7, at('save', (x) => x.up[0])),
  'not up, first round': () => until(7, at('save', (x, room) => not(room, x.up))),
  'up, saved, second round': () => until(7, at('save', (x) => x.n === 2 && x.up.find((y) => x.saves[y]))),
  'saved, second round': () => until(7, at('save', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive && x.saves[s.id]))),
  'dead, saving': () => until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => !s.alive))),
  'counting': () => ({ ...until(7, at('knife', (x, room) => x.n === 1 && not(room, x.up))), no: ['count'], ms: 1900 }),
  'counting, dead': () => ({ ...until(7, at('knife', (x, room) => x.n === 3 && x.kind === 'cut' && !x.tie && not(room, x.up, (s) => !s.alive))), no: ['count'], ms: 4600 }),
  'the Knife, waiting': () => wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.knife)), 8 * SEC),
  'the Knife, go': () => wait(until(7, at('knife', (x) => x.n === 2 && !x.tie && x.knife)), 20 * SEC),
  'might be cut': () => wait(until(7, at('knife', (x) => x.n === 2 && x.up.find((y) => y !== x.knife))), 8 * SEC),
  'it’s over you': () => { const t = wait(until(7, at('knife', (x) => x.n === 2 && x.up.find((y) => y !== x.knife))), 20 * SEC); return { ...t, over: t.who } },
  'watching': () => wait(until(7, at('knife', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))), 9 * SEC),
  'watching it move': () => { const t = wait(until(7, at('knife', (x, room) => x.n === 2 && not(room, x.up, (s) => s.alive))), 20 * SEC); return { ...t, over: G.options(t.room)[0] } },
  'watching, dead': () => wait(until(7, at('knife', (x, room) => x.n === 3 && not(room, x.up, (s) => !s.alive))), 20 * SEC),
  'just cut': () => until(7, at('after', (x) => x.n === 2 && !x.words && x.how === 'knife' && x.cut)),
  'you did it': () => until(7, at('after', (x) => x.n === 2 && !x.words && x.how === 'knife' && x.by)),
  'they did it': () => until(7, at('after', (x, room) => x.n === 2 && !x.words && x.how === 'knife' && not(room, x.up, (s) => s.alive))),
  'reading your last words': () => until(7, at('after', (x) => x.n === 2 && x.words?.broke?.length && x.cut)),
  'look at them': () => until(7, at('after', (x, room) => x.n === 2 && x.words?.broke?.length && not(room, [x.cut, x.words.who], (s) => s.alive))),
  'caught': () => wait(until(7, at('after', (x) => x.n === 2 && x.words?.broke?.length && x.words.who)), 5 * SEC),
  'caught being nice': () => wait(until(7, at('after', (x) => x.words?.fact && !x.words.broke.length && x.words.who)), 5 * SEC),
  'somebody’s caught': () => wait(until(7, at('after', (x, room) => x.n === 2 && x.words?.broke?.length && not(room, [x.cut, x.words.who], (s) => s.alive))), 5 * SEC),
  'newly dead': () => ({ ...wait(until(7, at('after', (x) => x.n === 3 && x.words?.fact && x.cut)), 6 * SEC), also: ['said'] }),
  'on the floor, you': () => wait(until(7, at('floor', (x) => x.kind === 'cut' && x.tie.who.length === 2 && x.n > 1 && !x.tie.taps[x.tie.who[0]] && x.tie.who[0])), 8 * SEC),
  'on the floor, reading it out': () => until(7, at('floor', (x, room) => x.kind === 'cut' && x.tie.who.length === 2 && !Object.keys(x.tie.taps).length && room.rounds.filter((y) => y.tie).length === 1 && G.dead(room).length && [...room.seats].filter((s) => !s.alive).sort((a, b) => b.died.at - a.died.at)[0].id)),
  'on the floor, not you': () => until(7, at('floor', (x, room) => x.kind === 'cut' && x.tie.third && x.tie.third)),
  'three on the floor': () => wait(until(6, at('floor', (x) => x.kind === 'cut' && x.tie.who.length === 3 && !x.tie.taps[x.tie.who[0]] && x.tie.who[0])), 25 * SEC),
  'hands up': () => ({ ...until(7, at('knife', (x, room) => x.tie?.how === 'one' && not(room, x.tie.who))), no: ['floor'], ms: 2300 }),
  'who do I cut, boss': () => until(7, at('raccoon', (x, room) => Object.keys(x.orders).length && not(room, x.up, (s) => !s.alive))),
  'be nice to the dead': () => until(7, at('raccoon', (x) => x.up[0])),
  'wrong trash, reading it out': () => ({ ...until(7, at('save', (x, room) => x.kind === 'back' && [...room.seats].filter((s) => !s.alive).sort((a, b) => b.died.at - a.died.at)[0].id)), no: ['wrong'] }),
  'wrong trash, saving': () => until(7, at('save', (x, room) => x.kind === 'back' && not(room, x.up, (s) => s.alive))),
  'back from the dead': () => wait(until(7, at('knife', (x) => x.kind === 'back' && x.knife)), 20 * SEC),
  'the last two, you': () => wait(until(7, at('floor', (x) => x.kind === 'last' && !x.tie.taps[x.up[0]] && x.up[0])), 45 * SEC),
  'the last two, reading it out': () => until(7, at('floor', (x, room) => x.kind === 'last' && [...room.seats].filter((s) => !s.alive).sort((a, b) => b.died.at - a.died.at)[0].id)),
  'the last two, dead': () => until(7, at('floor', (x, room) => x.kind === 'last' && [...room.seats].filter((s) => !s.alive).sort((a, b) => a.died.at - b.died.at)[0].id)),
  'you win': () => until(7, (room) => room.stage === 'over' && room.result.how === 'one' && room.result.who[0]),
  'somebody else wins': () => until(7, (room) => room.stage === 'over' && room.result.how === 'one' && not(room, room.result.who)),
  'the dead win': () => until(7, (room) => room.stage === 'over' && room.result.how === 'dead' && room.result.who[0]),
  'two people': () => wait(until(2, at('floor', (x) => x.n === 3 && !x.tie.taps[x.up[0]] && x.up[0])), 20 * SEC),
  'days, reading it yourself': () => ({ ...until(12, at('save', (x, room) => not(room, x.up)), { apart: true }), rules: false }),
  'days, up': () => until(12, at('save', (x) => x.n === 3 && x.up[0]), { apart: true }),
  'days, while you were gone': () => { const t = until(12, at('knife', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive)), { apart: true }); return { ...t, eyes: { game: 1, at: Date.now() - 9 * HOUR, i: t.room.feed.findIndex((e) => e.n === 2 && e.k === 'words') } } },
  'days, might be cut': () => until(12, at('knife', (x) => x.n === 3 && x.up.find((y) => y !== x.knife)), { apart: true }),
  'days, after': () => wait(until(12, at('after', (x, room) => x.words?.broke?.length && not(room, [x.cut, x.words.who], (s) => s.alive)), { apart: true }), 5 * SEC),
  'twenty in one place, up': () => until(20, at('save', (x) => x.n === 2 && x.up[0])),
  'tell them': () => ({ ...until(7, at('save', (x, room) => not(room, x.up))), tap: ['.gotbtn'] }),
  'make a deal': () => { const t = until(7, at('save', (x) => x.n === 2 && x.up[0])); return { ...t, tap: ['.foot .pair .btn:last-child', '.sheet .picks .btn'] } },
  'everybody, one somewhere else': () => ({ ...until(7, at('save', (x, room) => x.n === 3 && not(room, [...x.up, 's4'], (s) => s.alive)), { far: [3] }), tap: ['.tools .chip'] }),
  'everybody': () => ({ ...until(7, at('save', (x, room) => x.n === 3 && not(room, x.up, (s) => s.alive))), tap: ['.tools .chip'] }),
  'one person': () => ({ ...until(7, at('save', (x, room, t) => x.n === 4 && room.mail.filter((m) => m.k === 'got' && room.rounds.slice(0, 3).some((y) => y.up.includes(m.to)) && G.seatOf(room, m.to).alive).slice(-1)[0]?.to)), tap: ['.tools .chip', '.people li:nth-child(3) button'] }),
  'what everybody did': () => ({ ...wait(until(7, at('knife', (x, room) => x.n === 3 && not(room, x.up, (s) => !s.alive))), 20 * SEC), tap: ['.foot .btn'] }),
  'menu': () => ({ ...until(7, at('save', (x, room) => not(room, x.up))), tap: ['.tools .chip:last-child'] }),
  'how it works': () => ({ ...until(7, at('save', (x, room) => not(room, x.up))), tap: ['.tools .chip:last-child', '.menu > .btn:nth-of-type(2)'] }),
}

const folder = process.argv[2] || mkdtempSync(join(tmpdir(), 'nhf-look-')), only = process.argv[3], [w, h] = (process.env.SIZE || '390x844').split('x').map(Number)
mkdirSync(folder, { recursive: true })
const out = mkdtempSync(join(tmpdir(), 'nhf-lookb-'))
writeFileSync(join(out, 'index.html'), '')
await build({ configFile: false, logLevel: 'error', root: process.cwd(), base: './', esbuild: { jsx: 'automatic', jsxImportSource: 'preact' }, build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 0, rollupOptions: { input: 'tests/look.jsx', output: { entryFileNames: 'look.js', assetFileNames: '[name][extname]' } } } })
const types = { js: 'text/javascript', css: 'text/css', html: 'text/html', woff2: 'font/woff2', woff: 'font/woff' }
const srv = createServer(async (q, s) => { const f = q.url === '/' ? null : q.url.slice(1).split('?')[0]; if (!f) { s.setHeader('content-type', 'text/html'); return s.end('<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><meta name=theme-color><link rel=stylesheet href=look.css><div id=app></div><script type=module src=look.js></script>') } try { s.setHeader('content-type', types[f.split('.').pop()] || 'text/plain'); s.end(await readFile(join(out, f))) } catch { s.statusCode = 404; s.end() } }).listen(0, '127.0.0.1')
await new Promise((f) => srv.once('listening', f))
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })).newPage(), bad = []
page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && bad.push(m.text()))
await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.waitForFunction(() => window.show)
let i = 0; const report = []
for (const [title, make] of Object.entries(scenes)) {
  i++; if (only && !new RegExp(only).test(title)) continue
  let t; try { t = make() } catch (e) { report.push(`${title}: ${e.message}`); continue }
  const who = t.who || t.ids[0], view = G.view(t.room, who, t.ctx), seen = { eyes: t.eyes }, before = bad.length
  for (const x of t.room.rounds) for (const k of all) if (!(t.no || []).includes(k) || x.n !== t.room.rounds.length) seen[`${t.room.game}:${x.n}:${k}`] = 1
  for (const k of t.also || []) seen[`${t.room.game}:${t.room.rounds.length}:${k}`] = 1
  if (t.rules === false) { await page.reload(); await page.waitForFunction(() => window.show) }
  await page.evaluate((s) => window.show(s), JSON.parse(JSON.stringify({ view, mail: G.mailFor(t.room, who), over: t.over, seen, rules: t.rules })))
  await page.waitForTimeout(t.ms || 900)
  for (const sel of t.tap || []) { await page.locator(sel).first().click({ timeout: 2000 }).catch((e) => bad.push(title + ': ' + e.message.split('\n')[0])); await page.waitForTimeout(350) }
  await page.screenshot({ path: join(folder, `${String(i).padStart(2, '0')}.png`) })
  const size = await page.evaluate(() => { const d = document.scrollingElement, foot = document.querySelector('.foot')?.getBoundingClientRect(); const small = [...document.querySelectorAll('#app *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15 && !e.closest('.magnet')).map((e) => e.textContent.slice(0, 20)); return { tall: d.scrollHeight - innerHeight, wide: d.scrollWidth - innerWidth, small: [...new Set(small)].slice(0, 3), foot: foot ? Math.round(foot.height) : 0 } })
  report.push(`${String(i).padStart(2, '0')} ${title}${size.tall > 0 ? `  (scrolls ${size.tall})` : ''}${size.wide > 0 ? `  TOO WIDE by ${size.wide}` : ''}${size.small.length ? '  small text: ' + size.small.join(' / ') : ''}${bad.length > before ? '  ERROR ' + bad.slice(before).join(' | ').slice(0, 200) : ''}`)
}
console.log(report.join('\n')); console.log(bad.length ? bad.length + ' errors' : 'no errors'); await browser.close(); srv.close()
