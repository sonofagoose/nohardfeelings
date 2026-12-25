// Whole games at every head count, played by random hands, checking what every phone is sent.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../game/rules.js'
import { clockIn, aboutHowLong, HOUR, DAY } from '../game/clock.js'
import { table, playOut, T0 } from './table.js'

for (const apart of [false, true]) for (const [lo, hi] of [[2, 9], [10, 15], [16, 20]]) test(`${lo} to ${hi} people ${apart ? 'apart' : 'in one place'}: every game finishes and nobody is sent a secret`, () => {
  for (let n = lo; n <= hi; n++) for (let seed = 1; seed <= 4; seed++) {
    const g = playOut(n, { seed, apart, heard: seed > 2, lazy: seed % 2 === 0 ? 0.6 : 0 }), res = g.room.result
    assert.ok(['saved', 'one', 'both', 'dead', 'alone', 'nobody'].includes(res.how))
    // the dead picked: somebody still alive, by more saves than the other one. If they didn't, it was a tie, and it went on the floor.
    const end = g.room.rounds.at(-1); if (res.how === 'saved') { assert.equal(end.kind, 'last'); assert.ok(res.saves[0] > res.saves[1]); assert.ok(Object.keys(end.saves).every((id) => !G.seatOf(g.room, id).alive)); assert.equal(end.tie, null) }
    if (n > 2 && ['one', 'both', 'dead'].includes(res.how)) assert.ok(!end.counted || end.lead.length === 2, 'on the floor only if the dead were split, or there was nobody to ask')
    if (n > 2 && ['one', 'saved'].includes(res.how)) assert.ok(G.living(g.room).includes(res.who[0]))
    if (res.how === 'dead' && n > 2) assert.equal(res.who.length, G.dead(g.room).length)
    const backs = g.room.rounds.filter((r) => r.kind === 'back').length
    if (!apart) assert.ok(backs <= 1); if (n <= 5) assert.equal(backs, 0)
    for (const r of g.room.rounds) if (r.cut && r.how === 'knife') assert.notEqual(r.cut, r.by)
    // unless everybody but one wandered off, and then there's nobody left to have a last night with
    if (g.room.days && !['alone', 'nobody'].includes(res.how)) assert.ok(g.ctx.now >= g.room.finale, 'a long game never ends before its last night')
  }
})

test('more people always means more time, if everybody takes all the time there is', () => {
  let before = 0
  for (let n = 2; n <= 20; n++) {
    let sum = 0
    for (let seed = 1; seed <= 8; seed++) { const t = table(n, { seed }); t.go(); const s = t.ctx.now; while (t.room.stage !== 'over') { for (const p of t.room.seats) p.missed = 0; t.due() } sum += t.ctx.now - s }
    assert.ok(sum > before, `${n} people took less time than ${n - 1}`); before = sum
    assert.ok(aboutHowLong(n) > (n > 2 ? aboutHowLong(n - 1) : 0))
  }
})

test('twenty people apart take about two weeks and end on the night everybody was told', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const g = playOut(20, { seed, apart: true, keen: true })
    const days = (g.room.finale - T0) / DAY
    assert.ok(days >= 12 && days <= 15, `${days} days`)
    assert.ok(g.ctx.now > g.room.finale && g.ctx.now < g.room.finale + 4 * HOUR)
    const c = clockIn('America/Chicago', g.room.finale); assert.equal(c.h, 20)
    const at = g.room.rounds.find((r) => !r.times), before = g.room.rounds.filter((r) => r.n < at.n)
    const left = 20 - before.filter((r) => r.cut && !G.isSide(r.cut)).length + before.filter((r) => r.kind === 'back').length - before.concat(at).reduce((k, r) => k + r.lost.length, 0)
    assert.ok(left >= 5 && left <= 10, `${left} left on the last night`)
  }
})

