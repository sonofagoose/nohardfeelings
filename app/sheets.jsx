// Everything that slides up over the game.
import { useState, useEffect, useRef } from 'preact/hooks'
import * as W from '../game/words.js'
import { list, GOT } from '../game/words.js'
import { Raccoon, Magnet, MAGNET } from './art.jsx'
import { Btn, Letters, Lines, Sheet, Who, dayTime, useDraft } from './bits.jsx'
import { Square, linkTo } from './before.jsx'
import { know } from './know.js'
import { How } from './book.jsx'
import { prettyCode } from '../game/codes.js'
import { setSound, soundOn } from './sound.js'
import { Keep, canKeep } from './taps.jsx'

const ab = (l) => ({ a: l[0], b: l[1] })

export function Sheets(g) {
  const { sheet: s, close, v, act, name, me, open, person, by } = g, up = v.round?.up || []
  if (s.k === 'got') return <Sheet title={`Tell ${name(s.to)} ${GOT}`} onClose={close}><p class="tiny">{W.save.means}{by(s.to) && ' ' + W.save.loudly}</p><Lines kind="got" id={'got' + s.to} front="I got you." onSend={(text, made) => { act({ t: 'got', to: s.to, text, made }); close() }} /></Sheet>
  if (s.k === 'beg') return s.to ? <Sheet title={`Beg ${name(s.to)}`} onClose={close}><Lines kind="plea" id={'beg' + s.to} names={ab(up.filter((x) => x !== me && x !== s.to).map(name))} onSend={(text, made) => { act({ t: 'note', to: s.to, text, made, k: 'beg' }); close() }} /></Sheet>
    : <Sheet title={W.save.beg} onClose={close}><Choose {...g} pick={(to) => open({ k: 'beg', to })} /></Sheet>
  if (s.k === 'deal') return <Deal {...g} key={s.to} />
  if (s.k === 'magnet') return <Sheet title="Pick your magnet" onClose={close}><div class="maggrid">{MAGNET.map(([label], i) => { const taken = v.people.some((p) => p.magnet === i && p.id !== me); return <button type="button" disabled={taken} aria-pressed={person[me].magnet === i} aria-label={label + (taken ? ', taken' : '')} onClick={() => { act({ t: 'magnet', m: i }); close() }}><Magnet m={i} /></button> })}</div></Sheet>
  if (s.k === 'kick') return <Sheet title={`Take ${name(s.id)} off the list?`} onClose={close}><Btn k="red wide" onClick={() => { act({ t: 'kick', id: s.id }); close() }}>Take them off</Btn><Btn k="wide" onClick={close}>Never mind</Btn></Sheet>
  if (s.k === 'copied') return <Sheet title="Link copied" onClose={close}><p>{s.link}</p><Btn k="ink wide" onClick={close}>Okay</Btn></Sheet>
  if (s.k === 'truth') return <Truth {...g} />
  if (s.k === 'story') return <Sheet title={W.slow.story} onClose={close}>{v.feed.length ? <Happened {...g} feed={v.feed} newest /> : <p>{W.slow.empty}</p>}</Sheet>
  if (s.k === 'gone') return <Sheet title={W.slow.gone} onClose={close}><Happened {...g} feed={v.feed.slice(s.from)} /></Sheet>
  if (s.k === 'how') return <Sheet title={W.home.how} onClose={close}><How /></Sheet>
  if (s.k === 'keep') return <Sheet title={W.tap.keep} onClose={close}><Keep conn={g.conn} /></Sheet>
  if (s.k === 'friend') return <Sheet title={W.friend.big} onClose={close}><p class="tiny">{W.friend.small}</p><div class="picks">{v.people.filter((p) => p.id !== me && !p.left && !g.friend.has(p.name)).sort((a, b) => a.here - b.here).map((p) => <Btn onClick={() => { g.friend.ask(p.name); close() }}><Who p={p} /></Btn>)}</div></Sheet>
  if (s.k === 'people') return <Sheet title="Everybody" onClose={close}><People {...g} /></Sheet>
  if (s.k === 'talk') return <Talk {...g} key={s.to} />
  if (s.k === 'menu') return <Menu {...g} />
  return null
}

const Choose = ({ v, me, pick }) => <div class="picks">{v.people.filter((p) => p.id !== me && !p.left).map((p) => <Btn onClick={() => pick(p.id)}><Who p={p} /></Btn>)}</div>

