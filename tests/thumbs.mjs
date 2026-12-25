// What somebody with thumbs does next, on whatever screen they're looking at. Says what it did.
export const move = (page) => page.evaluate(() => {
  const all = (s) => [...document.querySelectorAll(s)].filter((x) => !x.disabled), any = (a) => a[Math.floor(Math.random() * a.length)], say = (e, w) => { e.click(); return w }, spot = document.body.dataset.spot
  if (document.querySelector('.hold')) return say(any(all('.hold .btn')), 'carry on')
  // a favor: who for, and then yes. If there's nobody it could be for right now, shut it again.
  const fs = document.querySelector('.favorsheet'); if (fs) { const go = all('.favorsheet .sure .btn.go'), who = all('.favorsheet .picks .btn'); return go.length ? say(go[0], 'did a favor') : who.length ? say(any(who), 'picked who for') : say(fs.querySelector('.x'), 'closed it') }
  // handed the flashlight: pick a round
  const lit = document.querySelector('.sheet[aria-label^="You’ve got the flashlight"]'); if (lit) return say(any(all('.sheet .menu .btn')), 'looked at a round')
  if (document.querySelector('.sheet')) return say(document.querySelector('.sheet .x'), 'closed it')
  const ask = all('.ask .btn.ink'); if (ask.length) return say(any(ask), 'let them in')
  const things = all('.thing'); if (things.length) return say(things[0], 'last words')
  const sure = all('.sure .btn.red'); if (sure.length) return say(sure[0], 'cut')
  // your side's got the Knife: tap one, once
  const side = all('.sidepick:not(.safe)'); if (side.length && !document.querySelector('.sidepick.picked')) return say(any(side), 'tapped for the side')
  const chop = all('.cutme:not(.safe)'); if (chop.length) return document.querySelector('.cutting') ? null : say(any(chop), 'the Knife')
  const ok = all('.foot > .btn').find((b) => /^(Okay|Fine|Go again|Done\. Pull three names|Okay, I’m caught up)$/.test(b.textContent)); if (ok) return say(ok, 'okay')
  const fav = all('.chip.fav'); if (fav.length && Math.random() < 0.04) return say(fav[0], 'looked at the favor')
  const saves = all('.row .btn.go'); if (saves.length) return say(any(saves), 'saved')
  const floor = all('.floor .pair:not(.small) .btn, .floorish .pair:not(.small) .btn').filter((b) => /^(Grab it|Leave it)$/.test(b.textContent)); if (floor.length) return say(any(floor), 'tapped')
  const pk = all('.scene .picks .btn'); if (pk.length && !pk.some((b) => b.getAttribute('aria-pressed') === 'true')) return say(any(pk), 'picked')
  return null
})
