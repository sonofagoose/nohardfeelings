// Nearly every word in the game, in one place. The screens, the notifications and the rulebook all say it this way. A few plain buttons ("Okay," "Send") are typed where they’re used.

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
export const nopes = {
  charger: 'There’s only two of you. Go find a charger.', noname: 'You need a name. Any name. We’re not the bank.', taken: 'Somebody’s already called that. Is it you, on a new phone?', raccoon: 'That’s the raccoon’s name. He was here first.', oddname: 'That’s going to get confusing. Pick another name.',
  full: 'It’s full. Twenty’s the most.', crowd: 'There’s a crowd at the door already. Try again in a minute.', alone: 'You need at least one other person. A dog doesn’t count.', nocode: 'There’s no game called that. Look again.', slow: 'That’s a lot of wrong guesses. Wait ten minutes.',
  late: 'Too late. It moved on without you.', counted: 'Too late. The raccoon already counted.', yourself: 'Nice try. Not yourself.', talk: 'Talk first. The Knife’s not going anywhere.', beg: 'Let them beg first.', onlyyou: 'Everybody else already said no. It’s you.', once: 'You only get one last thing.', alive: 'You have to be dead for that.', again: 'You picked them last time. Pick on somebody else.',
  host: 'Only the person who started it can do that.', hold: 'Everything’s on hold. Somebody has to tap “Keep going.”', fast: 'Slow down.', empty: 'Say something first.', magnet: 'Somebody already has that one.', finale: 'Pick a night that’s at least a day away and not a month away.', kicked: 'You’ve been taken off the list. No hard feelings.', gone: 'That game’s over and swept up.', nodoor: 'They didn’t open the door. Text one of them.', noclaim: 'They said that’s not you. Text one of them.', signedout: 'You’re playing on another phone now. This one’s out.', net: 'No signal. Trying again.', odd: 'That didn’t work. Try again.', early: 'Not yet.', nobody: 'That phone isn’t in this game.', fullmail: 'The mail’s full. All of it.',
}

const howLong = (m) => { const h = Math.round(m / 30) / 2; return m < 55 ? `About ${m} minutes.` : m < 65 ? 'About an hour.' : m < 100 ? 'About an hour and a half, tops.' : m < 120 ? 'About an hour and three quarters.' : `About ${Math.floor(h)}${h % 1 ? ' and a half' : ''} hours.` }
export const lobby = {
  go: 'Point a camera at this.', type: (site) => `No camera? Open ${site} and type:`, inn: 'You’re in.', show: 'Somebody’s not in yet? Show them this.',
  alone: 'Just you so far. It’s a hard game to win alone. Also a hard one to lose.',
  waiting: (host) => `Waiting on ${host} to start.`,
  where: 'Are you all in one place?', yes: 'Yes', no: 'No', call: 'All on one call counts.',
  about: (n, m) => `${s(n, 'person', 'people')}. ${howLong(m)}${n >= 13 ? ' It runs behind the rest of your day.' : ''}`,
  days: (n, when) => `${n} people. One round a day, and the last night’s ${when}. Everybody has to be there for that one.`,
  start: 'Start', startSub: 'All your names go in the trash.', send: 'Send the link', magnet: 'Tap your magnet to change it',
  stake: 'Loser has to', stakes: ['do the dishes', 'make the coffee', 'get up and get it', 'say something nice, out loud'], pride: 'Nothing. Just pride.',
  two: 'Just the two of you? Then the Knife’s already on the floor.',
}

// Somebody who isn't in the room with everybody else. Nobody else ever sees any of this.
export const room = {
  ask: 'Are you in the room with everybody? All on one call counts.', yes: 'Yes', no: 'No', isnt: 'not in the room',
  not: 'I’m not in the room with you', far: 'You’re not in the room, so your phone sends it instead of you saying it.', now: 'I’m in the room now', leave: 'I’m leaving, but I’m still playing',
}

// One person reads this out loud, once, while everybody else looks up. The rulebook starts with the same words.
export const reading = [
  'Everybody’s name is in the trash. A raccoon pulls out three.',
  'Each of us secretly saves one of the three. You can’t save yourself.',
  'Whoever gets the most saves gets the Knife, and cuts one of the other two.',
  'So tell people “I got you.” That means you’re saving them. It doesn’t have to be true.',
  'If you get cut, you’re dead. The dead find out who lied, and they talk.',
  'Get to the last two and you could win. That part gets weird.',
  'Now everybody say it: “No hard feelings.”',
]
export const read = {
  big: 'Read this out loud.', done: 'Done. Pull three names', pass: 'Somebody else read it', pretend: 'They’re pretend, so you can whisper.', fresh: (n) => `Read this to ${list(n)}.`,
  look: (n) => `Look at ${n}.`, small: (n) => `Phone down. ${n}’s going to read you something short.`, here: 'Can’t hear? Read it here.', rerun: (n) => `${list(n)} ${n.length > 1 ? 'haven’t' : 'hasn’t'} heard this yet. Act surprised.`, foryou: 'This one’s for you.',
  alone: { big: 'Here’s how this works.', ok: 'Okay' }, same: (n) => `${n}’s reading this out loud to everybody else. This is yours.`,
}
// In one room your phone hands you something and you say it. Anywhere else, it sends it.
export const say = {
  face: (n) => `Say it to ${n}’s face:`, find: (n) => `Go find ${n} and say it:`, dead: 'Say it to the dead:', findDead: 'Go find the dead and say it:', all: 'Say it to everybody:', other: 'Another one', text: (n) => `Text ${n} instead`, textDead: 'Text the dead instead',
  send: (n) => `Send it to ${n}`, sendDead: 'Send it to the dead', sendAll: 'Send it to everybody', too: (n) => `Text ${list(n)} too`, sent: 'Sent.', it: 'Say it', said: 'You said it.', loud: 'Read this out loud:',
}
// Something happens for the first time, and the newest dead person tells everybody what it means.
export const aloud = {
  tie: ({ who, third, nobody }) => (third
    ? [`${list(who)} tied, so the Knife’s on the floor between them.`, 'In a minute they each tap one, in secret: grab it, or leave it.', `If they both leave it, they’re both safe, and ${third}’s cut.`, 'If one of them grabs it, that one gets the Knife.', nobody ? 'If they both grab it, the raccoon gets it, and cuts any of the three.' : 'If they both grab it, the raccoon gets it, and the dead say who’s cut.', 'Until then they can promise each other anything.']
    : [`${list(who)} all tied, so the Knife’s on the floor.`, 'In a minute they each tap one, in secret: grab it, or leave it.', 'If only one of them grabs it, that one gets the Knife.', nobody ? 'Anything else, and the raccoon gets it, and cuts whoever he likes.' : 'Anything else, and the raccoon gets it, and the dead say who he cuts.']),
  back: (who) => ['The raccoon got the wrong trash.', `${list(who)} are in it, and they’re dead.`, 'Everybody saves one of them.', 'Whoever gets the most saves is alive again, gets the Knife, and cuts anybody who’s still alive.', 'And they know everything you did.'],
  last: (who) => [`It’s down to ${list(who)}. The Knife’s on the floor.`, 'If they both leave it, they both win.', 'If one of them grabs it, that one wins.', 'If they both grab it, the dead win. All of us.', 'So say whatever you want to them.'],
}

