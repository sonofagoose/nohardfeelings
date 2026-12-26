// Pretend people: they sit in the same seats and play by the same rules, and there's only ever as much of them as somebody asked for.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../game/rules.js'
import * as C from '../game/cast.js'
import { could, forPhone, askFor, happened } from '../game/practice.js'
import { table, practice, playOut } from './table.js'

const pretend = (room) => room.seats.filter((s) => s.pretend), names = (room) => room.seats.map((s) => s.name)
const lobby = (n, fake) => { const t = table(n); t.act(t.ids[0], { t: 'pretend', n: fake }); return t }

test('whoever started it can fill the empty seats, and nobody else can', () => {
  const t = lobby(1, 6)
  assert.equal(t.room.seats.length, 7); assert.equal(pretend(t.room).length, 6); assert.equal(new Set(names(t.room)).size, 7, 'no two with the same name')
  t.act(t.ids[0], { t: 'pretend', n: 2 }); assert.equal(pretend(t.room).length, 2)
  t.act(t.ids[0], { t: 'pretend', n: 23 }); assert.equal(t.room.seats.length, G.MOST)
  for (const n of [24, -1, 1.5, 'lots', undefined]) assert.throws(() => t.act(t.ids[0], { t: 'pretend', n }), G.Nope, String(n))
  const two = table(2); assert.throws(() => two.act(two.ids[1], { t: 'pretend', n: 3 }), /host/)
})

test('somebody real sits down, and the pretend people go', () => {
  const t = lobby(1, 23), { seat } = G.arrive(t.room, { name: 'Ray' }, t.ctx) // full up, and there's still room for somebody real
  assert.equal(t.room.seats.length, 2); assert.ok(G.seatOf(t.room, seat)); assert.equal(pretend(t.room).length, 0)
  // they can have the same name as somebody pretend, because that one isn't staying
  const u = lobby(1, 5), who = pretend(u.room)[2].name; G.arrive(u.room, { name: who }, u.ctx); assert.deepEqual(names(u.room), ['P1', who])
})

test('nobody can make themselves pretend, or say they’re somebody who is', () => {
  const t = table(1), { seat } = G.arrive(t.room, { name: 'Ray', pretend: true }, t.ctx); assert.equal(G.seatOf(t.room, seat).pretend, false)
  const u = lobby(1, 4); assert.equal(G.claim(u.room, { name: pretend(u.room)[0].name }, u.ctx), null)
  // By yourself with pretend people, their names are free for whoever turns up. Once there's a game on with other real people in it, they aren't.
  u.go(); const { name } = pretend(u.room)[0]; assert.ok(G.arrive(u.room, { name }, u.ctx).door)
  const w = table(2); w.act(w.ids[0], { t: 'pretend', n: 3 }); w.go(); assert.throws(() => G.arrive(w.room, { name: pretend(w.room)[0].name }, w.ctx), /raccoon/)
})

test('somebody real always has the rules, and it’s always somebody real who started it', () => {
  for (let seed = 1; seed < 30; seed++) {
    const t = table(3, { seed, heard: false }); t.act(t.ids[0], { t: 'pretend', n: 4 }); t.go()
    assert.equal(t.room.stage, 'read'); assert.ok(t.ids.includes(t.room.reader))
    for (let i = 0; i < 2; i++) { t.act(t.room.reader, { t: 'pass' }); assert.ok(t.ids.includes(t.room.reader)) }
    assert.throws(() => t.act(t.room.reader, { t: 'pass' }), /onlyyou/)
    t.act(t.ids[0], { t: 'bye' }); assert.ok(t.ids.includes(t.room.host))
  }
})

test('practice plays out at every size, whatever the one real person does', () => {
  for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16, 24]) for (const hands of n < 20 ? ['taps', 'skips', 'nothing'] : ['taps']) {
    const { room, out } = practice(n, { seed: n, hands }); assert.equal(room.stage, 'over', `${n}, ${hands}`)
    if (n > 2) assert.ok(out[0].n.vote || out[0].n.cutyou || out[0].how, 'something happened')
  }
})

