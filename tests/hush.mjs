// While the raccoon's counting, nothing else on the phone gives it away: not the top of the screen, not a buzz, not a message.
//   node tests/hush.mjs
import assert from 'node:assert/strict'
import * as G from '../game/rules.js'
import { table } from './table.js'
import { onePhone } from './page.mjs'

const { page, bad, close } = await onePhone(390, 844), t = table(7, { seed: 4 }); t.go()
const [a, b, c, ...others] = t.ids, r = G.now3(t.room), mail = []; t.room.trash = others; r.up = [a, b, c]
const send = (f) => page.evaluate(([w, s]) => window[w](s), [f, JSON.parse(JSON.stringify({ view: G.view(t.room, a, t.ctx), mail, seen: { [`${t.room.game}:1:pull`]: 1, [`${t.room.game}:1:names`]: 1 } }))])
const note = (text) => mail.push({ i: mail.length, from: b, to: a, k: 'note', n: 1, text })
const phone = () => page.evaluate(() => ({ big: document.querySelector('.big').textContent, top: getComputedStyle(document.querySelector('.bar')).visibility, says: [...document.querySelectorAll('.toast, .inbox li')].map((x) => x.textContent).join(' / '), buzzes: window.buzzed.length }))
await page.evaluate(() => { window.buzzed = []; navigator.vibrate = (p) => { if (Array.isArray(p) || p > 12) window.buzzed.push(p); return true } }) // each save lands with a little tick of its own

await send('show'); await page.waitForTimeout(400); note('I got you, probably.'); await send('next'); await page.waitForTimeout(300)
let x = await phone(); assert.match(x.says, /probably/); assert.equal(x.top, 'visible'); const before = x.buzzes; assert.equal(before, 1)
for (const [w, who] of [[a, b], [b, a], [c, a], [others[0], a], [others[1], b], [others[2], a], [others[3], c]]) t.act(w, { t: 'save', who }); if (t.room.stage === 'save') t.due()
await send('next'); await page.waitForTimeout(700); note('Please don’t cut me.'); await send('next'); await page.waitForTimeout(500)
x = await phone(); assert.match(x.big, /counting/); assert.equal(x.top, 'hidden'); assert.equal(x.says, ''); assert.equal(x.buzzes, before)
await page.waitForFunction(() => /You have the Knife/.test(document.querySelector('.big').textContent), null, { timeout: 12000 }); await page.waitForTimeout(300)
x = await phone(); assert.equal(x.top, 'visible'); assert.equal(x.says.split('don’t cut me').length, 2, 'it says it once: ' + x.says); assert.equal(x.buzzes, before + 2); assert.deepEqual(bad, [])
console.log('ok  he counts, and nothing gives it away'); await close()
