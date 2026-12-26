// Everything that slides up over the game.
import { useState, useEffect, useRef } from 'preact/hooks'
import * as W from '../game/words.js'
import { list } from '../game/words.js'
import { Raccoon, Magnet, MAGNET, Favor } from './art.jsx'
import { Btn, Cloth, Letters, Sheet, Who, dayTime, useDraft } from './bits.jsx'
import { Square, linkTo } from './before.jsx'
import { fill } from './practice.jsx'
import { know } from './know.js'
import { How } from './book.jsx'
import { prettyCode } from '../game/codes.js'
import { setSound, soundOn } from './sound.js'
import { Keep, canKeep } from './taps.jsx'


export function Sheets(g) {
  const { sheet: s, close, v, act, name, me, open, person, by } = g, up = v.round?.up || []
  if (s.k === 'favor') return <FavorSheet {...g} />
  if (s.k === 'light') return <Sheet title={W.favor.light.big} onClose={close}><p class="tiny">{W.favor.light.small} {W.favor.light.keep}</p><div class="menu">{v.rounds.filter((x) => x.tally).map((x) => <Btn k="wide" onClick={async () => { const y = await act({ t: 'shine', n: x.n }); if (!y?.no) open({ k: 'lit', n: x.n }) }}>{W.favor.light.round(x.n, x.up.map(name), x.cut && name(x.cut))}</Btn>)}</div></Sheet>
  if (s.k === 'lit') return <Lit {...g} />
  if (s.k === 'magnet') return <Sheet title="Pick a magnet" onClose={close}><div class="maggrid">{MAGNET.map(([label], i) => { const taken = v.people.some((p) => p.magnet === i && p.id !== me); return <button type="button" disabled={taken} aria-pressed={person[me].magnet === i} aria-label={label + (taken ? ', taken' : '')} onClick={() => { act({ t: 'magnet', m: i }); close() }}><Magnet m={i} /></button> })}</div></Sheet>
  if (s.k === 'kick') return <Sheet title={`Remove ${name(s.id)} from the game?`} onClose={close}><Btn k="red wide" onClick={() => { act({ t: 'kick', id: s.id }); close() }}>Remove them</Btn><Btn k="wide" onClick={close}>Never mind</Btn></Sheet>
  if (s.k === 'copied') return <Sheet title="Link copied" onClose={close}><p>{s.link}</p><Btn k="ink wide" onClick={close}>Okay</Btn></Sheet>
  if (s.k === 'truth') return <Truth {...g} />
  if (s.k === 'story') return <Sheet title={W.slow.story} onClose={close}>{v.feed.length ? <Happened {...g} feed={v.feed} newest /> : <p>{W.slow.empty}</p>}</Sheet>
  if (s.k === 'gone') return <Sheet title={W.slow.gone} onClose={close}><Happened {...g} feed={v.feed.slice(s.from)} /></Sheet>
  if (s.k === 'how') return <Sheet title={W.home.how} onClose={close}><How /></Sheet>
  if (s.k === 'keep') return <Sheet title={W.tap.keep} onClose={close}><Keep conn={g.conn} /></Sheet>
  if (s.k === 'friend') return <Sheet title={W.friend.big} onClose={close}><p class="tiny">{W.friend.small}</p><div class="picks">{v.people.filter((p) => p.id !== me && !p.left && !p.pretend && !g.friend.has(p.name)).sort((a, b) => a.here - b.here).map((p) => <Btn onClick={() => { g.friend.share(p.name); close() }}><Who p={p} /></Btn>)}</div></Sheet>
  if (s.k === 'nophone') return <NoPhone {...g} />
  if (s.k === 'people') return <Sheet title={W.notes.title} onClose={close}><p class="tiny">{W.notes.sub}</p><People {...g} /></Sheet>
  if (s.k === 'talk') return <Talk {...g} key={s.to} />
  if (s.k === 'menu') return <Menu {...g} />
  return null
}

