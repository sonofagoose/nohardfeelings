// Somebody's dead, and everything that comes of it. And then somebody's won.
import { useState, useEffect } from 'preact/hooks'
import * as W from '../game/words.js'
import { list } from '../game/words.js'
import { Raccoon, Can } from './art.jsx'
import { Big, Btn, Loud, Say, Slip, Spot, buzz, dayTime, useLeft } from './bits.jsx'
import { LastWords, Score, tieLine } from './round.jsx'
import { play } from './sound.js'

const cutLine = (r, me, name, N) => (r.how === 'floor' ? W.after.cut.floor(name(r.cut), r.tie.who.includes(me), r.cut === me) : r.how === 'raccoon' ? W.after.cut.raccoon(N(r.cut), r.chance) : W.after.cut.knife(N(r.by, true), N(r.cut)))
// what whoever had the Knife promised you, and what they did
const kept = ({ v, me, name }) => { const r = v.round, h = r.by || r.handed || r.unused, promise = h && h !== me && v.offers?.[h]; return promise ? W.deal.kept({ from: h, promise, cut: r.cut, name, me, how: r.how }) : null }

// You've been cut. One true thing, and then you're one of them.
export function Dying(g) {
  const { v, act, name, N, me } = g, r = v.round, f = v.trueThings || [], [all, set] = useState(false), promise = kept(g)
  const tag = (x) => (x.broke.includes(me) ? W.dead.lied : x.broke.length ? W.dead.liedOther : x.saved === me ? W.dead.saved : W.dead.other)
  useEffect(() => { play('lid'); buzz(400) }, [])
  return <Spot k="trash" top={<><p class="tiny">{cutLine(r, me, name, N)}{promise && ' ' + promise}</p><Big>{W.dead.big}</Big><p class="lead">{f.length ? W.dead.small : W.dead.nothing}</p></>} foot={<Btn k="wide quiet" onClick={() => act({ t: 'words', fact: 'none' })}>{W.dead.none}</Btn>}>
    <ul class="things">{(all ? f : f.slice(0, 5)).map((x) => <li><button type="button" class="note thing" onClick={() => act({ t: 'words', fact: x.id })}><small>{tag(x)}{x.n !== v.round.n ? `, round ${x.n}` : ''}</small>{W.fact(x, N)}<b>{W.dead.show}</b></button></li>)}</ul>
    {!all && f.length > 5 && <Btn k="wide" onClick={() => set(true)}>{f.length - 5} more true things</Btn>}
  </Spot>
}

const Picks = ({ v, act, name, me }) => { const n = {}; for (const x of Object.values(v.picks || {})) n[x] = (n[x] || 0) + 1; return <section class="pickup"><h2>{W.dead.pick}</h2><p>{W.dead.pickSmall}</p><div class="picks">{v.canPick.map((id) => <Btn k={v.mine.pick === id ? 'go' : ''} aria-pressed={v.mine.pick === id} onClick={() => act({ t: 'pick', who: id })}>{name(id)}{n[id] ? <b class="dot">{n[id]}</b> : null}</Btn>)}</div></section> }

