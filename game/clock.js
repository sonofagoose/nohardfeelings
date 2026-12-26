// How long everything takes. More people always means more time.

export const SEC = 1000
export const MIN = 60 * SEC
export const HOUR = 60 * MIN
export const DAY = 24 * HOUR
// How long the phones take to show a count, or what two people did about the Knife on the floor.
export const SHOW = 6 * SEC

// In one place, up to twelve still in: the longest anybody can stall, in minutes.
// The count happens as soon as everybody's saved somebody, so it's usually quicker.
const FAST = { 2: 4, 3: 2, 4: 2.5, 5: 3, 6: 3.5, 7: 4, 8: 5, 9: 6, 10: 7, 11: 8, 12: 10 }

// In one place, thirteen or more still in: the game runs behind the rest of the day,
// and the count is at a set time on the clock.
const SLOW = { 13: 20, 14: 25, 15: 35, 16: 45, 17: 60, 18: 75, 19: 90, 20: 105, 21: 115, 22: 125, 23: 135, 24: 150 }

// Every stage of a round, in milliseconds. pace is 'fast', 'finale' or 'slow'.
// living is how many people it's up to: everybody, or one side. inside means a side that's been cut is sorting it out.
export function spans(pace, living, inside) {
  // Thirteen or more of you are all over the house, but one side can get itself into one room for ten minutes.
  if (pace === 'slow' && inside) return { save: 10 * MIN, floor: 3 * MIN, knife: 5 * MIN, raccoon: 5 * MIN, after: 3 * MIN, afterWords: 2 * MIN, slowDead: 2 * MIN, beg: 2 * MIN, lock: 20 * SEC, last: 5 * MIN, lastLock: 45 * SEC, pick: 5 * MIN, fixed: true }
  if (pace === 'slow') {
    const s = SLOW[Math.min(24, Math.max(13, living))] * MIN
    return { save: s, floor: Math.min(15 * MIN, s / 5), knife: Math.min(30 * MIN, s / 3), raccoon: Math.min(15 * MIN, s / 5), after: Math.min(10 * MIN, s / 6), afterWords: 2 * MIN, slowDead: 2 * MIN, beg: 2 * MIN, lock: 20 * SEC, last: 5 * MIN, lastLock: 45 * SEC, pick: 5 * MIN, fixed: true }
  }
  const k = pace === 'finale' ? 1.5 : 1 // typing is slower than talking
  // afterWords: somebody reads their last words out loud, somebody else has to explain themselves, everybody yells
  return { save: FAST[Math.min(12, Math.max(2, living))] * k * MIN, floor: 100 * k * SEC, knife: (living <= 5 ? 2 : 3) * k * MIN, raccoon: 60 * k * SEC, after: 80 * k * SEC, afterWords: 24 * SEC, slowDead: 20 * SEC, beg: 30 * k * SEC, lock: 15 * SEC, last: 4 * k * MIN, lastLock: 40 * SEC, pick: 5 * k * MIN, fixed: false }
}

// ---------- days ----------
// One round a day. Names at 8 PM, the count at noon, the Knife by 6, the raccoon by 7:30.

const zones = new Map()
export function goodZone(tz) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: String(tz) }); return String(tz) } catch { return 'UTC' }
}
export function clockIn(tz, ms) {
  if (!zones.has(tz)) zones.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }))
  const o = {}
  for (const p of zones.get(tz).formatToParts(ms)) o[p.type] = Number(p.value)
  return { y: o.year, m: o.month, d: o.day, h: o.hour % 24, min: o.minute } // some phones call midnight 24
}
// The moment it's that time on that day there.
export function momentIn(tz, y, m, d, h, min = 0) {
  const want = Date.UTC(y, m - 1, d, h, min)
  let t = want
  for (let i = 0; i < 2; i++) { const p = clockIn(tz, t); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) }
  return t
}
export function nextAt(tz, after, h, min = 0) {
  const p = clockIn(tz, after)
  for (let i = 0; i < 4; i++) { const t = momentIn(tz, p.y, p.m, p.d + i, h, min); if (t > after) return t }
}
export const daysOn = (tz, ms, n) => { const p = clockIn(tz, ms); return momentIn(tz, p.y, p.m, p.d + n, p.h, p.min) }

