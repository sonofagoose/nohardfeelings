// What somebody with thumbs does next, on whatever screen they're looking at. Says what it did.
export const move = (page) => page.evaluate(() => {
  const all = (s) => [...document.querySelectorAll(s)].filter((x) => !x.disabled), any = (a) => a[Math.floor(Math.random() * a.length)], say = (e, w) => { e.click(); return w }, spot = document.body.dataset.spot
  if (document.querySelector('.hold')) return say(any(all('.hold .btn')), 'carry on')
  const line = all('.sheet .bubble'); if (line.length) return say(any(line), 'said something')
  if (document.querySelector('.sheet')) return say(document.querySelector('.sheet .x'), 'closed it')
  const ask = all('.ask .btn.ink'); if (ask.length) return say(any(ask), 'let them in')
  const things = all('.thing'); if (things.length) return say(things[0], 'last words')
  const sure = all('.sure .btn.red'); if (sure.length) return say(sure[0], 'cut')
  const chop = all('.cutme'); if (chop.length) return document.querySelector('.cutting') ? null : say(any(chop), 'the Knife')
  const ok = all('.foot > .btn').find((b) => /^(Okay|Fine|Go again|I said it|Done\. Pull three names|Okay, I’m caught up)$/.test(b.textContent)); if (ok) return say(ok, 'okay')
  const saves = all('.row .btn.go'); if (saves.length) return Math.random() < 0.3 ? say(any(all('.gotbtn')), 'told') : say(any(saves), 'saved')
  const floor = all('.floor .pair:not(.small) .btn, .floorish .pair:not(.small) .btn').filter((b) => /^(Grab it|Leave it)$/.test(b.textContent)); if (floor.length) return say(any(floor), 'tapped')
  const pk = all('.scene .picks .btn'); if (pk.length && !pk.some((b) => b.getAttribute('aria-pressed') === 'true')) return say(any(pk), 'picked')
  return null
})
