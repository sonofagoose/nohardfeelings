// Somebody's dead, and everything that comes of it. And then somebody's won.
import { useState, useEffect } from 'preact/hooks'
import * as W from '../game/words.js'
import { list, cutLine } from '../game/words.js'
import { Raccoon, Can } from './art.jsx'
import { Big, Btn, Write, Slip, Spot, buzz, dayTime, morgue } from './bits.jsx'
import { LastWords, Score, tieLine } from './round.jsx'
import { play } from './sound.js'

// what whoever had the Knife promised you, and what they did
const kept = ({ v, me, name }) => { const r = v.round, h = r.by || r.handed || r.unused, promise = h && h !== me && v.offers?.[h]; return promise ? W.deal.kept({ from: h, cut: r.cut, name, me, how: r.how }) : null }

// You've been cut. One true thing, and then you're one of them.
export function Dying(g) {
  const { v, act, name, N, me } = g, r = v.round, f = v.trueThings || [], [all, set] = useState(false), promise = kept(g), wasUp = (n) => v.rounds.find((x) => x.n === n)?.up.includes(me)
  const tag = (x) => (x.who === me ? (r.by && x.saved === r.by ? W.dead.feel(name(r.by)) : W.dead.mine) : x.broke.includes(me) ? W.dead.lied : x.saved === me ? W.dead.saved : wasUp(x.n) ? W.dead.didnt : x.broke.length ? W.dead.liedOther : W.dead.other)
  useEffect(() => { play('lid'); buzz(400) }, [])
  return <Spot k="trash" top={<><p class="tiny">{promise && r.how === 'knife' ? promise : cutLine(r, me, name, N) + (promise ? ' ' + promise : '')}</p><Big>{W.dead.big}</Big><p class="lead">{f.length ? W.dead.small : W.dead.nothing}</p></>} foot={<Btn k="wide quiet" onClick={() => act({ t: 'words', fact: 'none' })}>{W.dead.none}</Btn>}>
    <ul class="things">{(all ? f : f.slice(0, 5)).map((x) => <li><button type="button" class="note thing" onClick={() => act({ t: 'words', fact: x.id })}><small>{tag(x)}{x.n !== v.round.n ? `, round ${x.n}` : ''}</small>{W.fact(x, N)}<b>{W.dead.show}</b></button></li>)}</ul>
    {!all && f.length > 5 && <Btn k="wide" onClick={() => set(true)}>{W.dead.more(f.length - 5)}</Btn>}
  </Spot>
}