export function After(g) {
  const { v, act, name, N, me, open, near, far, offset, seen, mark, k } = g
  const r = v.round, w = r.words, dead = !v.you.alive, mine = r.cut === me, room = near && !far
  // in one room they read it out themselves, so for a moment every other phone just points at them
  const hush = useLeft(w?.fact && room && !mine ? w.at + 3500 : null, offset) > 0, told = !!w?.fact && !hush, about = told && w.who === me, bad = told && w.broke.length > 0
  useEffect(() => { if (told && (about || !room)) { play(bad ? 'womp' : 'ding'); if (about) buzz([80, 50, 80]) } }, [told])
  useEffect(() => { if (!w && !room && !mine) play('chop') }, [])
  if (mine && w?.fact && room && !seen[k('said')]) return <Spot k="trash" top={<Big>{W.dead.loud}</Big>} foot={<Btn k="go wide" onClick={() => mark(k('said'))}>{W.dead.said}</Btn>}><Loud title={W.after.words(name(me))} lines={[W.fact(w, (id) => (id === me ? 'me' : name(id)))]} /></Spot>

  const quick = v.pace === 'fast' || v.pace === 'finale', others = v.people.filter((p) => !p.alive && p.id !== me && !p.left).map((p) => p.name), promise = kept(g), say = room && !w && r.how === 'knife' && r.by === me
  const next = v.pace === 'days' ? W.after.names(dayTime(v.due, Date.now() + offset)) : { last: W.after.last, three: W.after.three, back: dead ? W.dead.back : W.after.back, pick: dead ? '' : W.after.next }[v.next]
  const big = mine ? W.dead.welcome : hush ? W.after.look(name(r.cut)) : about ? (bad ? W.after.you : W.after.youNice) : told && room ? W.after.look(name(w.who)) : say ? W.knife.now(name(r.cut)) : cutLine(r, me, name, N)
  const lead = mine ? (near ? (others.length ? W.dead.sitWith(others) : W.dead.sit) : others.length ? W.dead.company(others) : W.dead.first) : hush ? W.after.lookWords : about ? '' : told && room ? (bad ? W.after.lookExplain(name(w.who)) : W.after.lookBow(name(w.who))) : say || r.how === 'knife' ? `“${W.after.nhf}”` : ''
  return <Spot k={dead ? 'trash' : 'table'} top={<><Big>{big}</Big>{lead && <p class={'lead' + (say ? ' sayit' : '')}>{lead}</p>}{promise && !mine && !hush && !told && <p class="lead">{promise}</p>}</>}
    foot={<>
      {(!w || next) && <p class="waiting">{!w ? W.after.picking(name(r.cut)) : next}</p>}
      {r.more?.length > 0 && <p class="waiting">{W.after.yelling(r.more.map((x) => (x === me ? 'You' : name(x)))).replace(/^You isn’t/, 'You’re not').replace('You aren’t', 'You’re not')}</p>}
      {w && quick && !r.more?.includes(me) && <Btn k="wide quiet" onClick={() => act({ t: 'more' })}>{W.after.yell}</Btn>}
      {dead && w && <div class={near ? '' : 'pair small'}>{!near && <Btn onClick={() => open({ k: 'talk', to: 'dead' })}>Talk to the dead</Btn>}<Btn k={near ? 'wide quiet' : ''} onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn></div>}
    </>}>
    {told ? <LastWords r={r} name={name} N={N} plain={mine} /> : w?.none ? <p class="lead center">{W.after.none(name(r.cut))}</p> : !mine && <div class="mid"><Can eyes class={hush ? '' : 'shake'} /></div>}
    {about && !w.reply && <Say g={g} kind={bad ? 'explain' : 'bow'} to="all" names={{ a: name(r.cut) }} onSend={(text) => act({ t: 'explain', text })} />}
    {dead && v.canPick && !hush && <Picks {...g} />}
    {mine && <div class="job"><Raccoon mood="grin" vest /><p>{W.dead.works} {W.dead.job}</p>{near && <p>{W.dead.hush}</p>}</div>}
  </Spot>
}

// So many people wandered off that the last night's sooner.
export const Rest = ({ v, name, offset }) => <Spot k="table" top={<><Big>{W.after.quiet}</Big><p class="lead">{W.after.quietSmall(dayTime(v.finale, Date.now() + offset))}</p></>}><div class="mid"><Raccoon mood="idle" /><p class="lead center">{list(v.people.filter((p) => p.alive).map((p) => p.name))} {v.people.filter((p) => p.alive).length > 1 ? 'are' : 'is'} still in.</p></div></Spot>