// What the clock at the top is counting down to. Long ones say a time of day (t) instead.
export const clock = (stage, whose, t) => { const on = !t ? ' in' : at(t) === t ? '' : ' at'; return { save: 'The raccoon counts' + on, after: 'More names' + on, end: 'The last two' + on, again: 'Again' + on, rest: 'The last night’s' }[stage] ?? `${whose} got${t ? ' until' : ''}` }
// how long anybody gets to beg before the Knife can move
export const BEG = { fast: 'ten seconds', finale: 'fifteen seconds', slow: 'two minutes', days: 'a while' }

const RULE = 'Whoever gets the most saves gets the Knife, and cuts one of the other two.'
export const save = {
  up: { big: 'You’re up. Get saved or get cut.', picked: 'The dead picked you.', small: (o) => `It’s you, ${list(o, 'or')}. ${RULE}`, one: 'You save one too. Not yourself.', hide: 'Hide your phone.', wave: 'Wave, so they know who you are.' },
  not: { big: (u) => `Save one: ${list(u, 'or')}.`, picked: (n) => `The dead picked ${n}.`, small: RULE, one: 'Tell them anything you like. It’s free. You only get to save one.' },
  dead: 'You’re dead, and you still count.',
  back: { up: 'You might be coming back. Get saved.', big: (u) => `${list(u)} are dead. Save one.`, small: 'Whoever gets the most saves is alive again, gets the Knife, and cuts anybody.', raccoon: 'The raccoon’s in the wrong trash.', dead: 'And they know what you did.' },
  save: 'Save', beg: 'Beg somebody', done: 'Done. Act natural.', peek: 'Hold to see who you saved', // one a round, once you've saved somebody and you're waiting
  tips: { 2: 'Somebody wants proof? Save them right in front of them. Then change it.', 3: 'Ask all three who they’d cut. Then compare notes.', 4: 'Tap “Everybody,” then a name. It remembers what they told you.' }, loudly: 'You can just say it, too. But then everybody hears.', saved: (n) => `You saved ${n}.`, change: 'Change it', means: '“I got you” means “I’m saving you.” Nobody checks. Until somebody’s dead.',
  waiting: (n) => (n.length === 0 ? 'Everybody’s in. You can still change your mind.' : n.length > 3 ? `Waiting on ${n.length} people.` : `Waiting on ${list(n)}.`), onyou: 'Everybody’s waiting on you.', lastcall: 'Everybody’s in. Last chance to beg.', nowait: 'They’re not waiting for you. Save somebody.', sigh: 'Most of you still haven’t saved anybody. The raccoon sighed, and gave you one more minute.',
}
const FEW = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const NUM = ['Nobody', 'One person', 'Two people', 'Three people', 'Four people', 'Five people', 'Six people', 'Seven people', 'Eight people', 'Nine people', 'Ten people']
export const count = { told: (n) => `${NUM[n] || n + ' people'} told you “I got you.” ${n ? 'Let’s see.' : 'So this should be quick.'}`, big: 'The raccoon’s counting.', small: 'He uses his hands.', most: (n) => `${n} got the most saves, so ${n} gets the Knife.`, you: 'You got the most saves, so you get the Knife.', tie: (l) => `${l} tied, so the Knife’s on the floor.`, dead: 'You can see whose is whose. They can’t.', deadNear: 'You can see whose is whose. Don’t let them look.', coin: (n) => `${list(n)} tied, so the raccoon picked one.` }