const Picks = ({ v, act, name, me }) => { const n = {}; for (const x of Object.values(v.picks || {})) n[x] = (n[x] || 0) + 1; return <section class="pickup"><h2>{W.dead.pick}</h2><p>{v.next === 'sides' ? W.sides.after.pick : W.dead.pickSmall}</p><div class="picks">{v.canPick.map((id) => <Btn k={v.mine.pick === id ? 'go' : ''} aria-pressed={v.mine.pick === id} onClick={() => act({ t: 'pick', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div></section> }

export function After(g) {
  const { v, act, name, N, me, open, near, by, spread, rings, offset, conn } = g
  const r = v.round, w = r.words, dead = !v.you.alive, mine = r.cut === me, room = near && !spread
  const told = !!w?.fact, spot = w?.about || r.cut, about = told && w.about === me
  // they saved the very person who cut them, or somebody lied in writing, or somebody was nice, or it just says who they saved
  const what = !told ? null : w.who === w.by ? (w.about ? 'guilt' : null) : w.broke.length ? 'bad' : w.saved === w.by ? 'nice' : 'odd'
  // it comes out of the phone it's about, and that's all anybody needs to know where to look
  useEffect(() => { if (told && (spread || rings(spot))) { play(['bad', 'guilt'].includes(what) ? 'womp' : 'ding'); if (about) buzz([80, 50, 80]) } }, [told])
  useEffect(() => { if (!w && !mine && (!room || conn.pretend)) play('chop') }, [])

  const quick = v.pace === 'fast' || v.pace === 'finale', company = v.people.filter((p) => !p.alive && p.id !== me && !p.left).map((p) => p.name), chat = morgue(g), promise = kept(g)
  // what's next: three more names, three sides again, or eight of you left and no more sides
  const next = v.push ? W.sides.after.push : v.pace === 'days' ? W.after.names(dayTime(v.due, Date.now() + offset)) : { last: dead ? W.dead.last : W.after.last, three: W.after.three, back: dead ? W.dead.back : W.after.back, pick: dead ? '' : W.after.next(company), sides: dead ? W.sides.after.again : company.length ? W.after.next(company) : W.sides.after.again }[v.next]
  const verdict = { guilt: () => W.after.guilt(name(spot), name(r.cut)), bad: () => W.after.explain(name(spot)), nice: () => W.after.bow(name(spot)), odd: () => W.after.what(name(spot)) }[what]?.()
  // in one room everybody saw who got cut, so once there's something better to say, it says that instead
  const big = mine ? W.dead.welcome : about ? { guilt: W.after.youGuilt(name(r.cut)), nice: W.after.youNice }[what] || W.after.you : (room && verdict) || cutLine(r, me, name, N)
  const lead = mine ? (company.length ? W.dead.company(company) : W.dead.first) : about || (room && verdict) ? '' : verdict || (r.how === 'knife' ? `“${W.after.nhf}”` : '')
  return <Spot k={dead ? 'trash' : 'table'} top={<><Big>{big}</Big>{lead && <p class="lead">{lead}</p>}{promise && !mine && !told && <p class="lead">{promise}</p>}</>}
    foot={<>
      {(!w || next) && <p class="waiting">{!w ? W.after.picking(name(r.cut)) : next}</p>}
      {r.more?.length > 0 && <p class="waiting">{W.after.yelling(r.more.filter((x) => x !== me).map(name), r.more.includes(me))}</p>}
      {w && quick && !r.more?.includes(me) && <Btn k="wide quiet" onClick={() => act({ t: 'more' })}>{W.after.yell}</Btn>}
      {dead && w && <div class={chat ? 'pair small' : ''}>{chat && <Btn onClick={() => open({ k: 'talk', to: 'dead' })}>Talk to the dead</Btn>}<Btn k={chat ? '' : 'wide quiet'} onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn></div>}
    </>}>
    {told ? <LastWords r={r} name={name} N={N} plain={mine} /> : w?.none ? <p class="lead center">{W.after.none(name(r.cut))}</p> : !mine && <div class="mid"><Can eyes class="shake" /></div>}
    {about && !w.reply && <Write g={g} to="all" label={W.notes.back} onSend={(text) => act({ t: 'explain', text })} />}
    {dead && v.canPick && <Picks {...g} />}
    {mine && <div class="job"><Raccoon mood="grin" vest /><p>{W.dead.works} {W.dead.job}</p>{near && <p>{W.dead.hush}</p>}</div>}
  </Spot>
}

// So many people wandered off that the last night's sooner.
export const Rest = ({ v, name, offset, TapMe }) => <Spot k="table" top={<><Big>{W.after.quiet}</Big><p class="lead">{W.after.quietSmall(dayTime(v.finale, Date.now() + offset))}</p></>}><div class="mid"><Raccoon mood="idle" /><p class="lead center">{list(v.people.filter((p) => p.alive).map((p) => p.name))} {v.people.filter((p) => p.alive).length > 1 ? 'are' : 'is'} still in.</p>{TapMe}</div></Spot>

// ---------- the end ----------
export function End(g) {
  const { v, act, name, N, me, open, rings, site } = g
  const res = v.result, won = res.who.includes(me), duel = !!v.duel, two = v.round.up, rac = duel && res.how === 'dead', loser = two.find((x) => !res.who.includes(x)), bin = res.how === 'dead' || rac || res.how === 'nobody', [sent, setSent] = useState(false)
  const how = res.how === 'both' ? (won ? W.end.bothYou : W.end.bothSmall) : res.how === 'dead' && !duel ? `${W.end.bothGrab} ${W.end.losers(two.map(name))}` : res.how === 'saved' ? W.end.saved(N(res.who[0]), res.saves) : res.how === 'one' && !duel ? W.end.oneSmall(N(res.who[0], true), N(loser, true)) : ''
  const stake = duel && v.stake ? (rac ? W.end.stakeRaccoon(v.stake) : res.how === 'both' ? W.end.stakeBoth(v.stake) : W.end.stakeOne(name(loser), v.stake)) : null
  const lied = {}; for (const t of v.truth || []) for (const [w, told] of Object.entries(t.told || {})) if (told.includes(me) && t.saves[w] !== (t.sat ? t.sat[me] : me) && w !== me) lied[w] = (lied[w] || 0) + 1
  const toldMe = (v.truth || []).some((t) => Object.values(t.told || {}).some((x) => x.includes(me)))
  const a = v.awards || {}, aw = []
  if (a.liar) aw.push(W.end.liar(name(a.liar.id), a.liar.said, a.liar.meant)); else if (!duel && v.people.length > 3) aw.push(W.end.boring)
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
    {bin ? <div class="mid party"><Raccoon mood="grin" vest /></div> : <div class="trophy">{res.who.map((x, i) => <Slip name={name(x)} you={x === me} tilt={i ? 4 : -4} />)}</div>}
    {!duel && <div class="after">{Object.keys(lied).length ? <section class="paper"><h2>{W.end.liedTo}</h2><ul>{Object.entries(lied).sort((x, y) => y[1] - x[1]).map(([w, n]) => <li>{name(w)}{n > 1 ? `, ${W.times(n)}` : ''}</li>)}</ul></section> : toldMe ? <p class="lead center">{W.end.neverLied}</p> : null}
      {aw.length > 0 && <ul class="awards">{aw.map((x) => <li>{x}</li>)}</ul>}<p class="tiny center">{W.end.sweep}</p></div>}
  </Spot>
}