// ---------- the end ----------
export function End(g) {
  const { v, act, name, N, me, open, near, site } = g
  const res = v.result, won = res.who.includes(me), duel = !!v.duel, two = v.round.up, rac = duel && res.how === 'dead', loser = two.find((x) => !res.who.includes(x)), bin = res.how === 'dead' || rac || res.how === 'nobody', [sent, setSent] = useState(false)
  const wins = (M) => (rac ? W.end.raccoon : res.how === 'both' ? W.end.both(res.who.map((x, i) => M(x, !i))) : res.how === 'dead' ? (M === N ? (won ? W.end.dead : W.end.notdead) : 'The dead win.') : res.how === 'nobody' ? W.end.nobody : res.how === 'alone' ? W.end.alone(M(res.who[0], true)).replace('You wins', 'You win') : W.end.one(M(res.who[0], true)).replace('You wins', 'You win'))
  const how = res.how === 'both' ? (won ? W.end.bothYou : W.end.bothSmall) : res.how === 'dead' && !duel ? `${W.end.bothGrab} ${W.end.losers(two.map(name))}` : res.how === 'one' && !duel ? W.end.oneSmall(N(res.who[0], true), N(loser, true)) : ''
  const stake = duel && v.stake ? (rac ? W.end.stakeRaccoon(v.stake) : res.how === 'both' ? W.end.stakeBoth(v.stake) : W.end.stakeOne(name(loser), v.stake)) : null
  const lied = {}; for (const t of v.truth || []) for (const [w, told] of Object.entries(t.told || {})) if (told.includes(me) && t.saves[w] !== me && w !== me) lied[w] = (lied[w] || 0) + 1
  const toldMe = (v.truth || []).some((t) => Object.values(t.told || {}).some((x) => x.includes(me)))
  const a = v.awards || {}, aw = []
  if (a.liar) aw.push(W.end.liar(name(a.liar.id), a.liar.said, a.liar.meant)); else if (!duel && v.people.length > 3) aw.push(W.end.boring)
  if (a.loyal) aw.push(W.end.loyal(name(a.loyal.id), name(a.loyal.to), a.loyal.n, a.loyal.cut))
  if (a.lied) aw.push(W.end.lied(name(a.lied[0]), a.lied[1]))
  if (a.honest?.length) aw.push(W.end.honest(a.honest.map(name)))
  if (a.nice) aw.push(W.end.nice(name(a.nice[0]), a.nice[1]))
  if (a.knife && a.knife[1] > 1) aw.push(W.end.knife(name(a.knife[0]), a.knife[1]))
  if (a.raccoon > 1) aw.push(W.end.raccoonCut(a.raccoon)); else if (a.quiet?.length) aw.push(W.end.quiet(a.quiet.map(name)))
  useEffect(() => { if (won || !near) play(bin ? 'chitter' : 'win'); if (won) buzz([60, 60, 60, 60, 300]) }, [])
  const again = v.people.filter((p) => p.again).length
  const share = async () => { const text = [W.TITLE + ': ' + wins((x) => name(x)), stake, ...aw, site].filter(Boolean).join('\n'); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setSent(true) } } catch {} }
  return <Spot k={(bin ? 'trash' : 'fridge') + ' won'} top={<><Big class="end">{wins(N)}</Big>{duel && v.round.tie?.how && <p class="lead">{tieLine(v.round, me, name)}</p>}{how && <p class="lead">{how}</p>}<p class="lead">{near && !duel ? W.end.everybody : W.end.nhf}</p>{stake && <p class="stakeline">{stake}</p>}{duel && <Score v={v} N={N} />}</>}
    foot={<><Btn k="go wide" disabled={v.you.again} onClick={() => act({ t: 'again' })}>{v.you.again ? W.end.againMine : W.end.again}{again > 0 && !v.you.again && <small>{W.end.againWait(again)}</small>}</Btn>{!duel && <Btn k="wide" onClick={() => open({ k: 'truth' })}>{W.end.all}</Btn>}{!duel && <Btn k="wide quiet" onClick={share}>{sent ? W.end.sent : W.end.send}</Btn>}</>}>
    {bin ? <div class="mid party"><Raccoon mood="grin" vest /></div> : <div class="trophy">{res.who.map((x, i) => <Slip name={name(x)} you={x === me} tilt={i ? 4 : -4} />)}</div>}
    {!duel && <div class="after">{Object.keys(lied).length ? <section class="paper"><h2>{W.end.liedTo}</h2><ul>{Object.entries(lied).sort((x, y) => y[1] - x[1]).map(([w, n]) => <li>{name(w)}{n > 1 ? `, ${W.times(n)}` : ''}</li>)}</ul></section> : toldMe ? <p class="lead center">{W.end.neverLied}</p> : null}
      {aw.length > 0 && <ul class="awards">{aw.map((x) => <li>{x}</li>)}</ul>}<p class="tiny center">{W.end.sweep}</p></div>}
  </Spot>
}