// Your favor: what it does, and who it could be for right now. It's never for you.
function FavorSheet({ v, me, name, act, close, person }) {
  const f = person[me]?.favor, r = v.round, st = v.stage, [to, pick] = useState(null)
  if (!f || f.used || f.lost || !r) return null
  const k = f.k, holder = st === 'knife' && r.knife !== 'raccoon' ? r.knife : null, counted = v.rounds.some((x) => x.tally), S = r.kind === 'sides', my = v.you.side, last = r.kind === 'last'
  const ok = { mitt: (p) => !S && p.alive && st !== 'after' && p.id !== r.knife && (r.kind === 'back' || r.up.includes(p.id)) && !r.mitts.includes(p.id), light: (p) => p.alive && counted, magnet: (p) => !(last && p.alive), glue: (p) => st === 'save' && !W.has(r.glued, p.id) && !(last && p.alive), pantry: (p) => holder && p.id !== holder && !(p.alive && p.side === holder), butter: (p) => p.id === holder && r.kind === 'cut', tape: (p) => !p.tape }[k]
  // With three sides up, the oven mitt and the butter are for a side. Never your own.
  const sides = !S ? [] : k === 'mitt' ? r.up.filter((x) => x !== my && x !== r.knife && !r.mitts.includes(x)) : k === 'butter' && holder && holder !== my ? [holder] : []
  const can = [...sides.map((id) => ({ id, side: true })), ...v.people.filter((p) => p.id !== me && !p.left && ok(p))]
  const go = async () => { const x = await act({ t: 'favor', to }); if (!x?.no) close(); else pick(null) }
  return <Sheet title={W.favor.name[k]} onClose={close} class="favorsheet">
    <div class="favhead"><Favor k={k} /><div><p><b>{W.favor.what(k, last)}</b></p><p class="tiny">{last && k !== 'tape' ? '' : W.favor.small[k]}{S && k === 'mitt' ? ' ' + W.sides.mitt : k === 'pantry' && v.pace === 'days' ? ' ' + W.favor.pantry.days : ''}</p></div></div>
    <p class="tiny"><b>{W.favor.law}</b> {W.favor.one}</p>
    {to ? <div class="sure"><p>{W.favor.ask[k](name(to), holder && name(holder))}</p><Btn k="go" onClick={go}>{W.favor.sure}</Btn><Btn onClick={() => pick(null)}>{W.favor.wait}</Btn></div>
      : can.length ? <><h3>{W.favor.who}</h3><div class="picks">{can.map((p) => <Btn onClick={() => pick(p.id)}>{p.side ? <span class="who"><Cloth t={p.id} /><span>{name(p.id)}</span></span> : <Who p={p} />}</Btn>)}</div></> : <p class="lead">{W.favor.when[k]}</p>}
  </Sheet>
}
// One round, by flashlight: who everybody really saved. Only on the phone of whoever was handed it.
function Lit({ sheet, v, N, close }) {
  const x = (v.lit || []).find((y) => y.n === sheet.n); if (!x) return null
  return <Sheet title={W.favor.light.title(x.n)} onClose={close} class="truth"><section><ul>{v.people.filter((p) => x.did[p.id]).map((p) => <li><Magnet m={p.magnet} /><span>{W.favor.light.saved(N(p.id, true), N(x.did[p.id]))}</span></li>)}
    {/* with sides up: who on the side with the Knife tapped what, and who grabbed it off the floor */}
    {x.tapped && v.people.filter((p) => x.tapped[p.id]).map((p) => <li><Cloth t={x.sat?.[p.id]} /><span>{W.sides.tapsFor(N(p.id, true), x.tapped[p.id] === 'raccoon' ? 'raccoon' : N(x.tapped[p.id]))}</span></li>)}
    {x.hands && v.people.filter((p) => x.hands[p.id]).map((p) => <li><Cloth t={x.sat?.[p.id]} /><span>{W.sides.grabbed(N(p.id, true), x.hands[p.id] === 'grab')}</span></li>)}</ul></section><p class="tiny"><b>{W.favor.light.hush}</b></p></Sheet>
}

// Somebody who hasn't got a phone, before it starts. They get a seat of their own, and it's on yours.
function NoPhone({ friend, close }) {
  const [name, set] = useState(''), [busy, setBusy] = useState(false)
  return <Sheet title={W.friend.none} onClose={close}><p>{W.friend.small}</p><form class="own" onSubmit={async (e) => { e.preventDefault(); if (busy || !name.trim()) return; setBusy(true); const x = await friend.share(name.trim(), true); setBusy(false); if (!x?.no) close() }}><input value={name} maxLength={14} onInput={(e) => set(e.target.value)} placeholder={W.friend.name} aria-label={W.friend.name} autocomplete="off" enterKeyHint="go" /><Btn k="ink" type="submit" disabled={busy || !name.trim()}>{W.friend.add}</Btn></form></Sheet>
}