const said = (told, meant) => (!told ? 'Nobody told you “I got you.” At least they’re honest.' : meant === told ? (told === 1 ? 'One person told you “I got you,” and meant it.' : `${told} people told you “I got you,” and they all meant it. Check them for a fever.`) : `${told === 1 ? 'One person' : `${told} people`} told you “I got you.” ${meant === 0 ? (told === 1 ? 'They didn’t mean it.' : 'None of them meant it.') : `${meant} meant it.`}`)
export const knife = {
  big: (o) => (o.length === 2 ? `Here’s the Knife. Cut ${list(o, 'or')}.` : 'Here’s the Knife. Cut anybody.'), backBig: 'You’re alive again. Pick who takes your place.',
  said, let: (o, t, near) => `${o.length === 2 ? `${list(o)} get` : 'They get'} ${t} to beg.${near ? ' Listen.' : ''}`, ready: 'Whenever you’re ready.', drag: 'Drag the Knife through a name.', tapOne: 'Tap a name.', cut: (n) => `Cut ${n}`, sure: (n) => `Cut ${n}. For real.`, no: 'Wait',
  hand: 'I can’t. Give it to the raccoon.', handWarn: (n, nobody) => (nobody ? 'Then he picks. Any of the three. Could be you.' : `Then the dead pick who gets cut. Could be you.`), handYes: 'Give it to him', now: (n) => `Look at ${n}. Say it.`,
}
// Whoever's up can say who they'd cut. Free, like everything else anybody says.
export const deal = {
  open: 'Make a deal', who: 'Who with?', spare: 'I won’t cut you.', cut: (n) => `I’ll cut ${n}.`, ask: 'If you get the Knife, who are you cutting?', askSub: 'Ask who they’d cut',
  means: 'Deals are free too. Make the same one with everybody, or a different one with everybody. Nothing makes you keep it.', what: (n) => `Tell ${n}:`,
  // on your phone, while you're holding the Knife: everything you promised to get here
  yours(d, name) {
    const g = {}; for (const [to, x] of Object.entries(d)) (g[x] ||= []).push(name(to))
    const out = Object.entries(g).map(([x, to]) => (x === 'spare' ? `You told ${list(to)} “I won’t cut you.”` : `You told ${list(to)} you’d cut ${name(x)}.`)), cuts = Object.keys(g).filter((x) => x !== 'spare')
    if (cuts.length > 1 || cuts.some((x) => d[x] === 'spare') || (g.spare || []).length > 1) out.push('Somebody’s about to be disappointed.')
    return out
  },
  // on the phone of whoever it was promised to, once somebody's cut
  kept({ from, promise, cut, name, me, how }) {
    const f = name(from)
    if (promise === 'spare') return cut === me ? (how === 'knife' ? `${f} told you “I won’t cut you.” ${f} cut you.` : `${f} told you “I won’t cut you.” Technically true. The raccoon did.`) : how === 'knife' ? `${f} told you “I won’t cut you,” and didn’t. Weird. Nice, but weird.` : null
    if (how !== 'knife') return null
    return promise === cut ? `${f} told you they’d cut ${name(cut)}, and did. Frame it.` : `${f} told you they’d cut ${name(promise)}. They cut ${cut === me ? 'you' : name(cut)}.`
  },
}
// The page about one person: only what your own phone has been told.
export const know = {
  title: (n) => `What you know about ${n}`, dead: (n) => `What ${n} really did`, nothing: 'Nothing yet. Either honest or careful.',
  got: (h) => `Told you “I got you.”${h ? ` ${h.said.length === 1 ? (h.meant ? 'Meant it.' : 'Didn’t mean it.') : `${NUM[h.said.length] || h.said.length + ' people'} did. ${h.meant === h.said.length ? 'They all meant it.' : `${FEW[h.meant] || h.meant} of them meant it.`}`}` : ''}`,
  spare: 'Told you “I won’t cut you.”', cut: (n) => `Told you they’d cut ${n}.`, knife: (n) => `Had the Knife. Cut ${n}.`, handed: 'Had the Knife. Gave it to the raccoon.', unused: 'Had the Knife. Never used it.', grab: 'Grabbed the Knife off the floor.', leave: 'Left the Knife on the floor.', back: 'Came back from the dead.', proof: (n, you) => (you ? 'You told everybody that.' : `That’s from ${n}’s last words.`), more: 'All of it', round: (n) => `Round ${n}`,
}
export const risk = { big: (h, o) => (o.length === 1 ? `${h} has to cut you or ${o[0]}. Beg.` : `${h} has the Knife, and can cut anybody. Beg.`), ten: (t) => `You’ve got ${t}.`, now: (h) => `${h} can do it any second now.`, over: 'It’s over you.', overOther: (n) => `It’s over ${n}.`, nice: 'Try being nice', beg: 'Try begging' }
export const watch = { big: (h, o) => (o.length === 2 ? `${h} has to cut ${list(o, 'or')}.` : `${h} has the Knife, and can cut anybody.`), ten: (o, t, near) => `${o.length <= 3 ? `${list(o)} get` : 'Everybody gets'} ${t} to beg.${near ? ' Look at them.' : ''}`, small: 'You’re safe. Make it worse.', dead: 'You know what really happened. Tell them. Or lie.' }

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
  talk: 'Talk. Promise anything. Then tap one, in secret.', wait: 'Talk first', grab: 'Grab it', leave: 'Leave it', done: 'Done. Look innocent.', waiting: (n) => `Waiting on ${list(n)}.`,
  third: 'If they both leave it, you’re cut. So talk.', dead: 'Make them both grab it.', deadWhy: (n) => (n === 1 ? 'If they do, you win. Just you. From the trash.' : `If they do, you win. All ${n} of you.`), record: (n, said, meant) => (said ? `${n} said “I got you” ${times(said)} and meant it ${meant === 0 ? 'never' : times(meant)}.` : `${n} never told anybody “I got you.”`),
  first: (t) => (t ? `First to three. Loser has to ${t}. If the raccoon wins, you both do.` : 'First to three wins. The raccoon’s playing too.'), noTap: 'If you don’t tap, you left it.',
  result: { one: (g, l) => `${g} grabbed it. ${list(l)} left it.`, both: 'They both left it.', bothYou: 'You both left it.', all: 'They both grabbed it.', allYou: 'You both grabbed it.', three: (g) => (g.length === 3 ? 'All three grabbed it.' : g.length ? `${list(g)} both grabbed it.` : 'Nobody grabbed it.') },
}

export const raccoon = {
  dead: 'Who do I cut, boss?', deadSmall: 'The raccoon’s got the Knife, and he works for you. Most taps goes.', why: { handed: (n) => `${n} couldn’t do it.`, unused: (n) => `${n} never used it.`, tie: 'They both grabbed it.', three: (n) => (n === 0 ? 'Nobody grabbed it.' : n === 2 ? 'Two of them grabbed it.' : 'All three grabbed it.') },
  you: (o) => `The raccoon’s got the Knife. It’s you, ${list(o, 'or')}.`, youAll: 'The raccoon’s got the Knife, and it could be anybody.', youSmall: 'He’s asking the dead who to cut. Be nice to the dead.', living: 'The raccoon’s got the Knife. He’s asking the dead.', livingSmall: (o) => (o.length === 3 ? `It’s ${list(o, 'or')}.` : 'It could be anybody.'), 
}