// Whoever's up says who they'd cut. To everybody, or a different thing to everybody.
function Deal({ sheet, v, me, name, act, open, close }) {
  const to = sheet.to, r = v.round, could = (r.kind === 'back' ? v.people.filter((p) => p.alive).map((p) => p.id) : r.up).filter((x) => x !== me)
  if (!to) return <Sheet title={W.deal.who} onClose={close}><p class="tiny">{W.deal.means}</p><Choose v={v} me={me} pick={(x) => open({ k: 'deal', to: x })} /></Sheet>
  const say = (cut, text) => { act({ t: 'deal', to, cut, text, made: 1 }); close() }
  return <Sheet title={W.deal.what(name(to))} onClose={close}>{could.includes(to) && <Btn k="wide" onClick={() => say(null, W.deal.spare)}>“{W.deal.spare}”</Btn>}{could.filter((x) => x !== to).slice(0, 12).map((x) => <Btn k="wide" onClick={() => say(x, W.deal.cut(name(x)))}>“{W.deal.cut(name(x))}”</Btn>)}<p class="tiny">{W.deal.means}</p></Sheet>
}

function Menu({ v, act, open, close, sheet, conn, near, onLeave, site, taps, friend }) {
  const [on, set] = useState(soundOn()), live = !['lobby', 'over'].includes(v.stage)
  return <Sheet title={W.TITLE} onClose={close}><div class="menu">
    {!conn.pretend && <div class="letin small"><Square text={linkTo(v.code)} /><div><b>{W.lobby.show}</b><Letters text={prettyCode(v.code)} class="codeletters two" /><small>{site}</small></div></div>}
    {live && v.pace !== 'days' && <Btn k="wide" onClick={() => { act({ t: 'hold' }); close() }}>{W.hold.ask}</Btn>}
    {live && v.pace !== 'days' && !conn.pretend && <Btn k="wide" onClick={() => { act({ t: 'far', v: !v.you.far }); close() }}>{v.you.far ? W.room.now : W.room.leave}</Btn>}
    {live && friend && v.people.length > 2 && <Btn k="wide" onClick={() => open({ k: 'friend' })}>{W.friend.menu}</Btn>}
    <Btn k="wide" onClick={() => open({ k: 'how' })}>{W.home.how}</Btn>
    {v.stage !== 'lobby' && <Btn k="wide" onClick={() => open({ k: 'story' })}>{W.slow.story}</Btn>}
    {taps.is === 'ask' && <Btn k="wide" onClick={taps.on}>{W.tap.ask}</Btn>}{taps.is === 'on' && <Btn k="wide" onClick={taps.off}>{W.tap.off}</Btn>}
    {!conn.pretend && canKeep() && <Btn k="wide" onClick={() => open({ k: 'keep' })}>{W.tap.keep}</Btn>}
    <Btn k="wide" onClick={() => { setSound(!on); set(!on) }}>{on ? W.sound.on : W.sound.off}</Btn>
    {sheet.sure ? <div class="sure"><p>{!live || conn.pretend ? 'Leave this game?' : 'You’ll be dead. It’s roomy.'}</p><Btn k="red" onClick={async () => { if (!conn.pretend) await act({ t: 'bye' }); onLeave() }}>Leave</Btn><Btn onClick={close}>Stay</Btn></div> : <Btn k="wide quiet" onClick={() => open({ k: 'menu', sure: true })}>I have to go</Btn>}
  </div></Sheet>
}


// What happened, round by round.
export function Happened({ feed, N, offset, newest }) {
  const by = []; for (const e of feed) { const t = W.story(e, N, e.k === 'sooner' && e.at ? dayTime(e.at, Date.now() + offset) : null); if (!t) continue; if (by[by.length - 1]?.n !== e.n) by.push({ n: e.n, lines: [] }); by[by.length - 1].lines.push(t) }
  return <div class="happened">{(newest ? by.reverse() : by).map((x) => <section><h3>{x.n ? W.know.round(x.n) : 'Before that'}</h3>{x.lines.map((l) => <p>{l}</p>)}</section>)}</div>
}

const state = (p, { v, me, name }) => { const r = v.round; return p.left ? 'had to go' : !p.alive ? (p.late ? 'came late, so dead' : p.died?.how === 'knife' ? `cut by ${p.died.by === me ? 'you' : name(p.died.by)}, round ${p.died.n}` : p.died?.how === 'raccoon' ? `cut by the raccoon, round ${p.died.n}` : p.died?.how === 'floor' ? `cut, round ${p.died.n}` : p.died?.how === 'wander' ? 'wandered off' : 'dead') : r?.knife === p.id && v.stage === 'knife' ? 'has the Knife' : r?.up?.includes(p.id) && !['after', 'over'].includes(v.stage) ? 'up now' : p.back ? 'back from the dead' : p.trash ? 'still in the trash' : 'been up already' }

