// One phone, showing any moment of any game. tests/look.mjs hands it the moments.
import { render } from 'preact'
import '@fontsource/bagel-fat-one/latin-400.css'
import '@fontsource/caveat-brush/latin-400.css'
import '@fontsource/atkinson-hyperlegible-next/latin-400.css'
import '@fontsource/atkinson-hyperlegible-next/latin-700.css'
import '../app/style.css'
import { Play } from '../app/play.jsx'
import { Around } from '../app/practice.jsx'

const root = document.getElementById('app')
let push = () => {}
window.show = ({ view, mail, over, seen, rules = true, aloud }) => {
  render(null, root); localStorage.clear(); if (rules) localStorage.setItem('nhf.read', '1')
  localStorage.setItem('nhf.seen.' + view.code, JSON.stringify(seen || {}))
  const st = { view, mail, over: over ?? null, aloud, status: 'on', waiting: null, no: null, offset: view.now - Date.now() }
  const conn = { code: view.code, sub(f) { push = f; f(st); return () => {} }, act: async () => ({}), wish() {}, skip() {}, hover() {} }, friend = { has: () => false, share: async () => ({}) }
  render(<><Around mine={conn} front={conn} pick={() => {}} /><Play conn={conn} site="nohardfeelings.ampactor.dev" friend={friend} onLeave={() => {}} /></>, root)
}
// the same phone, a moment later
window.next = ({ view, mail, over }) => push({ view, mail, over: over ?? null, status: 'on', waiting: null, no: null, offset: view.now - Date.now() })