// Everything hardly anybody needs, before the game and during it.
function Menu({ v, act, open, close, sheet, conn, onLeave, site, taps }) {
  const [on, set] = useState(soundOn()), lobby = v.stage === 'lobby', live = !lobby && v.stage !== 'over', real = v.people.filter((p) => !p.pretend).length, apart = lobby ? v.apart && v.people.length > 8 : v.pace === 'days'
  return <Sheet title={W.TITLE} onClose={close}><div class="menu">
    {!lobby && <div class="letin small"><Square text={linkTo(v.code)} /><div><b>{W.lobby.show}</b><Letters text={prettyCode(v.code)} class="codeletters two" /><small>{site}</small></div></div>}
    {live && v.pace !== 'days' && <Btn k="wide" onClick={() => { act({ t: 'hold' }); close() }}>{W.hold.ask}</Btn>}
    {v.stage !== 'over' && !apart && real > 1 && <Btn k="wide" onClick={() => { act({ t: 'far', v: !v.you.far }); close() }}>{v.you.far ? W.room.now : lobby ? W.room.not : W.room.leave}</Btn>}
    {live && real > 2 && <Btn k="wide" onClick={() => open({ k: 'friend' })}>{W.friend.menu}</Btn>}
    {lobby && <Btn k="wide" onClick={() => open({ k: 'nophone' })}>{W.friend.none}</Btn>}
    {lobby && v.you.host && real > 1 && real === v.people.length && real < 24 && <Btn k="wide" onClick={() => { fill(v, act); close() }}>{W.pretend.add}</Btn>}
    <Btn k="wide" onClick={() => open({ k: 'how' })}>{W.home.how}</Btn>
    {!lobby && <Btn k="wide" onClick={() => open({ k: 'story' })}>{W.slow.story}</Btn>}
    {taps.is === 'ask' && <Btn k="wide" onClick={taps.on}>{W.tap.ask}</Btn>}{taps.is === 'on' && <Btn k="wide" onClick={taps.off}>{W.tap.off}</Btn>}
    {!conn.look && canKeep() && <Btn k="wide" onClick={() => open({ k: 'keep' })}>{W.tap.keep}</Btn>}
    <Btn k="wide" onClick={() => { setSound(!on); set(!on) }}>{on ? W.sound.on : W.sound.off}</Btn>
    {sheet.sure ? <div class="sure"><p>{live && real > 1 ? 'If you leave, you’re out of the game.' : 'Leave this game?'}</p><Btn k="red" onClick={() => onLeave(true)}>Leave</Btn><Btn onClick={close}>Stay</Btn></div> : <Btn k="wide quiet" onClick={() => open({ k: 'menu', sure: true })}>Leave the game</Btn>}
  </div></Sheet>
}


// What happened, round by round.
export function Happened({ feed, N, offset, newest }) {
  const by = []; for (const e of feed) { const t = W.story(e, N, e.k === 'sooner' && e.at ? dayTime(e.at, Date.now() + offset) : null); if (!t) continue; if (by[by.length - 1]?.n !== e.n) by.push({ n: e.n, lines: [] }); by[by.length - 1].lines.push(t) }
  return <div class="happened">{(newest ? by.reverse() : by).map((x) => <section><h3>{x.n ? W.know.round(x.n) : 'Before round 1'}</h3>{x.lines.map((l) => <p>{l}</p>)}</section>)}</div>
}

const state = (p, { v, me, name }) => { const r = v.round; return (v.sides && p.alive && p.side ? W.SIDE[p.side] + ', ' : !v.sides && p.side && v.stage !== 'lobby' ? W.sides.was(W.SIDE[p.side]) + ', ' : '') + stateOf(p, { v, me, name, r }) }
const stateOf = (p, { v, me, name, r }) => { return p.left ? 'left the game' : !p.alive ? (p.late ? 'dead, joined late' : p.died?.how === 'knife' ? `cut by ${p.died.by === me ? 'you' : name(p.died.by)} in round ${p.died.n}` : p.died?.how === 'raccoon' ? `cut by the raccoon in round ${p.died.n}` : p.died?.how === 'floor' ? `cut in round ${p.died.n}` : p.died?.how === 'wander' ? 'stopped playing' : 'dead') : r?.knife === p.id && v.stage === 'knife' ? 'has the Knife' : r?.up?.includes(p.id) && !['after', 'over'].includes(v.stage) ? 'up this round' : p.back ? 'back from the dead' : p.trash ? 'hasn’t been up yet' : 'already been up' }