export const dead = {
  big: 'You’re dead. Now you know everything.', small: 'Pick one true thing. It goes on everybody’s phone. Those are your last words.', show: 'Show everybody', more: (n) => (n === 1 ? 'One more true thing' : `${n} more true things`), none: 'Say nothing. Spooky.', nothing: 'There’s nothing juicy to show. Everybody told the truth. Gross.', lied: 'Lied to you', liedOther: 'Lied', saved: 'Tried to save you', other: 'Also true', feel: (n) => `Make ${n} feel it`, mine: 'About you',
  works: 'The raccoon works for you now.', pick: 'Who do you want up next?', pickSmall: 'The dead pick one. The raccoon pulls the other two out of the trash.', three: 'Three left. They’re all up next.', last: 'Two left. The Knife’s going on the floor.', back: 'The raccoon’s about to get the wrong trash.', job: 'When he gets the Knife, you tell him who to cut. And if the last two both grab it at the end, you win. All of you.', first: 'You’re the first one here. It gets busier.', company: (n) => `In here with you: ${list(n)}.`,
  welcome: 'Welcome to the trash.', hush: 'Say whatever you like to them. Just don’t show anybody your phone.', nobody: 'Don’t show anybody this. You can say whatever you like.', loud: 'Read it out loud.', said: 'I said it', sit: 'You’re the first one dead, so you pick the spot. That’s where the dead sit now.', sitWith: (n) => `Go sit with ${list(n)}. You all know the same things now, so talk.`, up: 'Get up. Those seats are for dead people.',
}
export const after = {
  cut: { knife: (b, c) => `${b} cut ${c}.`, floor: (c, you, me) => `${you ? 'You' : 'They'} both left it. ${me ? 'You’re' : `${c}’s`} cut.`, raccoon: (c, chance) => (chance ? `The raccoon cut ${c}. He didn’t ask anybody.` : `The raccoon asked the dead. They said ${c}.`) }, nhf: 'No hard feelings.',
  look: (n) => `Look at ${n}.`, lookWords: 'Last words.', lookExplain: (n) => `${n}’s got some explaining to do.`, lookBow: (n) => `${n}’s actually nice.`, lookGuilt: (who, n) => `${n} was on ${who}’s side.`, picking: (n) => `${n}’s picking one true thing to put on everybody’s phone.`, yell: 'We’re not done yelling', yelling: (n, me) => (me && !n.length ? 'You’re not done yelling.' : `${list(me ? ['You', ...n] : n)} ${me || n.length > 1 ? 'aren’t' : 'isn’t'} done yelling.`), words: (n) => `${n}’s last words:`, real: 'That’s real.', none: (n) => `${n} had no last words. Unlike ${n}.`, you: 'That’s you. Everybody can see it.', youNice: 'That’s you. Everybody thinks you’re nice now.', youGuilt: (n) => `${n} saved you. You cut ${n}.`, says: (n) => `${n} says:`, names: (t) => `Three more names ${at(t)}.`, next: (n) => (n.length === 1 ? `${n[0]}’s picking who’s up next. Be nice.` : 'The dead are picking who’s up next. Be nice to them.'), three: 'Three left. You’re all up next.', last: 'Two left. The Knife’s going on the floor.', back: 'The raccoon’s digging in the wrong trash.',
  quiet: 'It’s gone quiet.', quietSmall: (t) => `A lot of people wandered off, so the last night’s sooner now: ${t}. If you can read this, be there.`,
  wander: (n) => `${n} wandered off. ${n}’s dead now. It happens.`, bye: (n) => `${n} had to go. Dead, but in a nice way.`,
}
export const late = { wandered: 'You wandered off. So you’re dead.', big: 'You’re late. So you’re dead.', small: 'It’s better here. You know what everybody really did, the dead pick who’s up, and the raccoon works for you.', ok: 'Fine', door: (n) => `${n}’s at the door. Let them in?`, yes: 'Let them in', no: 'Not them', waiting: 'You’re at the door. Somebody inside has to let you in.' }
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
  one: (n) => `${n} wins.`, nhf: 'No hard feelings.', everybody: 'Everybody say it: “No hard feelings.”', dead: 'The dead win. That’s you.', notdead: 'The dead win. That’s not you.', losers: (n) => `${list(n)} are the only two people who lost.`, both: (l) => `${l} both win.`, bothSmall: 'They both left it. Who does that?', bothYou: 'You both left it. Nobody’s going to believe this.', alone: (n) => `${n} wins, because everybody else left.`, nobody: 'Everybody wandered off. The dead win.', raccoon: 'The raccoon wins.', oneSmall: (g, l) => `${g} grabbed it. ${l} left it.`, bothGrab: 'They both grabbed it.',
  stakeOne: (l, t) => `${l} has to ${t}.`, stakeBoth: (t) => `Nobody has to ${t}. It just sits there.`, stakeRaccoon: (t) => `You both have to ${t}.`,
  liedTo: 'Told you “I got you” and didn’t:', neverLied: 'Everybody who told you “I got you” meant it. That’s suspicious.', all: 'What everybody really did', again: 'Again', againMine: 'Waiting for the others', send: 'Send this to the group chat', sent: 'Copied. Paste it somewhere it’ll cause problems.', sweep: 'Games get swept up a week after they end. Nobody keeps anything.', againWait: (n) => `${s(n, 'person', 'people')} want another one.`,
  liar: (n, said, meant) => `Biggest liar: ${n}. Said “I got you” ${times(said)}. Meant it ${meant ? times(meant) : 'never'}.`, honest: (n) => `Never lied once: ${list(n)}. Suspicious.`, quiet: (n) => `Never said “I got you” to anybody: ${list(n)}. Rude.`, knife: (n, k) => `${list(n)} cut ${s(k, 'person', 'people')}${n.length > 1 ? ' each' : ''}.`, nice: (n, k) => `${n} said ${s(k, 'nice thing')}. All of them to somebody holding a Knife.`, raccoonCut: (k) => `The raccoon cut ${s(k, 'person', 'people')}. He’d like a raise.`, boring: 'Hardly anybody lied. What are you, nice?', loyal: (who, b, cut) => `${list(who)} saved ${b} every single time. ${cut ? `${b} cut ${who[0]}.` : who.length > 1 ? 'Must be nice.' : 'Nobody noticed.'}`, lied: (n, k) => `Lied to the most: ${n}. Heard “I got you” ${times(k)} from people who didn’t.`,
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
    case 'names': return e.pick ? `The dead picked ${n(e.pick)}. The raccoon pulled ${row(e.up.filter((x) => x !== e.pick), N)}.` : `The raccoon pulled ${row(e.up, N)}.`
    case 'wrong': return `The raccoon got the wrong trash. ${row(e.up, N, true)} were in it.`
    case 'back': return `${c(e.who)} came back from the dead.`
    case 'tie': return `${row(e.who, N, true)} tied, and the Knife went on the floor.`
    case 'floor': return e.how === 'one' ? `${c(e.grab[0])} grabbed it.` : e.how === 'both' ? 'They both left it.' : e.grab.length > 1 ? 'More than one of them grabbed it.' : 'Nobody grabbed it.'
    case 'knife': return e.most ? `${c(e.who)} got the most saves, so ${n(e.who)} got the Knife.` : `${c(e.who)} got the Knife.`
    case 'handed': return `${c(e.who)} couldn’t do it, and gave the Knife to the raccoon.`
    case 'unused': return `${c(e.who)} never used the Knife, so the raccoon did.`
    case 'cut': return e.how === 'knife' ? `${c(e.by)} cut ${n(e.who)}.` : e.how === 'floor' ? `So ${n(e.who)} got cut.` : e.chance ? `The raccoon cut ${n(e.who)}.` : `The dead told the raccoon to cut ${n(e.who)}.`
    case 'words': return e.words.fact ? `Last words: ${fact(e.words, N)}` : 'No last words.'
    case 'last': return `${row(e.up, N, true)} were the last two.`
    case 'wander': return `${c(e.who)} wandered off, and died.`
    case 'bye': return `${c(e.who)} had to go, and died.`
    case 'late': return `${c(e.who)} came late, and dead.`
    case 'joined': return `${c(e.who)} got in just in time.`
    case 'phone': return `${c(e.who)} got a new phone.`
    case 'sooner': return `So many people wandered off that the last night’s sooner now${when ? `: ${when}` : ''}.`
    case 'over': return { one: `${c(e.who[0])} won.`, both: 'They both left it, and they both won.', dead: 'They both grabbed it. The dead won.', alone: `${c(e.who[0])} won, because everybody else left.`, nobody: 'Everybody wandered off. The dead won.' }[e.how]
  }
  return null
}

