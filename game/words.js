// Nearly every word in the game, in one place. The screens, the notifications and the rulebook all say it this way. A few plain buttons ("Okay," "Send") are typed where they’re used.
// Your phone’s the host. It says what just happened, whose turn it is and how long they’ve got. It never tells anybody who to look at, where to sit or what to say,
// and it never writes anybody’s lines for them. What people say to each other, they say, or they type themselves.

export const list = (a, and = 'and') => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${and} ` + a[a.length - 1])
// The same, but whoever's phone it is comes first: "You and Ray", "you, Kelsey and Wes". N turns somebody into a name, or into "you".
export const row = (ids, N, cap) => { const me = (x) => N(x) === 'you'; return list([...ids.filter(me), ...ids.filter((x) => !me(x))].map((x, i) => N(x, cap && !i))) }
export const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const s = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
// "at noon", but "tomorrow at noon"
export const at = (t) => (/^(\d|noon|midnight)/.test(t) ? `at ${t}` : t)

export const GOT = '“I got you”'
export const TITLE = 'No Hard Feelings'

export const home = {
  big: ['No', 'Hard', 'Feelings'],
  line: 'Everybody’s about to tell you “I got you.” Most of them are lying.',
  start: 'Start a game', join: 'I’ve got a code', practice: 'Practice with pretend people', how: 'How it works', back: (code) => `Get back in ${code}`,
  pretendOnly: 'This copy is for practice. Everybody you meet in it is pretend.',
}
// Practice has two halves: what the pretend people say out loud, and the phone.
export const pretend = { room: 'Up here’s the room. Down there’s your phone.', house: 'They’re all over the house, so it’s mostly on your phone.', apart: 'They’re all somewhere else, so it’s all on your phone.', says: (who, to, dead) => `${who}${dead ? ', from the trash' : ''}${to ? `, to ${to}` : ''}:` }
export const nopes = {
  charger: 'There’s only two of you. Go find a charger.', noname: 'You need a name. Any name. We’re not the bank.', taken: 'Somebody’s already called that. Is it you, on a new phone?', raccoon: 'That’s the raccoon’s name. He was here first.', oddname: 'That’s going to get confusing. Pick another name.',
  full: 'It’s full. Twenty-four’s the most.', crowd: 'There’s a crowd at the door already. Try again in a minute.', alone: 'You need at least one other person. A dog doesn’t count.', nocode: 'There’s no game called that. Look again.', slow: 'That’s a lot of wrong guesses. Wait ten minutes.',
  late: 'Too late. It moved on without you.', counted: 'Too late. The raccoon already counted.', yourself: 'Nice try. Not yourself.', yourside: 'Nice try. Not your own side.', nosave: 'You don’t get one. It’s up to the dead now.', theirs: 'Not your side, so not your call.', talk: 'Talk first. The Knife’s not going anywhere.', beg: 'Let them beg first.', onlyyou: 'Everybody else already said no. It’s you.', once: 'You only get one last thing.', alive: 'You have to be dead for that.', again: 'You picked them last time. Pick on somebody else.',
  host: 'Only the person who started it can do that.', hold: 'Everything’s on hold. Somebody has to tap “Keep going.”', fast: 'Slow down.', empty: 'Say something first.', magnet: 'Somebody already has that one.', finale: 'Pick a night that’s at least a day away and not a month away.', kicked: 'You’ve been taken off the list. No hard feelings.', gone: 'That game’s over and swept up.', nodoor: 'They didn’t open the door. Text one of them.', noclaim: 'They said that’s not you. Text one of them.', signedout: 'You’re playing on another phone now. This one’s out.', net: 'No signal. Trying again.', odd: 'That didn’t work. Try again.', early: 'Not yet.', nobody: 'That phone isn’t in this game.', fullmail: 'The mail’s full. All of it.',
  selfish: 'You can’t do yourself a favor.', nofavor: 'You’ve only got the one, and it’s gone.', notnow: 'Not right now.', noknife: 'Wait till somebody’s holding the Knife.', nomitt: 'It only works on somebody who could get cut.', twice: 'They’ve already got one of those.', dark: 'There’s nothing to look at yet. Wait for a count.', seesall: 'They’re dead. They can see everything already.',
  tape: 'You’ve got duct tape on. Not a word till somebody’s cut.', glued: 'Your magnet’s glued down. It’s not going anywhere.', pantry: 'They’re in the pantry. Give them a second.',
}

const howLong = (m) => { const h = Math.round(m / 30) / 2; return m < 55 ? `About ${m} minutes.` : m < 65 ? 'About an hour.' : m < 100 ? 'About an hour and a half, tops.' : m < 120 ? 'About an hour and three quarters.' : `About ${Math.floor(h)}${h % 1 ? ' and a half' : ''} hours.` }
export const lobby = {
  go: 'Point a camera at this.', type: (site) => `No camera? Open ${site} and type:`, inn: 'You’re in.', show: 'Somebody’s not in yet? Show them this.',
  alone: 'Just you so far. It’s a hard game to win alone. Also a hard one to lose.',
  waiting: (host) => `Waiting on ${host} to start.`,
  where: 'Are you all in one place?', yes: 'Yes', no: 'No', call: 'All on one call counts.',
  about: (n, m) => `${s(n, 'person', 'people')}${n >= 9 ? ', so there are sides' : ''}. ${howLong(m)}${n >= 13 ? ' It runs behind the rest of your day.' : ''}`,
  days: (n, when) => `${n} people on three sides. Somebody’s cut every day, and the last night’s ${when}. Everybody has to be there for that one.`,
  start: 'Start', startSub: 'All your names go in the trash.', send: 'Send the link', magnet: 'Tap your magnet to change it',
  stake: 'Loser has to', stakes: ['do the dishes', 'make the coffee', 'get up and get it', 'say something nice, out loud'], pride: 'Nothing. Just pride.',
  two: 'Just the two of you? Then the Knife’s already on the floor.',
}

// Somebody who isn't in the room with everybody else. Nobody else ever sees any of this.
export const room = {
  ask: 'Are you in the room with everybody? All on one call counts.', yes: 'Yes', no: 'No', isnt: 'not in the room',
  not: 'I’m not in the room with you', far: 'You’re not in the room, so your phone sends it instead of you saying it.', now: 'I’m in the room now', leave: 'I’m leaving, but I’m still playing',
}

// One person tells everybody this, once, in these words or their own. The rulebook starts with the same ones.
export const reading = [
  'Everybody’s name is in the trash. A raccoon pulls out three.',
  'Each of us secretly saves one of the three. You can’t save yourself.',
  'Whoever gets the most saves gets the Knife, and cuts one of the other two.',
  'So tell people “I got you.” That means you’re saving them. It doesn’t have to be true.',
  'If you get cut, you’re dead. The dead find out who lied, and they talk.',
  'Everybody’s got one favor to do. You can’t do yourself a favor.',
  'Get to the last two, and the dead pick who wins.',
  'So when you cut somebody, it’s smart to say “No hard feelings.”',
]
// Nine or more of you and there are sides, so there's one more line, straight after the one it's a bigger version of.
const SIDES_LINE = 'There’s nine or more of us, so the raccoon picks sides. Three sides are up, same thing: save a side that isn’t yours. The side that gets cut has to cut one of its own.'
export const readingFor = (n) => (n >= 9 ? [...reading.slice(0, 3), SIDES_LINE, ...reading.slice(3)] : reading)
export const read = {
  big: 'Tell everybody how this works.', done: 'Done. Pull three names', pass: 'Somebody else do it', pretend: 'They’re pretend, so they already know. This one’s for you.', fresh: (n) => `Tell ${list(n)} how this works.`,
  got: (n) => `${n}’s got the rules.`, small: (n) => (n >= 9 ? 'It’s nine lines. You’ll live.' : 'It’s eight lines. You’ll live.'), here: 'Can’t hear? Read it here.', rerun: (n) => `${list(n)} ${n.length > 1 ? 'haven’t' : 'hasn’t'} heard this yet. Act surprised.`, foryou: 'This one’s for you.',
  alone: { big: 'Here’s how this works.', ok: 'Okay' }, same: (n) => `${n}’s telling everybody else. This is yours.`,
}
// Notes. The one thing a phone's better at than a mouth: nobody else hears it.
// Two things can go in writing with one tap, and the game holds you to those. Anything else, you type.
export const notes = {
  chip: 'Notes', title: 'Notes', sub: 'Pass somebody a note. Nobody else sees it.', writing: 'Put it in writing:', got: 'I got you.', spare: 'I won’t cut you.',
  means: 'If it’s in writing, the dead can show everybody. If you said it out loud, it’s your word against theirs.', loudly: 'Or just say it. But then everybody hears.',
  to: (n) => `Write to ${n}`, dead: 'Write to the dead', all: 'Write to everybody', back: 'Say something back', far: (n) => `${n} isn’t in the room, so it’s got to be in writing.`, farYou: 'You’re not in the room, so it’s got to be in writing.', send: 'Send', sent: 'Sent.', none: 'Nothing yet.',
  taped: 'You’ve got duct tape on. Not a word till somebody’s cut.', deadRead: 'They can read this. You can’t read them.',
}

// What the clock at the top is counting down to. Long ones say a time of day (t) instead.
export const clock = (stage, whose, t) => { const on = !t ? ' in' : at(t) === t ? '' : ' at'; return { save: 'The raccoon counts' + on, after: 'More names' + on, end: 'The last two' + on, again: 'Again' + on, rest: 'The last night’s' }[stage] ?? `${whose}${/ has$/.test(whose) ? '' : ' got'}${t ? ' until' : ''}` }
// how long anybody gets to beg before the Knife can move
export const BEG = { fast: 'half a minute', finale: 'forty-five seconds', slow: 'two minutes', days: 'a while' }

const RULE = 'Whoever gets the most saves gets the Knife, and cuts one of the other two.'
export const save = {
  up: { big: 'You’re up. Get saved or get cut.', picked: 'The dead picked you.', small: (o, rule) => `It’s you, ${list(o, 'or')}.${rule ? ` ${RULE}` : ''}`, one: 'You save one too. Not yourself.' },
  not: { big: (u) => `Save one: ${list(u, 'or')}.`, picked: (n) => `The dead picked ${n}.`, small: RULE, one: 'Tell them anything you like. It’s free. You only get to save one.' },
  dead: 'You’re dead, and you still count.',
  back: { up: 'You might be coming back. Get saved.', big: (u) => `${list(u)} are dead. Save one.`, small: 'Whoever gets the most saves is alive again, gets the Knife, and cuts anybody.', raccoon: 'The raccoon’s in the wrong trash.', dead: 'And they know what you did.' },
  // the last two. The dead pick, and it's the same thing they've been doing all along: save one.
  last: {
    big: (u) => `${list(u, 'or')}. Pick who wins.`, small: 'Save one. Whoever gets the most saves wins the whole game. Then everybody sees who you picked.', tie: 'If you’re split down the middle, the Knife’s on the floor between them. And if they both grab it, you win. All of you.', alone: 'It’s just you. No pressure.',
    you: (o) => `It’s you or ${o}. The dead pick who wins.`, cut: (l) => (l.length ? `You cut ${list(l)}. No hard feelings?` : 'You didn’t cut any of them. Smart.'), who: 'They’re all still making up their minds.', one: 'You don’t get a say. You get to talk.', wait: (n) => (n.length === 0 ? 'They’ve all picked. They can still change their minds.' : n.length > 3 ? `Waiting on ${n.length} of them.` : `Waiting on ${list(n)}.`),
    // what's between the two of you. On the phone of one of the last two it's what they did, and on the phone of somebody dead it's what was done to them.
    did: (d) => { const l = [d.cut && { knife: 'You cut them.', floor: 'You left it on the floor, and they got cut.', handed: 'You gave the Knife to the raccoon, and he cut them.' }[d.cut], d.lied && `You lied to them in writing${d.lied > 1 ? `, ${times(d.lied)}` : ''}.`, d.saved && `You saved them ${times(d.saved)}.`].filter(Boolean); return l.length ? l.join(' ') : 'You never did a thing for them.' },
    done: (d) => { const l = [d.cut && { knife: 'Cut you.', floor: 'Left it on the floor, and you got cut.', handed: 'Gave the Knife to the raccoon, and he cut you.' }[d.cut], d.lied && `Lied to you in writing${d.lied > 1 ? `, ${times(d.lied)}` : ''}.`, d.saved && `Saved you ${times(d.saved)}.`].filter(Boolean); return l.length ? l.join(' ') : 'Never did a thing for you.' },
  },
  save: 'Save', done: 'Done. Act natural.', peek: 'Hold to see who you saved', // one a round, once you've saved somebody and you're waiting
  tips: { 2: 'Somebody wants proof? Save them right in front of them. Then change it.', 3: 'Ask all three who they’d cut. Then compare notes.', 4: 'Tap a name to pass them a note. If it’s in writing, the dead can prove it.' }, twice: (n) => (n ? `${n}’s save counts twice this round.` : 'Your save counts twice this round.'), glued: 'Your magnet’s glued down. Everybody can see it.', glue: 'Your magnet’s glued. Whoever you save, everybody sees, and it stays there.', saved: (n) => `You saved ${n}.`, change: 'Change it',
  waiting: (n) => (n.length === 0 ? 'Everybody’s in. You can still change your mind.' : n.length > 3 ? `Waiting on ${n.length} people.` : `Waiting on ${list(n)}.`), onyou: 'Everybody’s waiting on you.', lastcall: 'Everybody’s in. Last chance to beg.', nowait: 'They’re not waiting for you. Save somebody.', sigh: 'Most of you still haven’t saved anybody. The raccoon sighed, and gave you one more minute.',
}
const FEW = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const NUM = ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Six people', 'Seven people', 'Eight people', 'Nine people', 'Ten people']
export const count = { told: (n) => `${NUM[n] || n + ' people'} sent you “I got you.” Let’s see.`, big: 'The raccoon’s counting.', small: 'He uses his hands.', most: (n) => `${n} got the most saves, so ${n} gets the Knife.`, you: 'You got the most saves, so you get the Knife.', tie: (l) => `${l} tied, so the Knife’s on the floor.`, dead: 'You can see whose is whose. They can’t.', deadNear: 'You can see whose is whose. Don’t let them look.', coin: (n) => `${list(n)} tied, so the raccoon picked one.`, wins: (n) => `${n} got the most saves, so ${n} wins.`, winsYou: 'You got the most saves. You win.', each: (a, b) => `${a} saved ${b}.`, open: 'This one’s out in the open.', twice: (l) => `${l} counted twice.` }

// Your phone only knows what went through it. Whatever they said to your face is between you and them.
const said = (told, meant) => (!told ? 'Nobody put “I got you” in writing. Smart.' : meant === told ? (told === 1 ? 'One person sent you “I got you,” and meant it.' : `${told} people sent you “I got you,” and they all meant it. Check them for a fever.`) : `${told === 1 ? 'One person' : `${told} people`} sent you “I got you.” ${meant === 0 ? (told === 1 ? 'They didn’t mean it.' : 'None of them meant it.') : `${meant} meant it.`}`)
export const knife = {
  big: (o) => (o.length === 2 ? `Here’s the Knife. Cut ${list(o, 'or')}.` : o.length === 1 ? `Here’s the Knife. It’s ${o[0]}.` : 'Here’s the Knife. Cut anybody.'), backBig: 'You’re alive again. Pick who takes your place.', mitt: (n) => `${list(n)} ${n.length > 1 ? 'have' : 'has'} an oven mitt on.`,
  said, let: (t) => `They’ve got ${t} to talk their way out of it.`, ready: 'Whenever you’re ready.', drag: 'Drag the Knife through a name.', tapOne: 'Tap a name.', cut: (n) => `Cut ${n}`, sure: (n) => `Cut ${n}. For real.`, no: 'Wait',
  hand: 'I can’t. Give it to the raccoon.', handWarn: (n, nobody) => (nobody ? 'Then he picks. Any of the three. Could be you.' : `Then the dead pick who gets cut. Could be you.`), handYes: 'Give it to him',
}
// The other thing that can go in writing, for whoever's up. Free, like everything else anybody says.
export const deal = {
  spare: 'I won’t cut you.',
  // on your phone, while you're holding the Knife: what you put in writing to get here
  yours(d, name) { const to = Object.keys(d).map(name); return to.length ? [`You told ${list(to)} “I won’t cut you.”`, ...(to.length > 1 ? ['Somebody’s about to be disappointed.'] : [])] : [] },
  // on the phone of whoever it was promised to, once somebody's cut
  kept({ from, cut, name, me, how }) {
    const f = name(from)
    return cut === me ? (how === 'knife' ? `${f} told you “I won’t cut you.” ${f} cut you.` : `${f} told you “I won’t cut you.” Technically true. The raccoon did.`) : how === 'knife' ? `${f} told you “I won’t cut you,” and didn’t. Weird. Nice, but weird.` : null
  },
}
// The page about one person: only what your own phone has been told.
export const know = {
  title: (n) => `What you know about ${n}`, dead: (n) => `What ${n} really did`, nothing: 'Nothing yet. Either honest or careful.',
  got: (h) => `Told you “I got you.”${h ? ` ${h.said.length === 1 ? (h.meant ? 'Meant it.' : 'Didn’t mean it.') : `${NUM[h.said.length] || h.said.length + ' people'} did. ${h.meant === h.said.length ? 'They all meant it.' : `${FEW[h.meant] || h.meant} of them meant it.`}`}` : ''}`,
  spare: 'Told you “I won’t cut you.”', knife: (n) => `Had the Knife. Cut ${n}.`, handed: 'Had the Knife. Gave it to the raccoon.', unused: 'Had the Knife. Never used it.', chop: (n) => `Their side had the Knife. Tapped ${n}.`, grab: 'Grabbed the Knife off the floor.', leave: 'Left the Knife on the floor.', back: 'Came back from the dead.', proof: (n, you) => (you ? 'You told everybody that.' : `That’s from ${n}’s last words.`), more: 'All of it', round: (n) => `Round ${n}`,
}
export const risk = { big: (h, o) => (o.length === 1 ? `${h} has to cut you or ${o[0]}.` : `${h} has the Knife, and can cut anybody.`), ten: (t) => `You’ve got ${t} to talk your way out of it.`, now: (h) => `${h} can do it any second now.`, over: 'It’s over you.', overOther: (n) => `It’s over ${n}.`,
  mitt: (h, o) => `${h} has to cut ${o}. You’ve got an oven mitt on.`, mittSmall: 'Try not to look pleased.', bare: (h, o) => `${h} has to cut you. ${o}’s got an oven mitt on.`, bareSmall: 'Unless somebody finds you one too. Then they don’t count.' }
export const watch = { big: (h, o) => (o.length === 2 ? `${h} has to cut ${list(o, 'or')}.` : o.length === 1 ? `${h} has to cut ${o[0]}.` : `${h} has the Knife, and can cut anybody.`), ten: (t) => `They’ve got ${t} to talk their way out of it.`, small: 'You’re safe. Make it worse.', dead: 'You know what really happened. Tell them. Or lie.' }

// One favor each. Everybody can see whose is whose, and it only works on somebody else.
const yours = (x) => (x === 'you' ? 'your' : /^(Checks|Stripes|Dots)$/.test(x) ? `${x}’` : `${x}’s`), cap = (x) => x[0].toUpperCase() + x.slice(1)
export const favor = {
  law: 'You can’t do yourself a favor.', chip: 'Your favor', top: (n) => `${n} is up top. That’s your favor. It only works on somebody else.`, one: 'You get one a game. If you’re cut with it in your pocket, it’s gone.', who: 'Who for?', sure: 'Do it', wait: 'Not yet', gone: 'done', lost: 'took it to the trash',
  short: { mitt: 'Oven mitt', light: 'Flashlight', magnet: 'Second magnet', glue: 'Superglue', pantry: 'Pantry', butter: 'Butter', tape: 'Duct tape' },
  name: { mitt: 'The oven mitt', light: 'The flashlight', magnet: 'A second magnet', glue: 'The superglue', pantry: 'The pantry', butter: 'The butter', tape: 'The duct tape' },
  // what it does, on the phone of whoever's got it
  does: {
    mitt: 'Put it on somebody who’s up. They can’t be cut this round.',
    light: 'Hand it to somebody. They get to look at one round and see what everybody really did: who they saved, and who tapped what.',
    magnet: 'Give it to somebody. Their next save counts twice.',
    glue: 'Glue somebody’s magnet down. Everybody sees who they’re saving, and they can’t change it.',
    pantry: 'Send somebody into the pantry with whoever’s got the Knife. Twenty seconds, just the two of them.',
    butter: 'Butter the fingers of whoever’s got the Knife. They drop it, and it’s on the floor between the other two.',
    tape: 'Tape somebody’s mouth shut. Not a word out of them until somebody’s cut.',
  },
  when: { mitt: 'Any time before the cut.', light: 'Once there’s been a count.', magnet: 'Any time.', glue: 'Before the count.', pantry: 'Once somebody’s holding the Knife.', butter: 'Once somebody’s holding the Knife.', tape: 'Any time.' },
  small: { mitt: 'If both of them end up in one, mitts don’t count.', light: 'They can say whatever they like about it afterwards.', magnet: 'Works on the dead, too. They still save.', glue: 'It’s the only way anybody here can prove a thing.', pantry: 'Nobody else gets a word in, or a note.', butter: 'If those two both leave it, the one who dropped it is cut.', tape: 'Pointing’s fine. So’s crying.' },
  ask: { mitt: (n) => `Put the oven mitt on ${n}?`, light: (n) => `Hand ${n} the flashlight?`, magnet: (n) => `Give ${n} a second magnet?`, glue: (n) => `Glue ${yours(n)} magnet down?`, pantry: (n, h) => `Send ${n} into the pantry with ${h}?`, butter: (n) => `Butter ${yours(n)} fingers?`, tape: (n) => `Put duct tape on ${n}?` },
  // what everybody's phone says when somebody does one. by and to are names, or "You" and "you".
  did: (f, by, to, h) => ({ mitt: `${by} put the oven mitt on ${to}.`, light: `${by} handed ${to} the flashlight.`, magnet: `${by} gave ${to} a second magnet.`, glue: `${by} glued ${yours(to)} magnet down.`, pantry: h === by || (by === 'You' && h === 'you') ? `${by} took ${to} into the pantry.` : `${by} sent ${to} into the pantry${h ? ` with ${h}` : ''}.`, butter: `${by} buttered ${yours(to)} fingers.`, tape: `${by} put duct tape on ${to}.` })[f],
  then: (f, to) => ({ mitt: to === 'you' ? 'You can’t be cut this round.' : `${to} can’t be cut this round.`, light: to === 'you' ? 'Pick a round.' : `${to} gets to look at one round.`, magnet: `${cap(yours(to))} next save counts twice.`, glue: to === 'you' ? 'Everybody can see who you’re saving.' : `Everybody can see who ${to}’s saving.`, pantry: 'Twenty seconds, just the two of them.', butter: 'The Knife’s on the floor.', tape: to === 'you' ? 'Not a word out of you until somebody’s cut.' : `Not a word out of ${to} until somebody’s cut.` })[f],
  // the flashlight
  light: { big: 'You’ve got the flashlight.', small: 'Pick a round. You’ll see who everybody really saved, and who tapped what. Nobody else will.', keep: 'It keeps. Pick now, or wait for a better round.', round: (n, up, cut) => `Round ${n}: ${list(up)}.${cut ? ` ${cut} got cut.` : ''}`, title: (n) => `Round ${n}, by flashlight`, saw: (who, n) => `${who} looked at round ${n} with the flashlight.`, looking: (who, n) => (who === 'You' ? `You’re looking at round ${n}.` : `${who}’s looking at round ${n}.`), pick: 'Pick a round', saved: (a, b) => `${a} saved ${b}.`, hush: 'Say whatever you like about it. Just don’t show anybody.', again: 'What the flashlight showed you' },
  // the pantry
  pantry: { you: (o) => `You and ${o}. Twenty seconds. Go.`, them: (a, b) => `${a} and ${b} are in the pantry.`, small: 'Talk amongst yourselves.' },
  taped: 'You’ve got duct tape on.', tapedSmall: 'Not a word until somebody’s cut. Pointing’s fine.',
  dropped: (n) => `${n} dropped it.`, grave: (l) => `Still in somebody’s pocket: ${list(l)}.`, has: (n, f) => `${n}’s ${f}`,
}

// ---------- sides ----------
// Nine or more of you and the raccoon picks sides: three of them. Then it's the same thing one size up: three sides are up where three people were.
export const SIDE = { T0: 'Checks', T1: 'Stripes', T2: 'Dots' }
// (Object.hasOwn would do it, but an iPhone nobody's updated since 2022 hasn't got one.)
export const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k)
export const isT = (id) => has(SIDE, id)
const TRULE = 'The side with the most saves gets the Knife, and cuts one of the other two.'
const NUMBER = { 9: 'Nine', 10: 'Ten', 11: 'Eleven', 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen', 20: 'Twenty', 21: 'Twenty-one', 22: 'Twenty-two', 23: 'Twenty-three', 24: 'Twenty-four' }
export const sides = {
  deal: { big: (n) => `${NUMBER[n] || n} of you, so the raccoon picked sides.`, you: (t, w) => `You’re ${t}, with ${list(w)}.`, same: 'Same pattern, same side.', small: 'Three sides are up, the same way three people are. Save one that isn’t yours. The side that gets cut has to cut one of its own.', dead: 'You’re dead, so you’re not on anybody’s side. You still save one.', ok: 'Okay', chip: (t) => `Your side: ${t}` },
  save: { big: (o) => `Save a side: ${list(o, 'or')}.`, small: `Not your own. ${TRULE}`, dead: TRULE, one: 'A side that gets cut has to cut one of its own.', own: 'Your side. You can’t save it. Somebody else has to.', with: (w) => (w.length ? list(['You', ...w]) : 'Just you') },
  count: { you: 'Your side got the most saves, so you’ve got the Knife.', tieYou: (o) => `${list(['Your side', ...o])} tied, so the Knife’s on the floor.` },
  knife: {
    big: (o) => (o.length === 2 ? `Your side’s got the Knife. Cut ${list(o, 'or')}.` : o.length === 1 ? `Your side’s got the Knife. It’s ${o[0]}.` : 'Your side’s got the Knife.'),
    small: 'Most taps does it. If you’re split, the raccoon gets it, and then it could be you.', cut: (n) => `Cut ${n}`, tapped: (n) => (n === 'raccoon' ? 'You tapped the raccoon.' : `You tapped ${n}.`), of: (n, of) => `${n} of ${of} of you have tapped.`, change: 'You can change it until your side’s decided.', hand: 'Give it to the raccoon', by: (t) => `Your side’s got until ${t}.`,
  },
  risk: { big: (h, o) => `${h} has to cut you or ${o}.`, small: 'That’s your whole side. One of you would have to go.', mitt: (h, o) => `${h} has to cut ${o}. Your side’s got an oven mitt on.`, bare: (h, o) => `${h} has to cut you. ${o} has an oven mitt on.`, any: (h) => `${h} has the Knife, and it could be your side.`, tapped: (n, of) => `${n} of ${of} of them have tapped.` },
  cut: {
    knife: (b, c) => `${b} cut ${c}.`, floor: (c, you) => `${you ? 'You' : 'They'} both left it. ${c} is cut.`, raccoon: (c, chance) => (chance ? `The raccoon cut ${c}. He didn’t ask anybody.` : `The raccoon asked the dead. They said ${c}.`),
    split: (n) => { const v = Object.values(n || {}).sort((a, b) => b - a); return v.length ? `${v[0]} ${v[0] === 1 ? 'tap' : 'taps'} to ${v[1] || 'nothing'}.` : '' },
    then: (c) => `${c} has to cut one of its own.`, you: 'That’s your side. You have to cut one of your own.', mine: (b) => (b ? `${b} cut your side. One of you has to go.` : 'Your side got cut. One of you has to go.'), theirs: (b, c) => (b ? `${b} cut ${c}.` : `${c} got cut.`),
  },
  inner: { big: (n) => `${n} has to cut one of its own.`, small: (u, n) => `It’s ${list(u, 'or')}. That’s up to ${n}, and the dead.`, one: 'Not your side, so not your call. You can still make it worse.', waiting: (n) => (n ? `Waiting on ${n} of them.` : 'They’re all in.') },
  floor: {
    tieYou: (o) => `${list(['Your side', ...o])} tied. The Knife’s on the floor.`, dropYou: (n, o) => `${n} dropped the Knife. It’s on the floor between your side and ${o}.`, dropMe: (o) => `Your side dropped the Knife. It’s on the floor between ${o}.`,
    tap: 'Your side grabs it if more of you grab it than leave it.', tapShort: 'More grabs than leaves, and your side’s grabbed it.', tapped: (n, of) => `${n} of ${of} of you have tapped.`, third: 'If they both leave it, your side’s cut. So talk.',
    rules({ you, three, third, nobody }) {
      const B = you ? 'You both' : 'They both', O = you ? 'One of you' : 'One of them'
      if (three) return [['Only one side grabs it?', 'That side gets the Knife.'], ['Anything else?', nobody ? 'The raccoon gets it, and cuts whichever side he likes.' : 'The raccoon gets it, and the dead say which side’s cut.']]
      return [[`${B} leave it?`, `${you ? 'You’re' : 'They’re'} both safe, and ${third === 'you' ? 'your side’s' : `${third} is`} cut.`], [`${O} grabs it?`, 'That side gets the Knife.'], [`${B} grab it?`, nobody ? 'The raccoon gets it, and cuts any of the three.' : 'The raccoon gets it, and the dead say which side’s cut. Any of the three.']]
    },
    tag: (grab, n, of) => `${grab ? 'grabbed it' : 'left it'}, ${grab ? n : of - n} to ${grab ? of - n : n}`,
    gets: (n, you) => (you ? 'Your side gets the Knife.' : `${n} gets the Knife.`), safe: (c, you, me) => `${you ? 'You’re' : 'They’re'} both safe. ${me ? 'Your side’s' : `${c} is`} cut.`,
    result: { one: (g, l) => `${g} grabbed it. ${list(l)} left it.`, both: 'They both left it.', bothYou: 'You both left it.', all: 'They both grabbed it.', allYou: 'You both grabbed it.' },
  },
  raccoon: { split: (n) => `${n} couldn’t decide.`, you: (o) => `The raccoon’s got the Knife. It’s ${list(['your side', ...o], 'or')}.`, small: 'He’s asking the dead which side. Be nice to the dead.' },
  after: { again: 'Then it’s three sides again.', push: 'Eight left. No more sides.', pick: 'Pick anybody. If it’s their side that gets cut, they’re up.' },
  moved: (who, from, to) => `The raccoon made ${who} switch sides: ${from} to ${to}. A side needs three.`, movedYou: (to) => `The raccoon made you switch sides. You’re ${to} now.`,
  pushed: 'Eight left, so there aren’t any sides now. It’s everybody for themselves.',
  yours: 'your side', was: (n) => `was ${n}`, head: (n, mine) => (mine ? `${n}, your side` : n),
  got: 'With sides up, “I got you” means their side.',
  mitt: 'With three sides up, it goes on a side. Not your own.',
  tapsFor: (who, n) => `${who} tapped ${n === 'raccoon' ? 'the raccoon' : n}.`, grabbed: (who, g) => `${who} ${g ? 'grabbed it' : 'left it'}.`,
}

// The Knife on the floor. The same three lines at every size: a tie, the last two, and the whole game for two people.
export const floor = {
  tieYou: (o) => `${list(['You', ...o])} tied. The Knife’s on the floor.`, tie: (n) => `${list(n)} tied. The Knife’s on the floor.`,
  lastYou: (o) => `It’s you and ${o}. The Knife’s on the floor.`, last: (n) => `${list(n)} are the last two. The Knife’s on the floor.`, duel: 'The Knife’s on the floor between you.',
  rules({ kind, you, three, third, nobody }) {
    const B = you ? 'You both' : 'They both', O = you ? 'One of you' : 'One of them'
    if (three) return [[`Only one of ${you ? 'you' : 'them'} grabs it?`, 'That one gets the Knife.'], ['Anything else?', nobody ? 'The raccoon gets it, and cuts whoever he likes.' : 'The raccoon gets it, and the dead say who he cuts.']]
    const end = kind === 'last', duel = kind === 'duel'
    return [
      [`${B} leave it?`, end ? `${B} win.` : duel ? 'A point each.' : `${you ? 'You’re' : 'They’re'} both safe, and ${third === 'you' ? 'you’re' : `${third}’s`} cut.`],
      [`${O} grabs it?`, end ? 'That one wins.' : duel ? 'That one gets a point.' : 'That one gets the Knife.'],
      [`${B} grab it?`, end ? 'The dead win. All of them.' : duel ? 'The raccoon gets a point.' : nobody ? 'The raccoon gets it, and cuts any of the three.' : 'The raccoon gets it, and the dead say who’s cut. Any of the three.'],
    ]
  },
  drop: (n, o) => `${n} dropped the Knife. It’s on the floor between ${o}.`, dropYou: (n, o) => `${n} dropped the Knife. It’s on the floor between you and ${o}.`, dropMe: (o) => `You dropped the Knife. It’s on the floor between ${o}.`,
  talk: 'Talk. Promise anything. Then tap one, in secret.', wait: 'Talk first', grab: 'Grab it', leave: 'Leave it', done: 'Done. Look innocent.', waiting: (n) => `Waiting on ${list(n)}.`,
  third: 'If they both leave it, you’re cut. So talk.', dead: 'Make them both grab it.', deadWhy: (n) => (n === 1 ? 'If they do, you win. Just you. From the trash.' : `If they do, you win. All ${n} of you.`), record: (n, said, meant) => (said ? `${n} sent “I got you” ${times(said)} and meant it ${meant === 0 ? 'never' : times(meant)}.` : `${n} never put “I got you” in writing.`),
  first: (t) => (t ? `First to three. Loser has to ${t}. If the raccoon wins, you both do.` : 'First to three wins. The raccoon’s playing too.'), noTap: 'If you don’t tap, you left it.',
  result: { one: (g, l) => `${g} grabbed it. ${list(l)} left it.`, both: 'They both left it.', bothYou: 'You both left it.', all: 'They both grabbed it.', allYou: 'You both grabbed it.', three: (g) => (g.length === 3 ? 'All three grabbed it.' : g.length ? `${list(g)} both grabbed it.` : 'Nobody grabbed it.') },
}

export const raccoon = {
  dead: 'Who do I cut, boss?', deadSmall: 'The raccoon’s got the Knife, and he works for you. Most taps goes.', why: { handed: (n) => `${n} couldn’t do it.`, unused: (n) => `${n} never used it.`, tie: 'They both grabbed it.', three: (n) => (n === 0 ? 'Nobody grabbed it.' : n === 2 ? 'Two of them grabbed it.' : 'All three grabbed it.') },
  you: (o) => `The raccoon’s got the Knife. It’s ${list(['you', ...o], 'or')}.`, youAll: 'The raccoon’s got the Knife, and it could be anybody.', youSmall: 'He’s asking the dead who to cut. Be nice to the dead.', living: 'The raccoon’s got the Knife. He’s asking the dead.', livingSmall: (o) => (o.length === 3 ? `It’s ${list(o, 'or')}.` : 'It could be anybody.'), 
}

export const dead = {
  big: 'You’re dead. Now you know everything.', small: 'Pick one true thing. It goes on everybody’s phone. Those are your last words.', show: 'Show everybody', more: (n) => (n === 1 ? 'One more true thing' : `${n} more true things`), none: 'Say nothing. Spooky.', nothing: 'There’s nothing juicy to show. Everybody told the truth. Gross.', lied: 'Lied to you', liedOther: 'Lied', saved: 'Tried to save you', didnt: 'Didn’t save you', other: 'Also true', honest: 'Nobody lied in writing this round. Cowards.', feel: (n) => `Make ${n} feel it`, mine: 'About you',
  works: 'The raccoon works for you now.', pick: 'Who do you want up next?', pickSmall: 'The dead pick one. The raccoon pulls the other two out of the trash.', three: 'Three left. They’re all up next.', last: 'Two left. You pick who wins.', back: 'The raccoon’s about to get the wrong trash.', job: 'When he gets the Knife, you tell him who to cut. And at the end, you pick who wins.', first: 'You’re the first one here. It gets busier.', company: (n) => `In here with you: ${list(n)}.`,
  welcome: 'Welcome to the trash.', hush: 'Say whatever you like to them. Just don’t show anybody your phone.', nobody: 'Don’t show anybody this. You can say whatever you like.',
}
export const after = {
  cut: { knife: (b, c) => `${b} cut ${c}.`, floor: (c, you, me) => `${you ? 'You' : 'They'} both left it. ${me ? 'You’re' : `${c}’s`} cut.`, raccoon: (c, chance) => (chance ? `The raccoon cut ${c}. He didn’t ask anybody.` : `The raccoon asked the dead. They said ${c}.`) }, nhf: 'No hard feelings.',
  // what everybody’s last words come to, depending on what got shown. The last one’s for when nobody lied in writing. Maybe they did it to your face.
  explain: (n) => `${n}’s got some explaining to do.`, bow: (n) => `${n}’s actually nice.`, guilt: (who, n) => `${n} had ${who}’s back.`, what: (n) => `What did ${n} tell you?`,
  picking: (n) => `${n}’s picking one true thing to put on everybody’s phone.`, yell: 'We’re not done yelling', yelling: (n, me) => (me && !n.length ? 'You’re not done yelling.' : `${list(me ? ['You', ...n] : n)} ${me || n.length > 1 ? 'aren’t' : 'isn’t'} done yelling.`), words: (n) => `${n}’s last words:`, real: 'That’s real.', none: (n) => `${n} had no last words. Unlike ${n}.`, you: 'That’s you. Everybody can see it.', youNice: 'That’s you. Everybody thinks you’re nice now.', youGuilt: (n) => `${n} saved you. You cut ${n}.`, says: (n) => `${n} says:`, names: (t) => `Three more names ${at(t)}.`, next: (n) => (n.length === 1 ? `${n[0]}’s picking who’s up next. Be nice.` : 'The dead are picking who’s up next. Be nice to them.'), three: 'Three left. You’re all up next.', last: 'Two left. The dead pick who wins.', back: 'The raccoon’s digging in the wrong trash.',
  quiet: 'It’s gone quiet.', quietSmall: (t) => `A lot of people wandered off, so the last night’s sooner now: ${t}. If you can read this, be there.`,
  wander: (n) => `${n} wandered off. ${n}’s dead now. It happens.`, bye: (n) => `${n} had to go. Dead, but in a nice way.`,
}
export const late = { wandered: 'You wandered off. So you’re dead.', big: 'You’re late. So you’re dead.', small: 'It’s better here. You know what everybody really did, the raccoon works for you, and at the end you pick who wins.', ok: 'Fine', door: (n) => `${n}’s at the door. Let them in?`, yes: 'Let them in', no: 'Not them', waiting: 'You’re at the door. Somebody inside has to let you in.' }
// Two people on one phone, because somebody's battery died.
export const friend = {
  menu: 'Somebody’s phone died', big: 'Whose phone died?', small: 'They can play on yours. You’ll hand it back and forth, and nobody peeks.', give: (n) => `Give the phone to ${n}.`, giveSmall: 'And look at the ceiling.', im: (n) => `I’m ${n}`, never: 'Never mind', whose: 'Whose turn with the phone?',
  asking: (n) => `Asking the others if that’s really ${n}.`, ask: (a, n) => `${a} says ${n}’s phone died, so ${n}’s playing on ${a}’s. True?`, back: (n) => `${n}’s on their own phone again.`, nope: (n) => `Somebody said that’s not ${n}.`,
}
export const phone = { ask: (n) => `Somebody on a new phone says they’re ${n}. Is it?`, askYou: 'Somebody on another phone says they’re you. Is it you?', yes: 'That’s them', no: 'No', yesYou: 'Yes, move me there', noYou: 'No!', more: 'One more person has to say so.', waiting: 'Asking the others if it’s really you.', mine: 'Yes, that’s me' }
// Games that run behind the rest of the day, or for days.
export const slow = { cutBy: (t) => `Do it by ${t}, or the raccoon does.`, sooner: 'A night sooner', later: 'A night later', gone: 'While you were gone', missed: 'What you missed', strip: 'You missed some of it.', ok: 'Okay, I’m caught up', story: 'The story so far', empty: 'Nothing’s happened yet. Enjoy it.', tonight: 'It’s the last night. Everybody’s here until it’s over.' }
export const tap = {
  ask: 'Tap me when it’s my turn', why: 'You’re going to put your phone away and forget. Everybody does.', on: 'You’ll get a tap when it’s your turn.', off: 'Stop tapping me', test: 'Like this. No hard feelings.', busy: 'One second',
  no: 'This phone’s been told not to tap you. Change its mind in the settings for this site.', cant: 'This phone can’t tap you from here. Leave the page open instead.', inside: 'This page is open inside some other app, and it can’t tap you from in here. Open it in Safari or Chrome.',
  keep: 'Put it on your Home Screen', ios: ['Tap Share. If you can’t see it, it’s under the three dots.', 'Tap “Add to Home Screen.”', 'Open it from there. It’ll know who you are.'], iosWhy: 'An iPhone only lets it tap you if it’s on your Home Screen.', kept: 'It’s on there. Next to all the other things you never open.',
}
export const sound = { on: 'Turn the sound off', off: 'Turn the sound on' }
export const hold = { on: (n) => `${n} said hold on.`, nobody: 'Everybody left, so the raccoon waited.', go: 'Keep going', ask: 'Hold on, everybody' }

// How somebody got cut, and who won, in one line. N turns somebody into their name, or into "you".
export const cutLine = (r, me, name, N) => (r.how === 'floor' ? after.cut.floor(name(r.cut), r.tie.who.includes(me), r.cut === me) : r.how === 'raccoon' ? after.cut.raccoon(N(r.cut), r.chance) : after.cut.knife(N(r.by, true), N(r.cut)))
export function winLine(res, duel, N, me) {
  const first = res.who[0], n = first && N(first, true), one = (l) => (n === 'You' ? l.replace('You wins', 'You win') : l)
  if (res.how === 'both') return end.both(row(res.who, N, true))
  if (res.how === 'dead') return duel ? end.raccoon : me ? (res.who.includes(me) ? end.dead : end.notdead) : 'The dead win.'
  return res.how === 'nobody' ? end.nobody : one(res.how === 'alone' ? end.alone(n) : end.one(n))
}
export const end = {
  one: (n) => `${n} wins.`, nhf: 'No hard feelings.', dead: 'The dead win. That’s you.', notdead: 'The dead win. That’s not you.', losers: (n) => `${list(n)} are the only two people who lost.`, both: (l) => `${l} both win.`, bothSmall: 'They both left it. Who does that?', bothYou: 'You both left it. Nobody’s going to believe this.', alone: (n) => `${n} wins, because everybody else left.`, nobody: 'Everybody wandered off. The dead win.', raccoon: 'The raccoon wins.', oneSmall: (g, l) => `${g} grabbed it. ${l} left it.`, saved: (n, [a, b]) => `The dead saved ${n}, ${a} to ${b || 'nothing'}.`, bothGrab: 'They both grabbed it.',
  stakeOne: (l, t) => `${l} has to ${t}.`, stakeBoth: (t) => `Nobody has to ${t}. It just sits there.`, stakeRaccoon: (t) => `You both have to ${t}.`,
  liedTo: 'Told you “I got you” and didn’t:', neverLied: 'Everybody who sent you “I got you” meant it. That’s suspicious.', all: 'What everybody really did', again: 'Again', againMine: 'Waiting for the others', send: 'Send this to the group chat', sent: 'Copied. Paste it somewhere it’ll cause problems.', sweep: 'Games get swept up a week after they end. Nobody keeps anything.', againWait: (n) => `${s(n, 'person', 'people')} want another one.`,
  liar: (n, said, meant) => `Biggest liar: ${n}. Sent “I got you” ${times(said)}. Meant it ${meant ? times(meant) : 'never'}.`, honest: (n) => `Never lied in writing: ${list(n)}. Suspicious.`, quiet: (n) => `Never put “I got you” in writing: ${list(n)}. Smart.`, knife: (n, k) => `${list(n)} cut ${s(k, 'person', 'people')}${n.length > 1 ? ' each' : ''}.`, raccoonCut: (k) => `The raccoon cut ${s(k, 'person', 'people')}. He’d like a raise.`, boring: 'Hardly anybody lied in writing. What are you, lawyers?', loyal: (who, b, cut) => `${list(who)} saved ${b} every single time. ${cut ? `${b} cut ${who[0]}.` : who.length > 1 ? 'Must be nice.' : 'Nobody noticed.'}`, lied: (n, k) => `Lied to the most: ${n}. Heard “I got you” ${times(k)} from people who didn’t.`,
}

// One true thing, in words. N turns somebody into a name, or into "you" on their own phone.
export function fact(f, N) {
  const who = N(f.who, true)
  return (f.saved ? `${who} tried to save ${N(f.saved)}` : `${who} didn’t save anybody`) + (f.broke.length ? `, after telling ${row(f.broke, N)} “I got you.”` : '.')
}

// What happened, a line at a time, for somebody who wasn't looking.
export function story(e, N, when) {
  const n = (x) => N(x), c = (x) => N(x, true)
  switch (e.k) {
    case 'names': return isT(e.up[0]) ? 'Three sides were up.' : (e.side ? `${sides.cut.then(SIDE[e.side])} ` : '') + (e.pick ? `The dead picked ${n(e.pick)}. The raccoon pulled ${row(e.up.filter((x) => x !== e.pick), N)}.` : `The raccoon pulled ${row(e.up, N)}.`)
    case 'wrong': return `The raccoon got the wrong trash. ${row(e.up, N, true)} were in it.`
    case 'back': return `${c(e.who)} came back from the dead.`
    case 'tie': return `${row(e.who, N, true)} tied, and the Knife went on the floor.`
    case 'floor': return e.how === 'one' ? `${c(e.grab[0])} grabbed it.` : e.how === 'both' ? 'They both left it.' : e.grab.length > 1 ? 'More than one of them grabbed it.' : 'Nobody grabbed it.'
    case 'knife': return e.most ? `${c(e.who)} got the most saves, so ${n(e.who)} got the Knife.` : `${c(e.who)} got the Knife.`
    case 'handed': return `${c(e.who)} couldn’t do it, and gave the Knife to the raccoon.`
    case 'unused': return isT(e.who) ? `${c(e.who)} couldn’t decide, so the raccoon did.` : `${c(e.who)} never used the Knife, so the raccoon did.`
    case 'moved': return sides.moved(c(e.who), SIDE[e.from], SIDE[e.to])
    case 'push': return sides.pushed
    case 'cut': return e.how === 'knife' ? `${c(e.by)} cut ${n(e.who)}.` : e.how === 'floor' ? `So ${n(e.who)} got cut.` : e.chance ? `The raccoon cut ${n(e.who)}.` : `The dead told the raccoon to cut ${n(e.who)}.`
    case 'favor': return favor.did(e.f, c(e.who), n(e.to))
    case 'shine': return favor.light.saw(c(e.who), e.round)
    case 'words': return e.words.fact ? `Last words: ${fact(e.words, N)}` : 'No last words.'
    case 'last': return `${row(e.up, N, true)} were the last two.`
    case 'wander': return `${c(e.who)} wandered off, and died.`
    case 'bye': return `${c(e.who)} had to go, and died.`
    case 'late': return `${c(e.who)} came late, and dead.`
    case 'joined': return `${c(e.who)} got in just in time.`
    case 'phone': return `${c(e.who)} got a new phone.`
    case 'sooner': return `So many people wandered off that the last night’s sooner now${when ? `: ${when}` : ''}.`
    case 'over': return { one: `${c(e.who[0])} won.`, saved: `The dead picked ${n(e.who[0])}, and that was that.`, both: 'They both left it, and they both won.', dead: 'They both grabbed it. The dead won.', alone: `${c(e.who[0])} won, because everybody else left.`, nobody: 'Everybody wandered off. The dead won.' }[e.how]
  }
  return null
}

// What a tap on the shoulder says. Short, because it's on a lock screen, and never a secret.
export const push = {
  names: (up, others, when) => (up ? ['You’re up.', `It’s you, ${list(others, 'or')}. Get saved or get cut.`] : ['Save one.', `${list(others, 'or')}. ${when ? `The raccoon counts ${at(when)}.` : 'The raccoon’s waiting.'}`]),
  sides: (o, when) => ['Three sides are up.', `Save ${list(o, 'or')}. ${when ? `The raccoon counts ${at(when)}.` : 'The raccoon’s waiting.'}`],
  tcut: (line, mine) => (mine ? ['Your side got cut.', `${line} One of you has to go.`] : [line, 'They have to cut one of their own.']),
  tieT: (o, when, dropped) => ['The Knife’s on the floor.', `${dropped ? `${dropped} dropped it. It’s between your side and ${list(o)}` : `${list(['Your side', ...o])} tied`}. Grab it or leave it${when ? ` by ${when}` : ''}. Most taps.`], thirdT: (two) => ['The Knife’s on the floor.', `If ${list(two)} both leave it, your side’s cut.`],
  knifeT: (o, when, grabbed) => ['Your side’s got the Knife.', `${grabbed ? 'You grabbed it.' : 'You got the most saves.'} Cut ${list(o, 'or')}${when ? ` by ${when}` : ''}. Most taps.`],
  riskT: (h, o, grabbed) => [`${h} has the Knife.`, `${h} ${grabbed ? 'grabbed it.' : 'got the most saves.'} ${o.length === 1 ? `It’s your side or ${o[0]}. Beg.` : 'It could be your side. Beg.'}`],
  moved: (to) => ['The raccoon made you switch sides.', `You’re ${to} now. A side needs three.`],
  tonight: (up) => ['It’s the last night.', up ? 'It’s starting, and you’re up.' : 'It’s starting. Where are you?'],
  wrong: (up, others) => (up ? ['You might come back from the dead.', 'Get saved.'] : ['The raccoon got the wrong trash.', `${list(others, 'or')} might come back from the dead. Save one.`]),
  hurry: (when) => ['You haven’t saved anybody.', `The raccoon counts ${when ? at(when) : 'any second'}.`],
  hurryFloor: (o, when) => ['The Knife’s still on the floor.', `You and ${list(o)} have till ${when}. If you don’t tap anything, you left it.`],
  hurryKnife: (o, when) => ['You’ve still got the Knife.', `Cut ${o.length > 3 ? 'anybody' : list(o, 'or')} by ${when}, or the raccoon does it.`],
  tie: (o, when, dropped) => ['The Knife’s on the floor.', `${dropped ? `${dropped} dropped it. It’s between you and ${list(o)}` : `You and ${list(o)} tied`}. Grab it or leave it${when ? ` by ${when}` : ''}.`], third: (two) => ['The Knife’s on the floor.', `If ${list(two)} both leave it, you’re cut.`],
  knife: (o, when, grabbed) => ['You’ve got the Knife.', `${grabbed ? 'You grabbed it.' : 'You got the most saves.'} Cut ${o.length > 3 ? 'anybody' : list(o, 'or')}${when ? ` by ${when}` : ''}.`],
  risk: (h, o, grabbed) => [`${h}’s got the Knife.`, `${h} ${grabbed ? 'grabbed it.' : 'got the most saves.'} ${o.length === 1 ? `It’s you or ${o[0]}. Beg.` : o.length ? 'It could be you. Beg.' : 'It’s you.'}`],
  favor: (line, then) => [line, then], shine: (line) => [line, 'Ask them what they saw. They might even tell you.'],
  raccoon: (when) => ['Who do I cut, boss?', `The raccoon’s waiting on the dead.${when ? ` Tell him by ${when}.` : ''}`],
  back: (n, me) => (me ? ['You’re back from the dead.', 'You’ve got the Knife. Cut anybody.'] : [`${n}’s back from the dead.`, 'With the Knife.']),
  cut: (line, me) => (me ? ['You’re dead.', `${line} Now you know everything.`] : [line, 'No hard feelings.']),
  words: (by, f, me) => (me ? [`${by} just told everybody what you did.`, f] : [`${by}’s last words`, f]),
  last: (n, o, floor) => (o ? [`It’s you or ${o}.`, floor ? 'The Knife’s on the floor.' : 'The dead pick who wins.'] : [`${list(n)} are the last two.`, floor ? 'The Knife’s on the floor.' : 'Pick who wins.']),
  lastTie: (n) => ['It’s a tie.', `The Knife’s on the floor between ${list(n)}. If they both grab it, you win.`],
  over: (line) => ['It’s over.', line], sooner: (when) => ['It’s gone quiet.', `The last night’s sooner now: ${when}.`], soon: (when) => ['The last night’s soon.', `Be there: ${when}.`], late: ['You’re in.', 'You’re late, so you’re dead. It’s better here.'],
  mail: (n, t) => [n, t], note: (n) => [`${n} wrote you something.`, 'Don’t open it next to anybody.'], lid: (n, t) => [`${n} slid a note under the lid`, t],
  door: (n) => [`${n}’s at the door.`, 'Somebody has to let them in.'], claim: (n, me) => (me ? ['Is this you?', 'Somebody on another phone says they’re you.'] : [`Is this ${n}?`, 'Somebody on a new phone says so.']),
}