// Today's times, once three names are out. The count's at lunch, because that's when people look at their phones.
// The floor waits till 5, because half of everybody is at work, asleep after a night shift, or driving a truck.
// With sides there are two counts a day. Three sides are up at 8 at night, that count's at 9 in the morning, and the side
// with the Knife has till noon. Then the side that got cut has the afternoon: its count's at 5, its Knife by 7.
export function dayTimes(tz, now, first, finale, part) {
  if (part === 'outer') {
    const count = nextAt(tz, now + (first ? 9 : 6) * HOUR, 9)
    return { count, floor: count + 1.5 * HOUR, knife: count + 3 * HOUR, late: count + 3.5 * HOUR, raccoon: count + 4 * HOUR, names: count + 4 * HOUR }
  }
  if (part === 'inner') {
    let names = nextAt(tz, now + 3 * HOUR, 20)
    if (finale && names > finale - 6 * HOUR) names = Math.max(finale, now + 3 * HOUR)
    const count = Math.max(now + (names - now) / 2, names - 3 * HOUR), w = names - count
    return { count, floor: count + w / 3, knife: count + w * 2 / 3, late: count + w * 0.75, raccoon: count + w * 0.9, names }
  }
  let count = nextAt(tz, now + (first ? 13 : 6) * HOUR, 12)
  let names = nextAt(tz, count, 20)
  if (finale && names > finale - 6 * HOUR) names = finale
  if (count > names - 3 * HOUR) count = Math.max(now + (names - now) / 2, names - 3 * HOUR)
  const w = names - count
  return { count, floor: count + w * 0.625, knife: count + w * 0.75, late: count + w * 0.8125, raccoon: count + w * 0.9375, names }
}

// How many days until eight are left: one for each person over eight. Nobody comes back from the dead until the sides
// are pushed together, and that's the last night.
export const LIVE = 8
export const dailyRounds = (n) => Math.max(0, n - LIVE)
export function suggestFinale(tz, now, n) {
  // the first night: three sides' count in the morning, a side's Knife by noon, somebody cut by 8
  const first = n > LIVE ? dayTimes(tz, dayTimes(tz, now, true, null, 'outer').knife, false, null, 'inner').names : dayTimes(tz, now, true, null).names
  return daysOn(tz, first, Math.max(0, dailyRounds(n) - 1))
}

// A time the way somebody says it: "noon", "6 PM", "tomorrow at 8 PM", "Friday at noon".
// tz is whose clock to read it off. Leave it out and it's this phone's own.
export function clockTime(ms, tz, lang = 'en-US') {
  const f = (o) => new Intl.DateTimeFormat(lang, { timeZone: tz, ...o }), p = clockIn(tz || f({}).resolvedOptions().timeZone, ms)
  if (!p.min && p.h % 24 === 0) return 'midnight'
  if (!p.min && p.h === 12) return 'noon'
  return f(!p.min && f({ hour: 'numeric' }).resolvedOptions().hour12 ? { hour: 'numeric' } : { hour: 'numeric', minute: '2-digit' }).format(ms).replace(/\s/g, '\u00a0')
}
export function dayTime(ms, now, tz, lang = 'en-US') {
  const t = clockTime(ms, tz, lang), day = (x) => new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(x), on = t === 'midnight' ? ms - 1 : ms
  if (day(on) === day(now)) return t
  if (day(on - DAY) === day(now)) return `tomorrow at ${t}`
  return `${new Intl.DateTimeFormat(lang, { timeZone: tz, weekday: 'long' }).format(on)} at ${t}`
}

// What to tell people before they start. Minutes in one place, counted from the times above. Longer if one of you has to type.
// By yourself with pretend people it's a lot quicker, because nobody else has anything to think about.
export const practiceTakes = (n) => Math.round((2 * n + 1) / 5) * 5
export function aboutHowLong(n, typing) {
  // nine and up is sides: two counts for every cut, and the second one's quick
  const known = { 2: 5, 3: 10, 4: 15, 5: 20, 6: 30, 7: 40, 8: 50, 9: 60, 10: 70, 11: 85, 12: 105, 13: 140, 14: 180, 15: 235, 16: 305, 17: 390, 18: 490, 19: 620, 20: 765, 21: 905, 22: 1055, 23: 1215, 24: 1390 }
  return Math.round(known[Math.min(24, Math.max(2, n))] * (typing ? 1.3 : 1) / 5) * 5
}
