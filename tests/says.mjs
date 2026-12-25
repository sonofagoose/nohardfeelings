// What's on somebody's phone, word for word, at any moment of a game played by hand.
//   node tests/says.mjs playthroughs/by-hand/seven.json "round 2 knife" Wes,Ren
//   node tests/says.mjs playthroughs/by-hand/seven.json all      every phone, the whole game
// The moments are: read, names, talk, saved, count, floor, hands, knife, raccoon, cut, words, end. Leave them out to list them.
import { readFileSync } from 'node:fs'
import * as G from '../game/rules.js'
import { playByHand } from './hand.mjs'
import { onePhone } from './page.mjs'

const [, , file, when, who] = process.argv, { stops } = playByHand(JSON.parse(readFileSync(file, 'utf8')))
if (!when) { console.log(stops.map((s) => s.what).join('\n')); process.exit() }
const { page, bad, close } = await onePhone()
for (const s of stops.filter((s) => when === 'all' || when.split('|').some((w) => s.what === w.trim()))) {
  const people = !who || who === 'all' ? s.room.seats.map((x) => x.name) : who.split(',')
  for (const n of people) {
    const seat = s.room.seats.find((x) => x.name === n); if (!seat) continue
    const ctx = { now: s.now, rnd: Math.random, online: null }, seen = { eyes: 1 }
    for (const x of s.room.rounds) for (const k of ['count', 'floor', 'floor2', 'floor3', 'wrong']) seen[`${s.room.game}:${x.n}:${k}`] = 1
    // the raccoon picking sides plays once, when the names come out. A side getting cut plays at the moment it happens.
    if (!/ 1 names$/.test(s.what)) seen[`${s.room.game}:1:deal`] = 1
    for (const x of s.room.rounds) if (!(/side cut$/.test(s.what) && x.n === s.room.rounds.length - 1)) seen[`${s.room.game}:${x.n}:tcut`] = 1
    await page.evaluate((x) => window.show(x), JSON.parse(JSON.stringify({ view: G.view(s.room, seat.id, ctx), mail: G.mailFor(s.room, seat.id), over: null, seen, rules: true })))
    await page.waitForTimeout(when === 'all' ? 60 : 450); const said = await page.evaluate(() => document.getElementById('app').innerText)
    console.log(`\n### ${s.what}: ${n}\n` + said.replace(/\n{2,}/g, '\n').trim())
  }
}
if (bad.length) console.log('ERRORS', bad.slice(0, 3)); await close()