function People(g) {
  // while there are sides, everybody's listed under theirs, so the line under a name doesn't say it again
  const { v, me, mail, open, near } = g, isnt = (p) => (v.sides && p.alive ? stateOf(p, { ...g, r: v.round }) : state(p, g)) + (near && p.far && !p.left ? `, ${W.room.isnt}` : '')
  const last = (id) => mail.filter((m) => (id === 'dead' || id === 'all' ? m.to === id : (m.from === id && m.to === me) || (m.to === id && m.from === me))).slice(-1)[0]
  const fav = (p) => p.favor && <Favor k={p.favor.k} class={'has' + (p.favor.used || p.favor.lost ? ' spent' : '')} label={W.favor.short[p.favor.k] + (p.favor.used ? ', ' + W.favor.gone : p.favor.lost ? ', ' + W.favor.lost : '')} />
  const row = (id, magnet, label, sub, off, end) => { const m = last(id); return <li class={off ? 'off' : ''}><button type="button" onClick={() => open({ k: 'talk', to: id })}>{magnet}<span class="mainline"><b>{label}</b><small>{sub}</small>{m && <small class="lastline">{m.from === me ? 'You: ' : ''}{m.k === 'got' ? '“I got you.” ' : ''}{m.text}</small>}</span>{end}</button></li> }
  return <ul class="people">
    {(v.pace === 'days' || v.people.some((p) => p.far && !p.left)) && row('all', <span class="ic" aria-hidden="true">📣</span>, 'Everyone', 'group chat')}
    {row('dead', <Raccoon class="mini" paws={false} />, 'The dead', v.you.alive ? 'send the dead a note' : 'only dead people can see this')}
    {(v.lit || []).map((x) => <li><button type="button" onClick={() => open({ k: 'lit', n: x.n })}><Favor k="light" /><span class="mainline"><b>{W.favor.light.title(x.n)}</b><small>{W.favor.light.again}</small></span></button></li>)}
    {v.sides ? v.round.sat && Object.keys(W.SIDE).map((s) => <>
      <li class="sidehead"><Cloth t={s} /><b>{W.sides.head(W.SIDE[s], v.you.alive && v.you.side === s)}</b></li>
      {v.people.filter((p) => p.alive && p.side === s && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, isnt(p) + (p.tape ? ', has duct tape on' : '') + (p.extra ? ', next save counts twice' : ''), false, fav(p)))}</>)
      : v.people.filter((p) => p.alive && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, isnt(p) + (p.tape ? ', has duct tape on' : '') + (p.extra ? ', next save counts twice' : ''), false, fav(p)))}
    {v.people.filter((p) => !p.alive && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, isnt(p) + (p.tape ? ', has duct tape on' : '') + (p.extra ? ', next save counts twice' : ''), true, fav(p)))}
  </ul>
}

