// Every sound is made here, out of nothing, and comes out of the phone it's about,
// so in a room full of people everybody's head turns to the right one.
let ac = null, out = null
const KEY = 'nhf.sound'
let on = (() => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } })()
export const soundOn = () => on
export const setSound = (v) => { on = v; try { localStorage.setItem(KEY, v ? 'on' : 'off') } catch {} if (v) play('tick', 2) }

// Phones only allow sound after somebody has touched the page.
export function wire(ctx) {
  const squash = ctx.createDynamicsCompressor(), g = ctx.createGain()
  g.gain.value = 0.85; g.connect(squash); squash.connect(ctx.destination)
  return g
}
function wake() {
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = wire(ac); if (navigator.audioSession) navigator.audioSession.type = 'playback' }
    if (ac.state !== 'running') ac.resume()
  } catch {}
}
if (typeof addEventListener === 'function') for (const e of ['pointerup', 'keydown']) addEventListener(e, wake, { passive: true })

// ---------- what they're made of ----------
const env = (c, t, peak, long, soft = 0.004) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + long); return g }
const tone = (c, o, t, { f, to, type = 'sine', peak = 0.2, long = 0.2, soft }) => { const x = c.createOscillator(), g = env(c, t, peak, long, soft); x.type = type; x.frequency.setValueAtTime(f, t); if (to) x.frequency.exponentialRampToValueAtTime(to, t + long * 0.9); x.connect(g); g.connect(o); x.start(t); x.stop(t + long + 0.03) }
const hiss = (c, o, t, { f, to, q = 1, peak = 0.2, long = 0.1, type = 'bandpass' }) => {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * (long + 0.05)), c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const s = c.createBufferSource(), flt = c.createBiquadFilter(), g = env(c, t, peak, long); s.buffer = b; flt.type = type; flt.Q.value = q; flt.frequency.setValueAtTime(f, t); if (to) flt.frequency.exponentialRampToValueAtTime(to, t + long)
  s.connect(flt); flt.connect(g); g.connect(o); s.start(t); s.stop(t + long + 0.04)
}
const metal = (c, o, t, list, peak, long) => list.forEach((f, i) => tone(c, o, t, { f: f * (1 + (Math.random() - 0.5) * 0.01), type: i % 2 ? 'sine' : 'triangle', peak: peak / (1 + i * 0.6), long: long / (1 + i * 0.25), soft: 0.002 }))

