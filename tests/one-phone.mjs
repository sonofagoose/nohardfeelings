// Practice, from the very first tap to the end, on the real room service: one real page, and everybody else is pretend.
// Then somebody real turns up, and the pretend people go.
//   npm run build && node tests/one-phone.mjs [how many people] [days] [folder for pictures]
import assert from 'node:assert/strict'
import { move } from './thumbs.mjs'
import { server, wait, big, btn, showing, begin, scan, inLobby } from './server.mjs'
const [n = '7', ...rest] = process.argv.slice(2), N = Number(n), days = rest[0] === 'days', shots = rest[days ? 1 : 0]
const s = await server(8793 + N, 115, shots), A = await s.phone(process.env.SIZE ? { viewport: Object.fromEntries(process.env.SIZE.split('x').map((x, i) => [['width', 'height'][i], Number(x)])) } : {})

const code = await begin(s, A, 'Kid'), room = 'r/' + code.replace('-', ''), key = await A.evaluate(() => Object.values(JSON.parse(localStorage.getItem('nhf.games')))[0].key), look = async () => (await s.call(room + '/do', { a: { t: 'wave' } }, key)).view
await btn(A, 'Practice with pretend people').click(); await inLobby(A, 7)
for (let i = 7; i !== N; i += Math.sign(N - 7)) await btn(A, N > 7 ? 'One more' : 'One fewer').click()
await inLobby(A, N); if (days) await btn(A, /^No$/).click(); await s.shot(A, 'lobby'); await btn(A, /^Start$/).click()

const t0 = Date.now(), heads = [], others = Math.min(2, N - 1); let idle = 0, held = 0, asked = false
while (true) {
  const did = await move(A), show = await showing(A), h = await big(A)
  if (h !== heads.at(-1)) { heads.push(h); await s.shot(A, 'kid') }
  if (h.startsWith('END ')) break
  // a couple of times, see what's on somebody else's phone, do something with it, and go back to your own
  if (held < others && heads.length > (N < 4 ? 1 : 6 + held * 9) && !(await A.locator('.sheet').count()) && await A.locator('.peekbar button[aria-pressed=false]').count()) {
    const who = A.locator('.peekbar button[aria-pressed=false]').nth(held), name = await who.textContent(); await who.click()
    await A.waitForFunction((x) => document.querySelector('.peekbar button[aria-pressed=true]')?.textContent === x, name); await A.waitForSelector('h1.big'); await s.shot(A, 'holding-' + name.toLowerCase()); console.log(`${name}’s phone: ${await big(A)}`)
    for (let i = 0; i < 6; i++) { await move(A); await wait(120) }
    if (await A.locator('.sheet').count()) await A.keyboard.press('Escape')
    await btn(A, 'Yours').click(); await A.waitForFunction(() => document.querySelector('.peekbar button[aria-pressed=true]')?.textContent === 'Yours'); held++
  }
  // and ask to see something
  if (!asked && heads.length > (N < 4 ? 2 : 9) && !(await A.locator('.sheet').count()) && await A.locator('.peekbar .seen').count()) { await A.locator('.peekbar .seen').click(); await A.waitForSelector('.seenlist li'); const b = A.locator('.seenlist li button:not(.done):not(:disabled)').first(); asked = await b.locator('span').innerText(); await b.click(); await A.waitForSelector('.seenlist button[aria-pressed=true]'); await s.shot(A, 'list'); assert.ok((await look()).practice.wish); await A.locator('.sheet .x').click() }
  // nothing to do, or it's showing you something you've sat through before
  idle = did || (show && heads.filter((x) => x === h).length < 3) ? 0 : idle + 1; if (idle > 1) { await btn(A, 'Skip ahead').click({ timeout: 1000 }).catch(() => {}); idle = 0 }
  await wait(100)
}
const v = await look(), { list, shown } = v.practice, missed = list.filter((k) => !shown.includes(k)), took = Math.round((Date.now() - t0) / 1000)
console.log(heads.join(' | ')); console.log(`asked to see: ${asked}`)
assert.equal(held, others); assert.equal(v.stage, 'over'); assert.match(await A.textContent('.heard'), missed.length ? new RegExp(`${list.length - missed.length} of the ${list.length}`) : /everything/)
assert.ok(await A.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth), 'it fits across the screen')
console.log(`ok  ${N} people${days ? ', a round a day' : ''}, ${v.rounds.length} rounds, ${heads.length} screens in ${took}s. Saw ${list.length - missed.length} of ${list.length}${missed.length ? `, and not ${missed.join(', ')}` : ''}`)

// play again: same pretend people, back at the fridge. Then somebody real scans it, and they've even got the same name as one of them.
await btn(A, 'Play again').click(); await inLobby(A, N); await s.shot(A, 'again')
const same = (await look()).people.find((p) => p.pretend).name, B = await s.phone(); await scan(s, B, code, same); await inLobby(A, 2); await s.shot(A, 'somebody-real')
assert.deepEqual((await look()).people.map((p) => [p.name, !!p.pretend]), [['Kid', false], [same, false]]); console.log(`ok  a real ${same} joined, and the pretend people went`)
await btn(B, 'More').click(); await btn(B, 'Leave the game').click(); await btn(B, /^Leave$/).click(); await B.waitForSelector('.home'); await inLobby(A, 1); await A.getByText('Practice with pretend people').waitFor(); console.log('ok  and when they left, you could practice again')
assert.deepEqual(s.bad, []); console.log('all good'); await s.done()