test('they talk out loud, one at a time, and only ever say something that’s written down for them to say', () => {
  const { room, out } = practice(7, { seed: 3 }), who = new Set(pretend(room).map((s) => s.id))
  assert.ok(out[0].lines.length > 20, 'a room with people in it')
  for (const x of out[0].lines) { assert.ok(who.has(x.by)); assert.ok(x.text.length < 110); assert.doesNotMatch(x.text, /[{}]|undefined/) }
})

test('one practice game shows you nearly everything, and two show you all of it', () => {
  for (const n of [6, 7, 9]) {
    const tries = Array.from({ length: 6 }, (_, i) => practice(n, { seed: i + 1, games: 2 }).out), left = (g) => tries.map((o) => o[g].left.length)
    assert.ok(Math.max(...left(0)) <= could(n).length / 3, `${n} people: after one game, ${tries.map((o) => o[0].left).join(' | ')}`)
    assert.ok(left(1).reduce((a, b) => a + b, 0) <= 2, `${n} people: after two, ${tries.map((o) => o[1].left).join(' | ')}`)
  }
})

test('ask to see something and it comes up', () => {
  for (const k of ['one', 'leave', 'grabs', 'handed', 'mine', 'late']) for (const seed of [1, 2, 3]) {
    const { out, cast } = practice(7, { seed, wish: k }); assert.ok(out[0].n[k], `${k} never happened`); assert.equal(cast.wish, null, 'and then it’s done with')
  }
  const t = lobby(1, 6), cast = C.newCast(); t.go(); C.catchUp(t.room, cast)
  assert.equal(askFor(t.room, cast, 'sidetie'), false, 'there aren’t any sides with seven'); assert.equal(askFor(t.room, cast, '__proto__'), false)
  assert.ok(askFor(t.room, cast, 'tape')); assert.equal(forPhone(t.room, cast).wish, 'tape'); askFor(t.room, cast, 'tape'); assert.equal(forPhone(t.room, cast).wish, null, 'tap it again to change your mind')
})

test('skipping ahead stops at the next thing, and nobody’s wandered off because of it', () => {
  const t = lobby(1, 6), cast = C.newCast(); t.go(); C.catchUp(t.room, cast)
  for (let i = 0; i < 300 && t.room.stage !== 'over'; i++) {
    const was = [t.room.stage, t.room.rounds.length], left = t.room.due - t.ctx.now, gone = C.skipAhead(t.room, cast, t.ctx); t.ctx.now += gone; C.catchUp(t.room, cast)
    for (const d of t.room.doors.slice()) t.act(t.ids[0], { t: 'door', id: d.id, ok: true })
    assert.ok(gone <= left + 61e3, 'never more than it would have taken'); assert.ok(t.room.rounds.length - was[1] <= 1, 'never two rounds at once')
    assert.equal(G.seatOf(t.room, t.ids[0]).died?.how === 'wander', false)
  }
  assert.equal(t.room.stage, 'over')
})

test('while you’re holding somebody’s phone, they don’t do anything', () => {
  const t = lobby(1, 6), cast = C.newCast(); t.go(); C.catchUp(t.room, cast); const it = pretend(t.room)[0].id
  for (let i = 0; i < 40; i++) { t.ctx.now += 1000; C.turns(t.room, cast, t.ctx, { away: new Set([it]) }) }
  assert.equal(G.now3(t.room).saves[it], undefined); assert.ok(pretend(t.room).slice(1).every((s) => G.now3(t.room).saves[s.id]), 'everybody else has saved somebody')
})

