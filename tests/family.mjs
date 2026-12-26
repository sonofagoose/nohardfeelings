// A family game, from the very first tap to the end, on the real room service. Two of them are real pages the size of an iPhone:
// whoever starts it, and somebody who pointed a camera at their phone. June hasn't got a phone, so she plays on Gloria's.
// The rest only send what their phones would. They play a practice round first, and then a whole game, and Marcus turns up in the middle of it.
//   npm run build && node tests/family.mjs [how many people] [folder for pictures]
import assert from 'node:assert/strict'
import { move } from './thumbs.mjs'
import { maybe, dice } from './table.js'
import { server, wait, big, btn, showing, begin, scan, inLobby } from './server.mjs'
const N = Number(process.argv[2] || 6), rnd = dice(Number(process.env.SEED || 7)), s = await server(8792, 115, process.argv[3]), { call, shot } = s
const strip = (p) => p.locator('.strip', { hasText: 'practice round' }).count(), says = (p, what) => p.waitForFunction((x) => new RegExp(x).test(document.querySelector('h1.big')?.textContent || ''), what)
// whoever's got Gloria's phone right now, and handing it to whoever it's waiting for
const holding = (p) => p.evaluate(() => document.querySelector('.peekbar button[aria-pressed=true]')?.textContent.replace('!', ''))
const pass = async (p) => { const b = p.locator('.peekbar button[aria-pressed=false]:has(.dot)'); if (!(await b.count())) return false; await b.first().click(); await btn(p, /^I’m /).click(); return true }

const A = await s.phone(), code = await begin(s, A, 'Gloria'), room = 'r/' + code.replace('-', '')
const B = await s.phone(); await scan(s, B, code, 'Ray'); await says(B, 'You’re in'); await shot(B, 'in')
await btn(A, 'More').click(); await shot(A, 'more'); await btn(A, 'Someone here doesn’t have a phone').click(); await A.fill('.sheet input', 'June'); await shot(A, 'no-phone'); await btn(A, 'Add them').click(); await A.waitForSelector('.peekbar'); await inLobby(A, 3)
const seats = []; for (const name of ['Bea', 'Jonah', 'Hollis', 'Theo', 'Ren', 'Dom', 'Priya', 'Wes'].slice(0, N - 3)) seats.push(await call(room + '/in', { name, tz: 'America/Chicago' }))
assert.ok(seats.every((x) => x.key), 'everybody got in'); await inLobby(A, N); await shot(A, 'everybody')
await btn(A, 'Start').click(); await says(A, 'Read this out loud'); await shot(A, 'rules'); await shot(B, 'got-the-rules'); await btn(A, 'Practice round first').click()
await B.locator('.strip', { hasText: 'practice round' }).waitFor(); await shot(B, 'practice-round')

const heads = { A: [], B: [] }, pages = [['A', A], ['B', B]], t0 = Date.now(); let v, idle = 0, passed = 0, trial = true
for (let i = 0; i < 2000; i++) {
  for (const x of seats) { v = (await call(room + '/do', { a: { t: 'wave' } }, x.key)).view; if (v.stage === 'over') break; const a = maybe(v, rnd); if (a) await call(room + '/do', { a }, x.key) }
  if (trial && !v.trial) { trial = false; assert.equal(v.rounds.length, 1); assert.ok(v.people.every((p) => p.alive), 'everyone’s back'); await wait(400); assert.equal(await strip(B), 0); console.log('ok  they played a practice round, and then everyone came back and it counted') }
  let busy = false
  if (pages.length < 3 && v.rounds.length === 2 && v.stage === 'save') { const C = await s.phone(); await scan(s, C, code, 'Marcus'); await C.getByText('has to let you in').waitFor(); await shot(C, 'late'); pages.push(['C', C]); heads.C = [] }
  for (const [k, p] of pages) { const h = await big(p); if (h && h !== heads[k].at(-1)) { heads[k].push(h); if (k === 'A') await shot(p, 'a') } if (await move(p)) busy = true; else if (k === 'A' && await pass(p)) { busy = true; if (++passed < 3) await shot(p, 'passed') } if (await showing(p)) busy = true }
  if (v.stage === 'over' && Object.values(heads).every((h) => h.at(-1)?.startsWith('END'))) break
  // nobody's doing anything, and nothing's playing on either page: on to the next thing that happens
  idle = busy ? 0 : idle + 1; if (idle > 1 && v.stage !== 'over') await call(room + '/skip', { ms: 6000 }, seats[0].key)
  await wait(60)
}
const nm = (id) => v.people.find((p) => p.id === id).name, winner = v.result.who.map(nm)
console.log('Gloria’s phone: ' + heads.A.join(' | ')); console.log('Ray’s: ' + heads.B.join(' | '))
assert.equal(v.stage, 'over'); assert.ok(!trial && passed > 1, 'the phone got passed back and forth'); assert.equal(v.people.length, N + 1); assert.ok(heads.C.length > 3); console.log('ok  Marcus turned up in round 2 and got let in')
for (const [k, me] of [['A', await holding(A)], ['B', 'Ray'], ['C', 'Marcus']]) { const h = heads[k].at(-1); assert.ok(h.startsWith('END'), `${me}’s phone never got to the end`); if (v.result.how !== 'dead' && winner.length === 1) assert.ok(winner[0] === me ? /You win/.test(h) : h.includes(winner[0]), `${me}’s phone says ${h}, and it was ${winner}`) }
assert.deepEqual(s.bad, []); console.log(`ok  ${N} people, ${v.rounds.length} rounds, ${v.result.how === 'saved' ? `the dead picked ${winner[0]}, ${v.result.saves.join(' to ')}` : `it was a tie, and then ${v.result.how}: ${winner.join(' and ')}`}. Gloria and June passed the phone ${passed} times. ${Math.round((Date.now() - t0) / 1000)}s, no errors`)
await s.done()
