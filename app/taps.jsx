// "Tap me when it's my turn," and the Home Screen, which is the only place an iPhone allows it.
import { useState, useEffect } from 'preact/hooks'
import * as W from '../game/words.js'
import { Btn } from './bits.jsx'
import { call } from './net.js'

const QUIET = 'nhf.quiet', agent = navigator.userAgent
const quiet = () => { try { return localStorage.getItem(QUIET) === '1' } catch { return false } }
const setQuiet = (on) => { try { on ? localStorage.setItem(QUIET, '1') : localStorage.removeItem(QUIET) } catch {} }
export const onHome = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const apple = /iP(hone|ad|od)/.test(agent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)
// some browsers won't even let a page look
const able = () => { try { return !!navigator.serviceWorker && 'PushManager' in window && 'Notification' in window } catch { return false } }
// ask: we can. home: not until it's on the Home Screen. inside: it's open in some other app. no: they said no. cant: it can't.
const might = () => (able() ? (Notification.permission === 'denied' ? 'no' : 'ask') : /FBAN|FBAV|Instagram|Snapchat|TikTok|musical_ly|Line\/|; wv\)/.test(agent) || (apple && !onHome() && !/Safari\//.test(agent)) ? 'inside' : apple && !onHome() ? 'home' : 'cant')

// Android and computers offer to put it on the Home Screen themselves, once, before anybody's asked. Keep hold of that.
let offer = null
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e })
addEventListener('appinstalled', () => (offer = null))
export const canKeep = () => !onHome() && (!!offer || apple)

// The helper and the game's own key, fetched early, because a phone only lets you ask straight from somebody's tap.
let set = null, getting = null
const ready = () => (getting ||= Promise.all([navigator.serviceWorker.ready, call('tap')]).then(([reg, x]) => { if (!x.key) throw 0; return (set = { reg, key: Uint8Array.from(atob(x.key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)) }) }).catch(() => (getting = null)))
const plain = (s) => { const j = s.toJSON(); return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth } }
async function ask(conn) {
  const how = () => set.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: set.key })
  try {
    if (!set && !(await ready())) return 'cant'
    const s = await how().catch(async (x) => { const old = x.name === 'InvalidStateError' && (await set.reg.pushManager.getSubscription()); if (!old) throw x; await old.unsubscribe(); return how() })
    setQuiet(false); return (await conn.tapMe(plain(s), true)).no ? 'cant' : 'on'
  } catch { return Notification.permission === 'denied' ? 'no' : Notification.permission === 'default' ? 'ask' : 'cant' }
}
// Said yes before? Then this game knows where to find you too.
async function still(conn) {
  if (!able() || quiet() || Notification.permission !== 'granted' || !(await ready())) return false
  const s = await set.reg.pushManager.getSubscription(); return !!s && !(await conn.tapMe(plain(s))).no
}

export function useTaps(conn, want) {
  const [is, setIs] = useState(null)
  useEffect(() => { if (!want || conn.pretend) return; let off = false; if (able()) ready(); still(conn).catch(() => false).then((on) => off || setIs(on ? 'on' : might())); return () => { off = true } }, [conn, want])
  // you're looking at it now, so the little red dot and the old ones can go
  useEffect(() => { const seen = () => { if (document.visibilityState === 'hidden') return; navigator.clearAppBadge?.().catch(() => {}); if (able()) navigator.serviceWorker.getRegistration().then((r) => r?.getNotifications()).then((l) => l?.forEach((n) => n.close())).catch(() => {}) }; seen(); document.addEventListener('visibilitychange', seen); return () => document.removeEventListener('visibilitychange', seen) }, [])
  return { is, async on() { setIs('busy'); setIs(await ask(conn)) }, async off() { setQuiet(true); setIs('ask'); await conn.tapMe(null) } }
}

export function TapMe({ taps, open }) {
  const { is, on } = taps
  if (!is) return null
  if (is === 'on') return <p class="tiny center">{W.tap.on}</p>
  if (is === 'ask' || is === 'busy') return <div class="tapme"><p>{W.tap.why}</p><Btn k="ink wide" disabled={is === 'busy'} onClick={on}>{is === 'busy' ? W.tap.busy : W.tap.ask}</Btn></div>
  if (is === 'home') return <div class="tapme"><p>{W.tap.why} {W.tap.iosWhy}</p><Btn k="ink wide" onClick={() => open({ k: 'keep' })}>{W.tap.keep}</Btn></div>
  return <p class="tiny center">{W.tap[is]}</p>
}

// An iPhone's Home Screen copy starts out knowing nothing, so while this is open the page's address carries your seat with it.
export function Keep({ conn }) {
  useEffect(() => {
    if (!apple || !conn.key) return
    const link = document.querySelector('link[rel=manifest]'), was = link.href, at = location.pathname
    link.href = `/api/r/${conn.code}/app.webmanifest?me=${conn.key}`; history.replaceState(null, '', `${at}?me=${conn.key}`)
    return () => { link.href = was; history.replaceState(null, '', at) }
  }, [])
  const [done, setDone] = useState(false)
  if (!apple) return done ? <p>{W.tap.kept}</p> : <Btn k="ink wide" onClick={async () => { const x = await offer?.prompt(); if (x?.outcome === 'accepted' || (await offer?.userChoice)?.outcome === 'accepted') setDone(true) }}>{W.tap.keep}</Btn>
  return <ol class="steps">{W.tap.ios.map((s) => <li>{s}</li>)}</ol>
}
