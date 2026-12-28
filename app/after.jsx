// Somebody hit the Afterparty, and everything that comes of it. And then somebody wins.
import { useState, useEffect } from 'preact/hooks'
import * as W from '../game/words.js'
import { cutLine } from '../game/words.js'
import { Raccoon, Can, ReceiptIcon } from './art.jsx'
import { Big, Btn, Slip, Spot, buzz, dayTime, morgue } from './bits.jsx'
import { Score, TruthNow, tieLine } from './round.jsx'
import { play } from './sound.js'

// what whoever had the Knife promised you, and what they did
const kept = ({ v, me, name }) => { const r = v.round, h = r.by || r.handed || r.unused, promise = h && h !== me && v.offers?.[h]; return promise ? W.deal.kept({ from: h, cut: r.cut, name, me, how: r.how }) : null }

const Picks = ({ v, act, name }) => { const n = {}; for (const x of Object.values(v.picks || {})) n[x] = (n[x] || 0) + 1; return <section class="pickup"><h2>{W.dead.pick}</h2><p>{v.next === 'sides' ? W.sides.after.pick : W.dead.pickSmall}</p><div class="picks">{v.canPick.map((id) => <Btn k={v.mine.pick === id ? 'go' : ''} aria-pressed={v.mine.pick === id} onClick={() => act({ t: 'pick', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div></section> }

export function After(g) {
  const { v, act, name, N, me, open, near, spread, offset } = g
  const r = v.round, dead = !v.you.alive, mine = r.cut === me, room = near && !spread
  useEffect(() => {
    if (mine) { play('lid'); buzz(400) }
    else if (!room || v.practice) play('chop')
  }, [])

  const quick = v.pace === 'fast' || v.pace === 'finale'
  const company = v.people.filter((p) => !p.alive && p.id !== me && !p.left).map((p) => p.name)
  const deadCount = v.people.filter((p) => !p.alive && !p.left).length
  const toFlip = v.flipPoint > 0 && !v.flipped && v.next !== 'last' ? Math.max(0, v.flipPoint - deadCount) : 0
  const chat = morgue(g), promise = kept(g)
  // Fix: dead players see W.dead.three instead of "only three of you left"!
  const next = v.push ? W.sides.after.push : v.pace === 'days' ? W.after.names(dayTime(v.due, Date.now() + offset)) : { real: W.trial.next, last: dead ? W.dead.last : W.after.last, three: dead ? W.dead.three : W.after.three, back: dead ? W.dead.back : W.after.back, pick: dead ? '' : W.after.next(company), sides: dead ? W.sides.after.again : company.length ? W.after.next(company) : W.sides.after.again }[v.next]
  const big = mine ? W.dead.welcome : cutLine(r, me, name, N)
  const lead = mine ? (cutLine(r, me, name, N) + (company.length ? ' ' + W.dead.company(company) : ' ' + W.dead.first)) : ''
  const flipNote = dead && v.flipPoint > 0 && v.next !== 'last' ? (v.flipped ? W.dead.flipped : toFlip > 0 ? W.dead.flipSoon(toFlip) : '') : ''

  return (
    <Spot k={dead ? 'trash' : 'table'} top={<>
      <Big>{big}</Big>
      {lead && <p class="lead">{lead}</p>}
      {promise && <p class="lead">{promise}</p>}
      {flipNote && <p class="tiny flip-note"><b>{flipNote}</b></p>}
    </>}
      foot={<>
        {next && <p class="waiting">{next}</p>}
        {r.more?.length > 0 && <p class="waiting">{W.after.yelling(r.more.filter((x) => x !== me).map(name), r.more.includes(me))}</p>}
        {quick && !r.more?.includes(me) && <Btn k="wide quiet" onClick={() => act({ t: 'more' })}>{W.after.yell}</Btn>}
        {dead && <div class={chat ? 'pair small' : ''}>
          {chat && <Btn onClick={() => open({ k: 'talk', to: 'dead' })}>Afterparty chat</Btn>}
          <Btn k={chat ? (v.you.canLeak ? 'red' : '') : 'wide' + (v.you.canLeak ? ' red' : ' quiet')} onClick={() => open({ k: 'truth' })}><ReceiptIcon class="inline" /> {W.receipt.btn(v.you.canLeak)}</Btn>
        </div>}
      </>}>
      {!dead && <div class="mid"><Can eyes class="shake" /></div>}
      {dead && v.canPick && <Picks {...g} />}
      {dead && <section class="fresh-receipts"><h3>{W.dead.latest}</h3><TruthNow v={v} N={N} /></section>}
      {mine && <div class="job"><Raccoon mood="grin" vest afterparty /><p>{W.dead.job}</p>{near && <p>{W.dead.hush}</p>}</div>}
    </Spot>
  )
}

// So many people wandered off that the last night's sooner.
export const Rest = ({ v, name, offset, TapMe }) => <Spot k="table" top={<><Big>{W.after.quiet}</Big><p class="lead">{W.after.quietSmall(dayTime(v.finale, Date.now() + offset))}</p></>}><div class="mid"><Raccoon mood="idle" /><p class="lead center">{W.after.still(v.people.filter((p) => p.alive).map((p) => p.name))}</p>{TapMe}</div></Spot>

// ---------- the end ----------
export function End(g) {
  const { v, act, name, N, me, open, rings, site } = g
  const res = v.result, won = res.who.includes(me), duel = !!v.duel, two = v.round.up, rac = duel && res.how === 'dead', loser = two.find((x) => !res.who.includes(x)), bin = res.how === 'dead' || rac || res.how === 'nobody', [sent, setSent] = useState(false)
  const how = res.how === 'both' ? (won ? W.end.bothYou : W.end.bothSmall) : res.how === 'dead' && !duel ? W.end.losers(two.map(name)) : res.how === 'saved' ? W.end.saved(N(res.who[0]), res.saves) : res.how === 'one' && !duel ? W.end.oneSmall(N(res.who[0], true), N(loser)) : ''
  const stake = duel && v.stake ? (rac ? W.end.stakeRaccoon(v.stake) : res.how === 'both' ? W.end.stakeBoth(v.stake) : W.end.stakeOne(name(loser), v.stake)) : null
  const lied = {}; for (const t of v.truth || []) for (const [w, told] of Object.entries(t.told || {})) if (told.includes(me) && t.saves[w] !== (t.sat ? t.sat[me] : me) && w !== me) lied[w] = (lied[w] || 0) + 1
  const toldMe = (v.truth || []).some((t) => Object.values(t.told || {}).some((x) => x.includes(me)))
  const a = v.awards || {}, aw = []
  if (a.liar) aw.push(W.end.liar(name(a.liar.id), a.liar.said, a.liar.meant)); else if (!duel && v.people.length > 3 && a.anySaid) aw.push(W.end.boring)
  if (a.leaks > 0) aw.push(W.end.leaks(a.leaks))
  for (const x of a.loyal || []) aw.push(W.end.loyal(x.who.map(name), name(x.to), x.cut))
  if (a.lied) aw.push(W.end.lied(name(a.lied[0]), a.lied[1]))
  if (a.honest?.length) aw.push(W.end.honest(a.honest.map(name)))
  if (a.grave?.length) aw.push(W.favor.grave(a.grave.map((x) => W.favor.has(name(x.id), W.favor.short[x.k].toLowerCase()))))
  if (a.knife) aw.push(W.end.knife(a.knife.who.map(name), a.knife.n))
  if (a.raccoon > 1) aw.push(W.end.raccoonCut(a.raccoon)); else if (a.quiet?.length) aw.push(W.end.quiet(a.quiet.map(name)))
  useEffect(() => { if (rings(...res.who)) play(bin ? 'chitter' : 'win'); if (won) buzz([60, 60, 60, 60, 300]) }, [])
  const again = v.people.filter((p) => p.again).length
  const share = async () => { const text = [W.TITLE + ': ' + W.winLine(res, duel, name), stake, ...aw, site].filter(Boolean).join('\n'); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setSent(true) } } catch {} }
  return <Spot k={(bin ? 'trash' : 'fridge') + ' won'} top={<><Big class="end">{W.winLine(res, duel, N, me)}</Big>{duel && v.round.tie?.how && <p class="lead">{tieLine(v.round, me, name)}</p>}{how && <p class="lead">{how}</p>}<p class="lead">{W.end.nhf}</p>{stake && <p class="stakeline">{stake}</p>}{duel && <Score v={v} N={N} />}</>}
    foot={<><Btn k="go wide" disabled={v.you.again} onClick={() => act({ t: 'again' })}>{v.you.again ? W.end.againMine : W.end.again}{again > 0 && !v.you.again && <small>{W.end.againWait(again)}</small>}</Btn>{!duel && <Btn k="wide" onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn>}{!duel && <Btn k="wide quiet" onClick={share}>{sent ? W.end.sent : W.end.send}</Btn>}</>}>
    {bin ? <div class="mid party"><Raccoon mood="grin" vest afterparty={!duel} /></div> : <div class="trophy">{res.who.map((x, i) => <Slip name={name(x)} you={x === me} tilt={i ? 4 : -4} />)}</div>}
    {!duel && <div class="after">{Object.keys(lied).length ? <section class="paper"><h2>{W.end.liedTo}</h2><ul>{Object.entries(lied).sort((x, y) => y[1] - x[1]).map(([w, n]) => <li>{name(w)}{n > 1 ? `, ${W.times(n)}` : ''}</li>)}</ul></section> : toldMe ? <p class="lead center">{W.end.neverLied}</p> : null}
      {aw.length > 0 && <ul class="awards">{aw.map((x) => <li>{x}</li>)}</ul>}<p class="tiny center">{W.end.sweep}</p></div>}
  </Spot>
}