// ---------- what they are ----------
export const SOUNDS = {
  // a magnet landing on your name; every one's a step higher than the last
  tick(c, o, t, n = 0) { hiss(c, o, t, { f: 2600, q: 2, peak: 0.9, long: 0.04 }); tone(c, o, t, { f: 523 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5)), type: 'triangle', peak: 0.75, long: 0.2 }) },
  // the Knife, out of the block
  shing(c, o, t) { hiss(c, o, t, { f: 1800, to: 7600, q: 3, peak: 0.55, long: 0.3 }); metal(c, o, t + 0.16, [2093, 3322, 4699, 6272], 0.26, 1.2) },
  // an egg timer on whoever's got the Knife, so people can look at each other and still know how long they've got
  tock(c, o, t, n = 0) { hiss(c, o, t, { f: n % 2 ? 2100 : 2900, q: 2, peak: 1.4, long: 0.035 }); tone(c, o, t, { f: n % 2 ? 1180 : 1560, type: 'triangle', peak: 0.9, long: 0.06 }) },
  egg(c, o, t) { for (let i = 0; i < 10; i++) metal(c, o, t + i * 0.052, [2349, 3729, 5587], 0.36, i === 9 ? 0.9 : 0.1) },
  // the Knife, on the floor
  drop(c, o, t) { [0, 0.17, 0.29, 0.37, 0.42, 0.45].forEach((d, i) => { metal(c, o, t + d, [1510, 2390, 3870, 5230], 0.34 * 0.72 ** i, 0.2 * 0.85 ** i); hiss(c, o, t + d, { f: 3400, q: 1.5, peak: 0.3 * 0.7 ** i, long: 0.03 }) }) },
  // the Knife, through a name
  chop(c, o, t) { tone(c, o, t, { f: 240, to: 70, peak: 0.6, long: 0.16 }); tone(c, o, t, { f: 760, to: 260, type: 'triangle', peak: 0.7, long: 0.09 }); hiss(c, o, t, { f: 1500, q: 0.7, peak: 0.9, long: 0.06 }) }, // phone speakers can't do low, so it cracks as well
  // the lid going on. You're in there.
  lid(c, o, t) { SOUNDS.chop(c, o, t); const a = t + 0.22; metal(c, o, a, [311, 467, 703, 1109, 1720], 0.55, 0.9); hiss(c, o, a, { f: 900, q: 0.8, peak: 0.5, long: 0.12 }); [0.26, 0.4, 0.5, 0.57].forEach((d, i) => metal(c, o, a + d, [467, 745, 1240], 0.22 * 0.7 ** i, 0.16)) },
  // caught
  // somebody did somebody a favor
  favor(c, o, t) { [[0, 587], [0.1, 784], [0.2, 1175]].forEach(([d, f], i) => tone(c, o, t + d, { f, type: 'triangle', peak: 0.3, long: i === 2 ? 0.45 : 0.14, soft: 0.006 })) },
  // a note, slid across the table
  psst(c, o, t) { hiss(c, o, t, { f: 2600, to: 5200, q: 1.2, peak: 0.16, long: 0.16 }); hiss(c, o, t + 0.13, { f: 3400, to: 1800, q: 1.2, peak: 0.1, long: 0.12 }) },
  womp(c, o, t) { for (const [d, f, to, long] of [[0, 262, 247, 0.3], [0.3, 247, 233, 0.3], [0.6, 233, 150, 0.95]]) { const g = env(c, t + d, 0.34, long, 0.03), l = c.createBiquadFilter(), x = c.createOscillator(), w = c.createOscillator(), wg = c.createGain(); x.type = 'sawtooth'; x.frequency.setValueAtTime(f, t + d); x.frequency.exponentialRampToValueAtTime(to, t + d + long); l.type = 'lowpass'; l.frequency.setValueAtTime(2400, t + d); l.frequency.exponentialRampToValueAtTime(700, t + d + long); w.frequency.value = 6; wg.gain.value = 7; w.connect(wg); wg.connect(x.frequency); x.connect(l); l.connect(g); g.connect(o); x.start(t + d); w.start(t + d); x.stop(t + d + long + 0.03); w.stop(t + d + long + 0.03) } },
  // caught being nice
  ding(c, o, t) { [[0, 1319], [0.13, 1760], [0.26, 2217]].forEach(([d, f]) => { tone(c, o, t + d, { f, peak: 0.3, long: 0.9 }); tone(c, o, t + d, { f: f * 2.01, peak: 0.1, long: 0.4 }) }) },
  // the raccoon would like a word
  chitter(c, o, t) { let a = t; for (let i = 0; i < 11; i++) { const f = 700 + Math.random() * 900; tone(c, o, a, { f, to: f * (Math.random() < 0.5 ? 1.7 : 0.6), type: 'square', peak: 0.34, long: 0.06, soft: 0.006 }); hiss(c, o, a, { f: f * 2, q: 4, peak: 0.5, long: 0.05 }); a += 0.055 + Math.random() * 0.035 + (i === 5 ? 0.13 : 0) } },
  // everybody's waiting on this phone
  knock(c, o, t) { [0, 0.17, 0.34].forEach((d) => { tone(c, o, t + d, { f: 520, to: 190, type: 'triangle', peak: 0.8, long: 0.09 }); hiss(c, o, t + d, { f: 1300, q: 1.2, peak: 0.7, long: 0.035 }) }) },
  // your name, out of the trash
  pop(c, o, t) { [0, 0.05, 0.09, 0.15].forEach((d) => hiss(c, o, t + d, { f: 2400 + Math.random() * 2600, q: 1.2, peak: 0.45, long: 0.045 })); tone(c, o, t + 0.2, { f: 330, to: 990, type: 'triangle', peak: 0.7, long: 0.16 }) },
  // the wrong trash, and there's something in it
  shake(c, o, t) { for (let i = 0; i < 7; i++) { const a = t + i * 0.13 + Math.random() * 0.03; metal(c, o, a, [467 + (i % 2) * 60, 745, 1240], 0.4, 0.14); hiss(c, o, a, { f: 1100, q: 0.8, peak: 0.4, long: 0.05 }) } },
  // the lid coming off again
  back(c, o, t) { metal(c, o, t, [467, 703, 1109], 0.4, 0.4); tone(c, o, t + 0.1, { f: 260, to: 1568, type: 'triangle', peak: 0.4, long: 0.55, soft: 0.05 }); SOUNDS.shing(c, o, t + 0.6) },
  // you won
  win(c, o, t) { [[0, 523], [0.12, 659], [0.24, 784], [0.36, 1047], [0.6, 784], [0.72, 1047]].forEach(([d, f], i) => { const long = i === 5 ? 1.1 : 0.2; tone(c, o, t + d, { f, type: 'square', peak: 0.13, long, soft: 0.01 }); tone(c, o, t + d, { f: f / 2, type: 'triangle', peak: 0.3, long, soft: 0.01 }); if (i === 5) for (const h of [659, 784]) tone(c, o, t + d, { f: h, type: 'square', peak: 0.08, long, soft: 0.01 }) }) },
}
export function play(name, x) {
  if (!on || !ac || ac.state !== 'running' || document.visibilityState === 'hidden') return
  try { SOUNDS[name](ac, out, ac.currentTime + 0.01, x) } catch {}
}