// What a tap on the shoulder says. Short, because it's on a lock screen, and never a secret.
export const push = {
  names: (up, others, when) => (up ? ['You’re up.', `It’s you, ${list(others, 'or')}. Get saved or get cut.`] : ['Save one.', `${list(others, 'or')}. ${when ? `The raccoon counts ${at(when)}.` : 'The raccoon’s waiting.'}`]),
  tonight: (up) => ['It’s the last night.', up ? 'It’s starting, and you’re up.' : 'It’s starting. Where are you?'],
  wrong: (up, others) => (up ? ['You might come back from the dead.', 'Get saved.'] : ['The raccoon got the wrong trash.', `${list(others, 'or')} might come back from the dead. Save one.`]),
  hurry: (when) => ['You haven’t saved anybody.', `The raccoon counts ${when ? at(when) : 'any second'}.`],
  hurryFloor: (o, when) => ['The Knife’s still on the floor.', `You and ${list(o)} have till ${when}. If you don’t tap anything, you left it.`],
  hurryKnife: (o, when) => ['You’ve still got the Knife.', `Cut ${o.length > 3 ? 'anybody' : list(o, 'or')} by ${when}, or the raccoon does it.`],
  tie: (o, when) => ['The Knife’s on the floor.', `You and ${list(o)} tied. Grab it or leave it${when ? ` by ${when}` : ''}.`], third: (two) => ['The Knife’s on the floor.', `If ${list(two)} both leave it, you’re cut.`],
  knife: (o, when, grabbed) => ['You’ve got the Knife.', `${grabbed ? 'You grabbed it.' : 'You got the most saves.'} Cut ${o.length > 3 ? 'anybody' : list(o, 'or')}${when ? ` by ${when}` : ''}.`],
  risk: (h, o, grabbed) => [`${h}’s got the Knife.`, `${h} ${grabbed ? 'grabbed it.' : 'got the most saves.'} ${o.length === 1 ? `It’s you or ${o[0]}. Beg.` : 'It could be you. Beg.'}`],
  raccoon: (when) => ['Who do I cut, boss?', `The raccoon’s waiting on the dead.${when ? ` Tell him by ${when}.` : ''}`],
  back: (n, me) => (me ? ['You’re back from the dead.', 'You’ve got the Knife. Cut anybody.'] : [`${n}’s back from the dead.`, 'With the Knife.']),
  cut: (line, me) => (me ? ['You’re dead.', `${line} Now you know everything.`] : [line, 'No hard feelings.']),
  words: (by, f, me) => (me ? [`${by} just told everybody what you did.`, f] : [`${by}’s last words`, f]),
  last: (n, o) => (o ? [`It’s you and ${o}.`, 'The Knife’s on the floor.'] : [`${list(n)} are the last two.`, 'The Knife’s on the floor.']),
  over: (line) => ['It’s over.', line], sooner: (when) => ['It’s gone quiet.', `The last night’s sooner now: ${when}.`], soon: (when) => ['The last night’s soon.', `Be there: ${when}.`], late: ['You’re in.', 'You’re late, so you’re dead. It’s better here.'],
  mail: (n, t) => [n, t], note: (n) => [`${n} wrote you something.`, 'Don’t open it next to anybody.'], lid: (n, t) => [`${n} slid a note under the lid`, t],
  door: (n) => [`${n}’s at the door.`, 'Somebody has to let them in.'], claim: (n, me) => (me ? ['Is this you?', 'Somebody on another phone says they’re you.'] : [`Is this ${n}?`, 'Somebody on a new phone says so.']),
}