function People(g) {
  const { v, me, mail, open, near } = g, isnt = (p) => state(p, g) + (near && p.far && !p.left ? `, ${W.room.isnt}` : '')
  const last = (id) => mail.filter((m) => (id === 'dead' || id === 'all' ? m.to === id : (m.from === id && m.to === me) || (m.to === id && m.from === me))).slice(-1)[0]
  const row = (id, magnet, label, sub, off) => { const m = last(id); return <li class={off ? 'off' : ''}><button type="button" onClick={() => open({ k: 'talk', to: id })}>{magnet}<span class="mainline"><b>{label}</b><small>{sub}</small>{m && <small class="lastline">{m.from === me ? 'You: ' : ''}{m.k === 'got' ? '“I got you.” ' : ''}{m.text}</small>}</span></button></li> }
  return <ul class="people">
    {(v.pace === 'days' || v.people.some((p) => p.far && !p.left)) && row('all', <span class="ic" aria-hidden="true">📣</span>, 'Everybody', 'one big chat')}
    {row('dead', <Raccoon class="mini" paws={false} />, 'The dead', v.you.alive ? 'slide a note under the lid' : 'just us in here')}
    {v.people.filter((p) => p.alive && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, isnt(p)))}
    {v.people.filter((p) => !p.alive && p.id !== me).map((p) => row(p.id, <Magnet m={p.magnet} />, p.name, isnt(p), true))}
  </ul>
}

// One person: what you know about them, and everything the two of you have said.
function Talk(g) {
  const { sheet, v, name, N, me, mail, act, open, close, person } = g, to = sheet.to, p = person[to], end = useRef(), [t, set] = useDraft('talk' + to), [wide, widen] = useState(false), r = v.round
  const all = mail.filter((m) => (to === 'dead' || to === 'all' ? m.to === to : (m.from === to && m.to === me) || (m.to === to && m.from === me))), title = to === 'dead' ? 'The dead' : to === 'all' ? 'Everybody' : name(to), facts = p && r ? know(v, mail, to, N) : []
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [all.length])
  const saving = p && v.stage === 'save'
  return <Sheet title={title} onClose={close} class="talk">{to === 'dead' && v.you.alive && <p class="tiny">They can read this. You can’t read them.</p>}
    {p && <><p class="tiny">{state(p, g)}</p>{r && <section class="known"><h3>{v.you.alive ? W.know.title(p.name) : W.know.dead(p.name)}</h3>{facts.length ? <ul>{(wide ? facts : facts.slice(0, 3)).map((f) => <li><b>{W.know.round(f.n)}.</b> {f.text}</li>)}</ul> : <p>{W.know.nothing}</p>}{!wide && facts.length > 3 && <button type="button" class="more" onClick={() => widen(true)}>{W.know.more}</button>}</section>}</>}
    <div class={'msgs' + (p ? ' less' : '')}>{all.map((m) => <p class={'msg' + (m.from === me ? ' me' : '')} key={m.i}>{(to === 'dead' || to === 'all') && m.from !== me && <b class="from">{name(m.from)}</b>}{m.k === 'got' && <b>“I got you.” </b>}{m.text}{m.made ? <span class="made" title="ready-made">✂</span> : null}</p>)}{!all.length && !p && <p class="tiny">Nothing yet. Go on.</p>}<div ref={end} /></div>
    {saving && <div class="opts">{r.up.includes(to) && <Btn k="small" onClick={() => open({ k: 'got', to })}>{GOT}</Btn>}{r.up.includes(to) && <Btn k="small" onClick={() => act({ t: 'note', to, text: W.deal.ask, k: 'ask', made: 1 })}>{W.deal.askSub}</Btn>}{r.up.includes(me) && <Btn k="small" onClick={() => open({ k: 'deal', to })}>{W.deal.open}</Btn>}</div>}
    <form class="own" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; act({ t: 'note', to, text: t, k: 'note' }); set('') }}><input value={t} onInput={(e) => set(e.target.value)} maxLength={240} placeholder={`Write to ${title === 'The dead' ? 'the dead' : title === 'Everybody' ? 'everybody' : title}`} aria-label="Your message" enterKeyHint="send" /><Btn k="ink" type="submit" disabled={!t.trim()}>Send</Btn></form></Sheet>
}

function Truth({ v, name, N, close, near }) {
  const rows = (v.truth || []).filter((t) => t.saves && Object.keys({ ...t.saves, ...t.told }).length).slice().reverse()
  return <Sheet title={W.end.all} onClose={close} class="truth">{near && v.stage !== 'over' && <p class="tiny"><b>{W.dead.nobody}</b></p>}{rows.length ? rows.map((t) => <section><h3>Round {t.n}: {list(t.up.map(name))}{t.cut ? `. ${name(t.cut)} got cut.` : '.'}</h3><ul>{v.people.filter((p) => t.saves[p.id] || t.told[p.id]?.length).map((p) => { const broke = (t.told[p.id] || []).filter((x) => x !== t.saves[p.id]); return <li><Magnet m={p.magnet} /><span><b>{N(p.id, true)}</b> {t.saves[p.id] ? `tried to save ${N(t.saves[p.id])}.` : 'saved nobody.'}{broke.length ? <em> Told {list(broke.map((x) => N(x)))} {GOT}</em> : null}</span></li> })}</ul></section>) : <p>Nothing yet. Somebody has to save somebody first.</p>}</Sheet>
}