test('somebody real at the door ends the practice game, and everybody pretend goes', () => {
  const t = lobby(1, 6), cast = C.newCast(); t.go(); C.catchUp(t.room, cast)
  G.arrive(t.room, { name: 'Bea' }, t.ctx); const d = G.view(t.room, t.ids[0], t.ctx).doors[0]; assert.equal(d.ends, true, 'and it says so before you let them in')
  t.act(t.ids[0], { t: 'door', id: d.id, ok: true }); assert.equal(t.room.stage, 'lobby'); assert.deepEqual(names(t.room), ['P1', 'Bea'])
  // a pretend latecomer doesn't
  const u = lobby(1, 6); u.go(); G.arrive(u.room, { name: 'Zed' }, u.ctx, true); assert.equal(G.view(u.room, u.ids[0], u.ctx).doors[0].ends, false)
  // and with more than one real person, letting somebody in is only letting somebody in
  const w = table(3); w.act(w.ids[0], { t: 'pretend', n: 3 }); w.go(); G.arrive(w.room, { name: 'Bea' }, w.ctx); const e = G.view(w.room, w.ids[1], w.ctx).doors[0]; assert.equal(e.ends, false)
  w.act(w.ids[1], { t: 'door', id: e.id, ok: true }); assert.equal(w.room.stage, 'save'); assert.equal(w.room.seats.length, 7)
})

test('leave a practice game and there’s nothing left of it', () => {
  const t = lobby(1, 6); t.go(); t.act(t.ids[0], { t: 'bye' }); assert.equal(t.room.stage, 'lobby'); assert.equal(t.room.seats.length, 0)
})

test('some real people and some pretend ones play a whole game together', () => {
  for (const [n, fake] of [[2, 3], [3, 4], [5, 4], [4, 9]]) {
    const t = lobby(n, fake), cast = C.newCast(), said = []; t.go(); C.catchUp(t.room, cast)
    for (let i = 0; i < 9000 && t.room.stage !== 'over'; i++) { t.ctx.now += 1000; const x = C.turns(t.room, cast, t.ctx); if (x.aloud) said.push(x.aloud); G.tick(t.room, t.ctx); C.catchUp(t.room, cast); if (i % 3 === 0) for (const id of t.ids) { const v = G.view(t.room, id, t.ctx); if (v.stage === 'save' && !v.mine.save) { const x = v.round.up.find((y) => y !== id && y !== v.you.side); try { t.act(id, { t: 'save', who: x }) } catch (e) { if (!(e instanceof G.Nope)) throw e } } } }
    assert.equal(t.room.stage, 'over', `${n} and ${fake}`); assert.ok(said.length > 5)
    assert.ok(!t.room.seats.some((s) => s.pretend && s.late), 'nobody pretend turns up late when there are real people to turn up')
  }
})

test('a practice round is a real round that doesn’t count', () => {
  for (const n of [3, 6, 11]) {
    const t = table(n, { heard: false, seed: n }); t.go(); t.act(t.room.reader, { t: 'read', trial: true })
    assert.equal(t.room.trial, true); assert.equal(t.room.stage, 'save'); assert.equal(G.view(t.room, t.ids[1], t.ctx).trial, true)
    let saw = false
    for (let i = 0; i < 60 && t.room.trial; i++) { if (t.room.stage === 'after') { saw = true; assert.equal(G.view(t.room, t.ids[0], t.ctx).next, 'real') } t.due() }
    assert.ok(saw); assert.equal(t.room.trial, false); assert.equal(t.room.game, 2)
    assert.equal(t.room.stage, 'save', 'nobody has to hear the rules again'); assert.equal(G.now3(t.room).n, 1); assert.equal(G.living(t.room).length, n, 'everybody’s back')
    assert.ok(t.room.seats.every((s) => !s.favor.used && !s.favor.lost), 'and so are the favors'); assert.equal(t.room.mail.length, 0)
  }
  // practicing by yourself is all practice, so there's no practice round in it
  const u = table(1, { heard: false }); u.act(u.ids[0], { t: 'pretend', n: 5 }); u.go(); u.act(u.ids[0], { t: 'read', trial: true }); assert.equal(u.room.trial, false)
})

test('no two games that count are any different because there’s such a thing as pretend people', () => {
  const { room } = playOut(7, { seed: 5 }), v = G.view(room, room.seats[0].id, { now: 0, online: null }); assert.equal(v.trial, false); assert.ok(v.people.every((p) => !p.pretend)); assert.deepEqual(Object.keys(happened(room)).filter((k) => !could(7).includes(k)), [])
})