// ---------- the piles of ready-made lines ----------
// All of them work out loud and in a message. {h} has the Knife. {a} and {b} are whoever else is in trouble.
export const PILE = {
  got: ['Like a seatbelt.', 'Look at this face.', 'I swear on my good pan.', 'On my mother. Not mine. A mother.', 'I’d save you twice if the raccoon let me.', 'Tell your family.', 'Basically. Emotionally.', 'I’ve never been this sure, and I’ve been wrong a lot.', 'I would never lie to you on a weekday.', 'Consider yourself saved. Consider lunch.', 'I swear on the last slice.', 'It was always you. Who else. Them?', 'I wrote it on my hand.', 'If I’m lying, may my socks be wet.', 'Don’t check.', 'Like a cold.', 'Put it in writing. This is the writing.', 'Don’t tell the other two I got them.', 'Cross my heart and hope somebody else dies.', 'No further questions.', 'So hard. It’s weird how hard.', 'My dentist can confirm.', 'I already told the raccoon.', 'Go relax. Have a bath.', 'Like gum got a shoe.', 'I’d put it on a mug.', 'I’m basically your lawyer.', 'You can stop sweating on the furniture.', 'I looked at the other two and laughed.', 'And I want nothing for it. Yet.', 'Ask anybody. Actually, don’t ask anybody.', 'I’d get it tattooed. Small. Somewhere private.', 'With both hands. Look, both hands.', 'I practiced saying this and it still sounds fake, but I do.', 'Like a dad got a guy.', 'It’s done. I tapped it. You heard the tap.', 'One hundred percent. A hundred and four.', 'Forever. Or until about ten minutes from now.', 'If this were a boat, you’d be in it.', 'I’d never do this to you. That’s how you know.', 'If you get the Knife, that was me. Remember that.', 'Nobody else does. I asked around.', 'Act surprised when it comes out.', 'When I’m up, remember this. Remember my name. You know my name.'],
  plea: ['Save me. I have a houseplant that only knows me.', 'Save me and I’ll name a sandwich after you.', 'Save me. The other two clap when the plane lands.', 'Save me. I can’t die. I have leftovers.', 'Save me and I’ll help you move. Stairs and everything.', 'Save me. I already told my mom I was winning.', 'Save me. I’m too pretty to be a cautionary tale.', 'Save me and I’ll laugh at your jokes until Thursday.', 'Save me. I’ve got a coupon that expires Friday.', 'Save me or explain it to my cat.', 'Save me. I’d be no use dead. I’m barely any use now.', 'I’m not begging. (I’m begging.)', 'Save me and I’ll tell you what they said about your haircut.', 'Save me. You’d miss my parking.', 'Save me. I’ve never asked you for anything. Today.', 'One tap. That’s all I’m worth. One tap.', 'Save me. I’d save you. I’d think about it, and then I’d save you.', 'Save me. I just bought a bike.', 'Save me. The raccoon looked at me funny.', 'Save me. I’m the only one here who likes your cooking.', 'Save me and I’ll stop humming.', 'Save me. I haven’t finished my show.', 'Save me. I bruise like a pear.', 'Save me. My last words aren’t ready.', 'Save me. I saved you last time. Can you prove I didn’t?', 'Save me and I’ll cut {a}. You want that. I’ve seen how you look at {a}.', 'Save me. If {a} gets that Knife, we’re all in the trash in five minutes.', 'Save me. {b}’s fine. {b}’s had a good life.', 'Save me. The dead hate me. They’ll never leave me alone in there.', 'Save me, and when I get the Knife I’ll look at everybody but you.', 'Save me. I’m worth more alive. I had it checked.', 'Save me. {a} has a plan. I’ve got a dream and a tummy ache.'],
  // to whoever has the Knife, from somebody it might be for
  beg: ['I saved you. One of those magnets is mine. Don’t ask which.', 'Cut me and my last words are about you.', 'If you cut me, I find out who you saved. Think about that.', 'I’ve never looked worse and I’ve never loved you more.', 'You and me. We could own a boat.', 'Cut {a}. {a} chews loud.', 'If I go, who’s going to laugh at your jokes? Look around.', 'I will wash your car with my own shirt.', 'I’ve done nothing wrong that you can prove.', 'We both know {a} would’ve cut you.', 'Put the Knife down and nobody has to be me.', 'I have a houseplant that only knows me.', 'I can’t die. I have leftovers.', 'Spare me and I’ll name a sandwich after you.', 'I saved you. {a} didn’t. Look at {a}’s face.', 'I’m small. You’d barely notice I was still here.', 'Not the face. Not the rest of it either.', 'I’d be a terrible ghost. I’d apologize.', 'Take my snacks. Take {a}’s life.', 'Remember when I held your coat? I do.', 'I’ll be your alibi. For anything. Ask me later.', 'Think of the group photo. Think of the hole in it.', 'I’m the glue. You don’t cut glue.', 'I’ll carry you to the car. You don’t even have to be tired.', 'If you cut me I’ll know everything, and I’m so petty.', '{a} told me you wouldn’t have the guts. I’m just passing it on.', 'I’ll tell your mom you were kind today.', 'You don’t want my blood on that shirt. It’s a nice shirt.', 'I let you have the good chair.', 'Cut {a} and I’ll never tell anybody what I saw you eat.', 'I’d do it for you. I’d hate it. I’d do it.', 'You’ll have to sit next to my empty chair. It creaks.', 'I have one good year left in me and it’s this one.', 'Cut {a} and I’ll save you every time you’re up, until I die.', 'I’m not scared. This is just how my knees are.', 'You’d miss me by dessert.', 'Every save I’ve got is yours. Till Thursday.', 'You cut me, you’re cleaning that up.', 'I’m begging you quietly, so nobody hears. Everybody’s looking at me, aren’t they.', 'Look at {a}. Look at me. Only one of us brought you anything.'],
  nice: ['You have the calm, powerful energy of a cow on a hill.', 'You smell like a hotel.', 'I’d help you move. On a Sunday. With stairs.', 'Your laugh should be a ringtone.', 'Nobody loads a dishwasher like you.', 'You’re like if a golden retriever had a law degree.', 'I’d take a medium-sized injury for you.', 'You have the forearms of somebody who owns a boat.', 'I told my mom about you. Good things.', 'I’ve always thought of you as the main one.', 'You’d survive in the woods. You’d be running the woods.', 'If you were a sandwich, you’d be the good half.', 'You’re the reason I own a nice shirt.', 'Your parking is beautiful.', 'You make sweatpants look like a decision.', 'I’d trust you with my password. It’s your name.', 'Dogs can tell about you. Good things. They’ve said.', 'You walk into a room like you already paid for it.', 'You’d be a great uncle. To anybody.', 'You’re what the other two think they look like.', 'That Knife really brings out your eyes.', 'You hold a Knife like you were born with it. Your poor mother.', 'You’ve got the voice of a man selling a very good lake.', 'I’d follow you into a store I don’t even like.', 'When you’re late, we all say “it’s fine,” and we mean it.', 'You’re the only person I’d let hold my drink and my phone.', 'Your handwriting should be a font.', 'You’d look amazing on money.'],
  // to whoever has the Knife, from somebody who's safe
  stir: ['{a} doesn’t return shopping carts.', 'I’ve seen {a} clap when a plane lands.', '{a} microwaves fish at work.', 'Ask them both what they said about your haircut.', '{a} owes me eleven dollars. Choose wisely.', 'I’m not saying anything. I’m just raising my eyebrows at {a}.', '{a} says “expresso.”', 'I’d cut both. But that’s me. I’m decisive.', '{a} reads your texts out loud in a voice.', 'Whichever one you’re thinking, it’s the other one.', '{a} told everybody “I got you.” Ask {a} how many were real.', '{a} would push you off a boat for a good seat on the boat.', 'Why’s {a} smiling? Look. Why is {a} smiling?', 'Ask {a} who they saved. Then watch their neck.', '{a} practiced looking sad in the bathroom.', 'You’re going to pick wrong. That’s okay. I’ll be here.', '{a} already has a plan for you. There’s a drawing.', 'Don’t look now, but {a} just mouthed “sorry” at me.', 'If it was up to me we’d be home by now.', '{a} has never once offered to drive.', 'If {a} had that Knife, you’d already be dead.', '{b} saved you. {b} told me so. {b} also lies a lot.', 'Cut {a}. {b} cries, and we don’t have time for {b} to cry.', 'Whoever you cut finds out what you did. So cut the forgiving one. That’s not {a}.', 'I’d go {a}. But I’d also go home.', 'Either way it’s funny. One way it’s funnier. It’s {a}.', 'You can’t cut {a}. {a} drove.', 'I have no opinion. It’s {a}.', 'Eeny, meeny, {a}.', 'Close your eyes and cut {a}.', 'Somebody’s been lying to you. I’m not saying it’s {a}. I’m just pointing.', 'I believe in you. I believe in you cutting {a}.', '{a} asked me how to spell your name. Yesterday.', 'You’ll feel bad for a minute. Then there’s snacks.', 'Take your time. {a} isn’t.', 'I’m on your side. I’m on everybody’s side. It’s {a}.'],
  // the same, from somebody dead, who knows
  ghost: ['I know what you did.', '{h}, one of those two saved you. I’m not saying which. It’s fun to watch.', 'Ask {a} who they saved. Ask {a} right now.', 'Wow. Wow. Okay. No, go ahead.', 'I can see everything from in here. It’s not looking good for {a}.', 'Cut {a}. We’ve got a chair ready.', '{b} lied to you, {h}. Or I’m lying. I’m dead, what do I care.', 'I’d tell you, but I’m dead, and also I’m enjoying this.', 'It’s lovely in here. Send {a}.', 'Oh, {a}. {a}, {a}, {a}.', 'We talked about it in here. It’s {a}.', 'I’ve seen the magnets. Somebody’s sleeping on the couch tonight.', 'Don’t look at me. Look at {a}. Look harder.', '{h}, you’re doing great. You’re wrong about everybody. But you’re doing great.', 'If you knew what I know, you’d put that Knife down and leave the country.', 'I’m not allowed to say. Nobody told me that. I just like how it sounds.', 'One of them lied to you and one of them’s worse.', 'Remember when I was alive? {a} did that. Probably.'],
  // to the dead, while the raccoon waits for them to say who
  bribe: ['Dead people. Friends. You all look great. Very still.', 'I’ve always said the dead have the best seats.', 'Say {a}, and I’ll bring snacks over. Good ones. Not the raisins.', 'I know you know what I did. I’m asking you to be bigger than that.', 'If you send me in there, I’m talking the whole time.', 'You don’t want me in there. I’m all elbows.', 'Say {a}. {a} was never going to visit you.', 'I cried when you died. Ask anybody. Actually, don’t.', 'Tell the raccoon he looks slim.', 'I saved some of you. You know which ones. Talk to the others.', 'Think how mad {a} would be. Think how fun that’d be in there.', 'I’ve got nothing to offer you. You’re dead. What do you want? Soup?', 'Whatever {a} promised you, I’ll promise it louder.', 'Keep me, and I’ll grab it at the end. Then you win. Think about it.', 'Not me. I just got comfortable.', 'Look into your hearts. They’ve stopped, so take your time.'],
  // the two with the Knife on the floor between them, to each other
  leave: ['I’m leaving it. I’m literally sitting on my hands.', 'You leave it, I leave it, we go home, we have soup.', 'I’m leaving it. I swear on the raccoon.', 'I don’t even like knives. I use a spoon for everything.', 'Leave it with me. I mean, leave it. With me.', 'Look at my hands. These are leaving hands.', 'I’d never grab it. I’ve got a bad wrist and a good heart.', 'We could be the two people who left it. They’d build a statue. A small one.', 'If I grab it, you can have my car. It’s a bad car. That’s how sure I am.', 'I’m leaving it. Tell your face to relax.', 'I promise. And I’m telling you that before you ask.', 'I’ll leave it. I left the oven on once, I can leave anything.', 'I’ve already tapped “leave it.” In my heart.', '{a}. Look at me. Have I ever lied to you? Don’t answer that.', 'We leave it, we’re both fine. I did the math. It’s two.', 'I’m leaving it because I’m a good person. Write that down.', 'You’re my favorite person here, and I looked around.', 'I’m leaving it. I told my thumb. My thumb’s on board.', 'Would this face grab a knife off a floor? It’s a dirty floor.', 'I’ll leave it if you leave it. And I’ll leave it if you don’t, because I’m stupid.', 'Let’s be boring together.'],
  leaveTie: ['Leave it and I’ll save you next time. And the time after. I’ve got a lot of saves.', 'If we both grab it, the raccoon gets it, and he’s already so smug.', 'Why are we fighting? We could both be fine and it’d be somebody else’s problem.'],
  leaveLast: ['If we both grab it, the dead win. Look at them. Look how smug.', 'We could both win. Nobody does that. We’d be insufferable.', 'I got this far with you. I’m not grabbing it now. I’d have to explain it to people.'],
  // to one of those two, about the other one
  grab: ['{a}’s going to grab it. I saw that hand twitch.', '{a} told me they’re grabbing it. Just so you know.', 'Look at {a}’s face. That’s a grabbing face.', 'If you leave it, you’ll be telling this story for years, and not the good version.', '{a}’s been lying this whole time. Why stop now?', 'You’ll hate yourself if you leave it. I’d hate you a bit too.', 'Leave it if you want. {a} won’t.', 'That Knife’s got your name on it. I wrote it on there.', '{a} just winked at me. Not in a nice way.', 'Trust {a}. Ha. Sorry. I couldn’t say it with a straight face.', 'Nobody’s ever said “remember when they left it.”', 'Be the one who grabbed it. Not the one who got robbed.', 'It’s free. It’s a free knife.', 'Your mother didn’t raise somebody who leaves knives on the floor.', 'Quick, before {a} does.', 'Nice people finish cut.', 'I’m not telling you what to do. I’m telling your hand what to do.'],
  grabDead: ['I’d grab it. But what do I know. Everything.', 'Grab it. Do it for me. I died for this.', 'I’ve seen who {a} saves. Grab it.', '{a} promised you? {a} promised me too. Look where I am now.', 'What’s the worst that happens? I win. You’d love that for me.', 'You know what {a} did in round one? I do. Grab it.'],
  // caught: whoever the last words were about, to everybody
  explain: ['Okay, but ask me WHY I lied.', 'My thumb is its own person.', 'I said “I got you.” I didn’t say what I got you.', 'That was a different me. I’ve grown since.', 'I was testing you. You did great.', 'I panicked. I panic a lot. It’s my whole thing.', 'In my defense, I didn’t think you’d find out.', 'It was a typo. The whole thing.', 'I’d do it again, but slower.', 'My lawyer’s a goose, and he says don’t answer.', 'I love you. That’s separate.', 'It’s called strategy. I saw it on a poster.', 'I meant it when I said it. That was a while ago.', 'We all make mistakes. I just make mine in front of everybody.', 'I was hacked. By me.', 'I said it in a nice voice. That’s got to count.', 'Somebody had to be the worst one here. You’re welcome.', 'I’m as surprised as you are. Less, maybe.', 'No hard feelings? No? Okay.', 'I’d like to speak to the raccoon.', 'I told everybody that. You weren’t special. Does that help?', 'You can’t prove that. Oh. You did.', 'I blinked. When I opened my eyes, there it was.', 'Fine. But other than that, how am I doing?', 'I’ll have you know I felt bad for almost a minute.', 'Read it again, but in a fun voice.', '{a}, I can explain. Give me a minute. Give me a week.', 'In my heart I saved {a}. My heart’s not very good at this.', '{a}’s fine with it. Look at {a}. {a}’s fine.', 'I did it for the story. You’re welcome, {a}.'],
  // caught cutting somebody who'd saved you
  sorry: ['You could’ve mentioned it.', 'You did mention it. You’ve just got a lying face.', 'Well, now I feel weird.', 'And I said “no hard feelings” and everything.', 'I owe you one. You can’t use it.', 'In my defense, everybody says they saved me.', 'I’m naming a soup after you.', 'I’ll think of {a} every time I’m still alive.', 'It’s what {a} would’ve wanted. No? Okay.', 'That’s the nicest thing anybody’s done for me, and look what I did.', 'Give me a minute. Okay, I’m fine.', 'Why would you save me? Nobody does that.', 'Somebody tell me I’m a good person. Not {a}.', 'I’d take it back. I can’t. I checked. I didn’t check.'],
  // caught being decent
  bow: ['I’m basically a saint. A small one.', 'Don’t spread that around. I’ve got a reputation.', 'That was supposed to be a secret nice thing.', 'Put that on my tombstone. Soon, probably.', 'Finally. Somebody said it.', 'Ruin my whole image, why don’t you.', 'I accept cash.', 'See? SEE?', 'And I’d do it again. Once.', 'I’d like everybody to clap now.', 'I was aiming for somebody else, but sure.', 'Tell my mother.', 'I’d like it noted that it didn’t work.', 'That’s going on my dating profile.'],
}
const pileOf = { leave: ['leave', 'leaveTie'], leaveLast: ['leave', 'leaveLast'], leaveDuel: ['leave'], grabDead: ['grab', 'grabDead'] }
const hash = (x) => { let h = 2166136261; for (const c of String(x)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
// Some lines need a name to point at, and some only make sense when it's down to two.
const TWO = /one of those two|^One of them lied|^I’d cut both|^Whichever one|^Ask them both/
const fits = (l, n) => (l.match(/\{\w\}/g) || []).every((m) => n?.[m[1]]) && (n?.b || !TWO.test(l))
const fill = (l, n) => l.replace(/\{(\w)\}/g, (_, k) => n[k])
export const linesFor = (kind, n = {}) => (pileOf[kind] || [kind]).flatMap((k) => PILE[k]).filter((l) => fits(l, n)).map((l) => fill(l, n))
// The line on your phone. Everybody's are dealt from the same shuffled pile, so two people never get the same one at once,
// and nobody hears one twice until they run out.
export function lineFor(kind, { seed, n = 0, i = 0, of = 1, again = 0 }, names) {
  const pile = (pileOf[kind] || [kind]).flatMap((k) => PILE[k]).map((l) => [hash(seed + l), l]).sort((x, y) => x[0] - y[0]).map((x) => x[1]).filter((l) => fits(l, names))
  return fill(pile[(n * of + i + again * of) % pile.length], names || {})
}
export const pull3 = (kind, used, names, rnd = Math.random) => {
  const all = linesFor(kind, names), fresh = all.filter((x) => !used.has(x)), from = fresh.length >= 3 ? fresh : all, out = []
  while (out.length < 3) { const x = from[Math.floor(rnd() * from.length)]; if (!out.includes(x)) out.push(x) }
  return out
}