// One person: their favor, what you know about them, and the notes the two of you have passed.
// Two things go in writing with one tap, and the game holds you to those. The rest you type yourself.
function Talk(g) {
  const { sheet, v, name, N, me, mail, act, close, person } = g, to = sheet.to, p = person[to], end = useRef(), [t, set] = useDraft('talk' + to), [wide, widen] = useState(false), r = v.round
  const all = mail.filter((m) => (to === 'dead' || to === 'all' ? m.to === to : (m.from === to && m.to === me) || (m.to === to && m.from === me))), title = to === 'dead' ? 'The dead' : to === 'all' ? 'Everyone' : name(to), facts = p && r ? know(v, mail, to, N) : []
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [all.length])
  const saving = p && r && v.stage === 'save', taped = person[me]?.tape, S = r?.kind === 'sides', my = v.you.alive ? v.you.side : null
  // With sides up, "I got you" goes to somebody on another side and it's about their side. And a side that's been cut sorts it out itself.
  const elsewhere = S && p?.alive && !(my && p.side === my), last = r?.kind === 'last', mayVote = last ? !v.you.alive : !r?.side || !v.you.alive || my === r.side
  const canGot = saving && mayVote && (S ? elsewhere : r.up.includes(to)) && !v.mine.told.includes(to), canSpare = saving && !last && (S ? !!my && elsewhere : r.up.includes(me) && (r.kind === 'back' ? p.alive : r.up.includes(to))) && !v.mine.deals?.[to]
  const f = p?.favor
  return <Sheet title={title} onClose={close} class="talk">{to === 'dead' && v.you.alive && <p class="tiny">{W.notes.deadRead}</p>}
    {p && <><p class="tiny">{state(p, g)}{p.tape ? ', has duct tape on' : ''}</p>
      {f && <p class={'hasfavor' + (f.used || f.lost ? ' spent' : '')}><Favor k={f.k} /><span><b>{W.favor.name[f.k]}{f.used ? `, ${W.favor.gone}` : f.lost ? `, ${W.favor.lost}` : ''}</b>{!f.used && !f.lost && <small>{W.favor.what(f.k, v.round?.kind === 'last')}</small>}</span></p>}
      {r && <section class="known"><h3>{v.you.alive ? W.know.title(p.name) : W.know.dead(p.name)}</h3>{facts.length ? <ul>{(wide ? facts : facts.slice(0, 3)).map((x) => <li><b>{W.know.round(x.n)}.</b> {x.text}</li>)}</ul> : <p>{W.know.nothing}</p>}{!wide && facts.length > 3 && <button type="button" class="more" onClick={() => widen(true)}>{W.know.more}</button>}</section>}</>}
    <div class={'msgs' + (p ? ' less' : '')}>{all.map((m) => <p class={'msg' + (m.from === me ? ' me' : '')} key={m.i}>{(to === 'dead' || to === 'all') && m.from !== me && <b class="from">{name(m.from)}</b>}{m.k === 'got' && <b>“{W.notes.got}” </b>}{m.k === 'deal' ? <b>“{W.notes.spare}”</b> : m.text}</p>)}{!all.length && <p class="tiny">{p ? W.notes.sub : W.notes.none}</p>}<div ref={end} /></div>
    {taped ? <p class="tiny"><b>{W.notes.taped}</b></p> : <>
      {(canGot || canSpare) && <div class="opts"><span>{W.notes.writing}</span>{canGot && <Btn k="small" onClick={() => act({ t: 'got', to, text: '' })}>“{W.notes.got}”</Btn>}{canSpare && <Btn k="small" onClick={() => act({ t: 'deal', to, text: W.notes.spare })}>“{W.notes.spare}”</Btn>}</div>}
      {(canGot || canSpare) && <p class="tiny">{S ? W.sides.got + ' ' : ''}{W.notes.means}</p>}
      <form class="own" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; act({ t: 'note', to, text: t }); set('') }}><input value={t} onInput={(e) => set(e.target.value)} maxLength={240} placeholder={to === 'dead' ? W.notes.dead : to === 'all' ? W.notes.all : W.notes.to(title)} aria-label="Your note" enterKeyHint="send" /><Btn k="ink" type="submit" disabled={!t.trim()}>{W.notes.send}</Btn></form></>}
  </Sheet>
}

function Truth({ v, name, N, close, near }) {
  const rows = (v.truth || []).filter((t) => t.saves && Object.keys({ ...t.saves, ...t.told }).length).slice().reverse()
  return <Sheet title={W.end.allTitle} onClose={close} class="truth">{near && v.stage !== 'over' && <p class="tiny"><b>{W.dead.nobody}</b></p>}{rows.length ? rows.map((t) => <section><h3>Round {t.n}: {list(t.up.map(name))}{t.cut ? `. ${name(t.cut)} got cut.` : '.'}</h3><ul>{v.people.filter((p) => t.saves[p.id] || t.told[p.id]?.length).map((p) => { const broke = (t.told[p.id] || []).filter((x) => (t.sat ? t.sat[x] : x) !== t.saves[p.id]); const who = N(p.id, true), did = W.fact({ who: p.id, saved: t.saves[p.id] || null, broke }, N).slice(who.length); return <li><Magnet m={p.magnet} /><span><b>{who}</b>{broke.length ? <em>{did}</em> : did}</span></li> })}
      {/* and when a side had the Knife or was on the floor, who on it tapped what */}
      {t.chops && Object.entries(t.chops).map(([w, x]) => <li><Cloth t={t.sat?.[w]} /><span>{W.sides.tapsFor(N(w, true), x === 'raccoon' ? 'raccoon' : name(x))}</span></li>)}
      {t.taps && Object.entries(t.taps).map(([w, x]) => <li><Cloth t={t.sat?.[w]} /><span>{W.sides.grabbed(N(w, true), x === 'grab')}</span></li>)}</ul></section>) : <p>Nothing yet. This fills in after the first count.</p>}</Sheet>
}
