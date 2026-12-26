// Nearly every word in the game, in one place, so the screens, the notifications and the rulebook all say it the same way.
// A few plain buttons ("Okay," "Send") are typed where they're used.
//
// How it talks: like a friend explaining the game at the table. Whole sentences, joined up with "so" and "because" and "and."
// It says the useful thing and then it stops. No punchlines, no slogans, no clever little pairs. If you wouldn't say it out loud
// to somebody's aunt, it doesn't go in here.
//
// Your phone hosts. It says what just happened, whose turn it is and how long they've got. It never tells anybody who to look at,
// where to sit or what to say, and it never writes anybody's lines for them.

export const list = (a, and = 'and') => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${and} ` + a[a.length - 1])
// The same, but whoever's phone it is comes first: "You and Ray", "you, Kelsey and Wes". N turns somebody into a name, or into "you".
export const row = (ids, N, cap) => { const me = (x) => N(x) === 'you'; return list([...ids.filter(me), ...ids.filter((x) => !me(x))].map((x, i) => N(x, cap && !i))) }
export const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const s = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
// "at noon", but "tomorrow at noon"
export const at = (t) => (/^(\d|noon|midnight)/.test(t) ? `at ${t}` : t)
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four']
const num = (n) => WORD[n] || String(n), many = (n) => (n === 1 ? 'one person' : `${num(n)} people`), cap = (x) => x[0].toUpperCase() + x.slice(1)

export const GOT = '“I got you”'
export const TITLE = 'No Hard Feelings'

export const home = {
  big: ['No', 'Hard', 'Feelings'],
  line: 'A party game for 2 to 24 people. Everyone plays on their own phone.',
  start: 'Start a game', startSub: 'or try it by yourself first', join: 'Join a game', how: 'How to play', back: (code) => `Back to your game (${code})`,
}
// Pretend people. They sit in the empty seats, so you can try the whole game by yourself first, or make up the numbers.
export const pretend = {
  start: 'Practice with pretend people', startSub: 'so you can see how it goes first', add: 'Add pretend people', tag: 'pretend', big: 'Practice game',
  how: 'Pretend people', fewer: 'One fewer', more: 'One more',
  why: (n) => (n < 5 ? 'With 6 of them you’ll see nearly everything.' : n < 8 ? 'That’s enough to see nearly everything.' : 'With this many there are sides, too.'), go: 'The pretend people will leave when someone real joins.',
  about: (n, m) => `A practice game with ${n} people takes about ${m} minutes, or less if you skip ahead.`,
  // The strip across the top while you're practicing. It's the room: who's saying what, and whose phone you've picked up.
  whose: 'Whose phone?', yours: 'Yours', skip: 'Skip ahead',
  room: 'Up here is what people in the room are saying. Tap a name to see what’s on their phone.', apart: 'Nobody’s in the same place in this one, so it all happens on the phones. Tap a name to see theirs.', some: 'What the pretend people say shows up here.',
  says: (who, to, dead) => `${who}${dead ? ' (dead)' : ''}${to ? ` to ${to}` : ''}:`,
  // Everything that can happen, ticked off as it does.
  list: 'What you’ve seen so far', seen: (a, b) => (a === b ? 'You’ve seen everything that can happen.' : `You’ve seen ${a} of the ${b} things that can happen.`), again: 'If you play again, they’ll try to get to the rest.',
  ask: 'If there’s something you want to see, tap it and they’ll try to make it happen.', soon: 'They’ll do it as soon as they can.', own: 'This one’s your favor, so it’s up to you.', favors: 'Favors',
  can: {
    share: 'You both leave the Knife.', take: 'One of you grabs it.', clash: 'You both grab it.',
    sideknife: 'A side gets the Knife and votes on who to cut.', sidecut: 'A side gets cut and has to cut one of its own people.', sidetie: 'Two sides tie.', moved: 'Someone has to switch sides.', push: 'There aren’t enough people left for sides.',
    most: 'Someone gets the most saves, so they get the Knife.', one: 'Two people tie, and one of them grabs the Knife.', leave: 'Two people tie, and they both leave it.', grabs: 'Two people tie, and they both grab it.', handed: 'Someone gives the Knife to the raccoon.',
    mine: 'You get the Knife.', cutyou: 'You get cut.', pick: 'The dead pick who’s up.', back: 'The raccoon opens the wrong trash can.', late: 'Someone joins late.', vote: 'The dead vote for who wins.', votetie: 'The vote is a tie, so the Knife goes on the floor.',
  },
}
// A round that doesn't count, for real people who'd rather try it before they play it.
export const trial = { ask: 'Practice round first', strip: 'This is a practice round, so it doesn’t count.', next: 'That was the practice round. Everyone comes back now, and this time it counts.' }
export const nopes = {
  charger: 'There’s nobody else left to say it’s really them, so they’ll have to use their own phone.', noname: 'Type your name first.', taken: 'Someone already has that name. Is that you on a different phone?', raccoon: 'That name’s already used in the game. Pick another one.', oddname: 'That name would get confusing. Pick another one.',
  full: 'This game is full. It only goes up to 24 people.', crowd: 'A few people are already waiting to get in. Try again in a minute.', alone: 'You need at least one other person to start.', nocode: 'There’s no game with that code. Check the spelling and try again.', slow: 'That’s too many wrong codes. Wait ten minutes and try again.',
  late: 'Too late, the game already moved on.', counted: 'Too late, the count already started.', yourself: 'You can’t save yourself.', yourside: 'You can’t save your own side.', nosave: 'You don’t get a vote this time. It’s up to the dead.', theirs: 'It’s not your side, so you don’t get a save this time.', talk: 'You can’t pick yet. Talk it over first.', beg: 'Not yet. They get a chance to talk you out of it first.', onlyyou: 'Everyone else already passed, so it’s you.', once: 'You’ve already done that.', alive: 'Only dead people can do that.', again: 'You can’t pick the same person twice in a row.',
  host: 'Only the person who started the game can do that.', hold: 'The game’s paused. Someone has to tap “Keep going.”', fast: 'You’re going too fast. Wait a second and try again.', empty: 'Type something first.', magnet: 'Someone already has that one.', finale: 'Pick a night between one day and three weeks from now.', kicked: 'Whoever started the game took you off the list.', gone: 'That game is over and it’s been deleted.', nodoor: 'Nobody let you in. Try texting one of them.', noclaim: 'They said that wasn’t you. Try texting one of them.', signedout: 'You’re playing on a different phone now, so this one’s been signed out.', net: 'No connection right now. Trying again.', odd: 'That didn’t work. Try again.', early: 'You can’t do that yet.', nobody: 'This phone isn’t in that game.', fullmail: 'There are too many notes in this game. You can’t send any more.',
  selfish: 'You can only use your favor on someone else.', nofavor: 'You don’t have a favor to use.', notnow: 'You can’t do that right now.', noknife: 'Wait until someone has the Knife.', nomitt: 'The oven mitt only works on someone who could get cut this round.', twice: 'Someone already did that to them.', dark: 'There’s nothing to look at until after the first count.', seesall: 'They’re dead, so they can already see everything.',
  tape: 'You’ve got duct tape on, so you can’t send anything right now.', glued: 'Your magnet’s glued down, so you can’t change it.', pantry: 'They’re in the pantry. You can’t send them anything until they come out.',
}

const howLong = (m) => { const h = Math.round(m / 30) / 2; return m === 30 ? 'about half an hour' : m < 55 ? `about ${m} minutes` : m < 65 ? 'about an hour' : m < 100 ? 'about an hour and a half at most' : m < 120 ? 'about an hour and three quarters' : `about ${Math.floor(h)}${h % 1 ? ' and a half' : ''} hours` }
export const lobby = {
  go: 'Scan this to join', type: (site) => `Or go to ${site} and type:`, inn: 'You’re in!', show: 'If someone still needs to join, show them this.',
  alone: 'It’s just you so far.', waiting: (host) => `Waiting for ${host} to start the game.`,
  where: 'Are you all in the same place?', yes: 'Yes', no: 'No', call: 'Being on a call together counts.',
  about: (n, m) => `With ${n} people ${n >= 9 ? 'there are three sides, and ' : ''}it takes ${howLong(m)}.${n >= 13 ? ' You can do other things in between.' : ''}`,
  days: (n, when) => `With ${n} people in different places, someone gets cut every day until the last night, which is ${when}. Everyone should be around for that one.`,
  start: 'Start', startSub: 'once everyone’s joined', send: 'Send someone the link', more: 'More', magnet: 'Tap your magnet to change it',
  stake: 'The loser has to', stakes: ['do the dishes', 'make the coffee', 'take out the trash', 'get the snacks'], pride: 'nothing, it’s just for fun',
  two: 'With two people it’s a short version. First to three points wins.',
}

// Somebody who isn't in the room with everybody else. Nobody else ever sees any of this.
export const room = {
  ask: 'Are you in the same room as everyone else? (A group call counts.)', yes: 'Yes', no: 'No', isnt: 'not in the room',
  not: 'I’m not in the room with everyone', far: 'Since you’re not in the room, you’ll type things to people instead of saying them.', now: 'I’m in the room now', leave: 'I’m leaving the room but still playing',
}

// One person tells everybody this, once, in these words or their own. The rulebook starts with the same ones.
export const reading = [
  'Everyone’s name is in the trash, and each round a raccoon pulls out three.',
  'We each secretly save one of those three. You can’t save yourself.',
  'Whoever gets the most saves gets the Knife, and has to cut one of the other two.',
  'So we talk first. “I got you” means “I’m saving you,” and you’re allowed to lie.',
  'If you get cut you’re dead, but you keep playing. You get to see who lied, and you can tell everyone.',
  'You each get one favor for the whole game, and you can only use it on someone else.',
  'When there are two people left, the dead vote for who wins.',
  'So be nice when you cut someone, because you might need their vote. That’s why it’s called No Hard Feelings.',
]
// Nine or more of you and there are sides, so there's one more line, straight after the one it's a bigger version of.
const SIDES_LINE = 'There are a lot of us, so we start out on three sides. You save a side that isn’t yours, and the side that gets cut has to cut one of its own people.'
export const readingFor = (n) => (n >= 9 ? [...reading.slice(0, 3), SIDES_LINE, ...reading.slice(3)] : reading)
export const read = {
  big: 'Read this out loud.', done: 'Okay, let’s start', pass: 'Let someone else read', pretend: 'In a real game you’d read this out loud. The pretend people already know how to play.', fresh: (n) => `${list(n)} ${n.length > 1 ? 'haven’t' : 'hasn’t'} played before, so read this out loud.`,
  got: (n) => `${n} is explaining the rules.`, small: 'It only takes a minute.', here: 'Read it here instead', rerun: (n) => `${list(n)} ${n.length > 1 ? 'haven’t' : 'hasn’t'} played before, so you’re all hearing the rules again.`, foryou: 'You haven’t played before, so this is for you.',
  alone: { big: 'Here’s how to play.', ok: 'Okay' }, same: (n) => `${n} is explaining this to everyone in the room, so here it is for you.`,
}
// Notes. The one thing a phone's better at than a mouth: nobody else hears it.
// Two things can go in writing with one tap, and the game holds you to those. Anything else, you type.
export const notes = {
  chip: 'Notes', title: 'Notes', sub: 'Send someone a private note. Nobody else can see it.', writing: 'Put it in writing:', got: 'I got you.', spare: 'I won’t cut you.',
  means: 'If you put it in writing, the dead can prove you said it.',
  to: (n) => `Write to ${n}`, dead: 'Write to the dead', all: 'Write to everyone', back: 'Reply to everyone', send: 'Send', sent: 'Sent', none: 'Nothing here yet.',
  taped: 'You’ve got duct tape on, so you can’t talk or send notes right now.', deadRead: 'The dead can read what you send here, but you can’t see what they say to each other.',
}

// What the clock at the top is counting down to. Long ones say a time of day (t) instead. whose is "You have", "Ray has".
export const clock = (stage, whose, t) => { const on = !t ? ' in' : at(t) === t ? '' : ' at'; return { save: 'Counting saves' + on, votes: 'Counting votes' + on, after: 'Next round' + on, end: 'Last round' + on, again: 'Next round' + on, rest: 'The last night is' }[stage] ?? `${whose}${t ? ' until' : ''}` }
// What goes right after the number while somebody's begging, so it reads as one sentence: "16" "seconds to talk your way out of it."
const secs = (n) => (n > 59 ? '' : n === 1 ? 'second ' : 'seconds ')

// What somebody did to somebody else over the whole game, for the last two and the people voting on them.
// Cutting them with your own hand is one more thing in the list. The other two ways it happens need their own sentence.
const deeds = (d, them) => list([d.cut === 'knife' && `cut ${them}`, d.lied && `lied to ${them} in writing${d.lied > 1 ? ` ${times(d.lied)}` : ''}`, d.saved && `saved ${them} ${times(d.saved)}`].filter(Boolean))

const RULE = 'Whoever gets the most saves gets the Knife, and has to cut one of the other two.'
export const save = {
  up: { big: 'You’re up! Get people to save you.', picked: 'The dead picked you for this round.', small: (o, rule) => `It’s you, ${list(o)} this round.${rule ? ` ${RULE}` : ''}`, one: 'You get to save someone too, just not yourself.' },
  not: { big: 'Who are you saving?', picked: (n) => `The dead picked ${n} for this round.`, small: RULE, one: 'You can tell all three that you’re saving them. Only the dead can see who you really picked.' },
  dead: 'You’re dead, but your save still counts.',
  back: { up: 'You could come back to life!', big: 'Who are you bringing back?', small: 'Whoever gets the most saves comes back to life, gets the Knife, and can cut anyone.', raccoon: 'The raccoon opened the wrong trash can.', in: (l) => `It has three dead people in it: ${l}.`, dead: 'They know who everyone really saved, too.' },
  // the last two. The dead vote for who wins.
  last: {
    big: (u) => `Who should win, ${list(u, 'or')}?`, small: 'Whoever gets the most votes wins the game, and everyone will see who you picked.', tie: 'If it’s a tie, the Knife goes on the floor between them. If they both grab it, everyone who’s dead wins instead, and that includes you.', alone: 'You’re the only one voting, so it’s up to you.',
    you: (o) => `It’s down to you and ${o}. The dead pick who wins.`, cut: (l) => (l.length ? `You cut ${list(l)}, and now you need ${l.length > 1 ? 'their votes' : 'their vote'}.` : 'You didn’t cut any of them, so that should help.'), one: 'You two don’t get a vote, so talk to them while there’s time.', wait: (n) => (n.length === 0 ? 'They’ve all picked, but they can still change their minds.' : n.length > 3 ? `${n.length} of them haven’t picked yet.` : `Still waiting for ${list(n)}.`),
    save: 'Vote', done: 'Your vote is in.', saved: (n) => `You voted for ${n}.`,
    // what's between the two of you. On the phone of one of the last two it's what they did, and on the phone of somebody dead it's what was done to them.
    did: (d) => { const l = deeds(d, 'them'), how = { floor: 'You left the Knife on the floor, so they got cut.', handed: 'You gave the Knife to the raccoon, and he cut them.' }[d.cut]; return how ? how + (l ? ` You also ${l}.` : '') : l ? `You ${l}.` : 'You never saved them.' },
    toYou: (d) => { const l = deeds(d, 'you'), how = { floor: 'Left the Knife on the floor, so you got cut.', handed: 'Gave the Knife to the raccoon, and he cut you.' }[d.cut]; return how ? how + (l ? ` Also ${l}.` : '') : l ? `${cap(l)}.` : 'Never saved you.' },
  },
  save: 'Save', done: 'Your save is in.', peek: 'Hold this to see who you picked',
  // one a round, once you've saved somebody and you're waiting
  tips: { 2: 'If someone wants proof, let them watch you save them. You can always change it after.', 3: 'It’s worth asking all three of them who they’d cut.', 4: 'You can tap someone’s name to send them a private note.' },
  twice: (n) => `${n ? `${n}’s` : 'Your'} pick counts twice this round.`, glued: 'Your magnet’s glued down, so everyone can see who you picked and you can’t change it.', glue: 'Someone glued your magnet. Everyone will see who you pick, and you can’t change it after.', stuck: (n) => (n ? `${n}’s magnet is glued here.` : 'Your magnet’s glued here.'), saved: (n) => `You saved ${n}.`, change: 'Change it',
  waiting: (n) => (n.length === 0 ? 'Everyone’s picked. You can still change yours.' : n.length > 3 ? `Waiting for ${n.length} more people.` : `Waiting for ${list(n)}.`), onyou: 'Everyone’s waiting for you.', lastcall: 'Everyone’s picked. This is your last chance to change their minds.', nowait: 'Everyone else is done, so pick soon if you want it to count.', sigh: 'Most of you haven’t saved anyone yet, so the raccoon’s giving you one more minute.',
}
export const count = {
  told: (n) => `${cap(many(n))} told you “I got you” in writing. Let’s see if they meant it.`, big: 'The raccoon’s counting the saves.', votes: 'The raccoon’s counting the votes.', small: 'Each magnet is one save.', most: (n) => `${n} got the most saves and gets the Knife.`, you: 'You got the most saves, so you get the Knife.', tie: (l) => `${l} tied, so the Knife goes on the floor.`,
  dead: 'You can see who saved who, but the living can’t.', deadNear: 'You can see who saved who, so don’t let anyone look at your screen.', back: (n) => (n ? `${n} is back from the dead!` : 'You’re back from the dead!'), coin: (n) => `${list(n)} tied, so the raccoon picked one.`,
  wins: (n) => `${n} got the most votes and wins!`, winsYou: 'You got the most votes, so you win!', each: (a, b) => `${a} voted for ${b}.`, open: 'Everyone gets to see who voted for who.', twice: (l, n, last) => `${l} had ${n > 1 ? 'second magnets' : 'a second magnet'}, so ${/^You(,| |$)/.test(l) ? 'your' : 'their'} ${last ? 'vote' : 'save'}${n > 1 ? 's' : ''} counted twice.`,
}

// Your phone only knows what went through it. Whatever they said to your face is between you and them.
const meantIt = (told, meant) => (meant === told ? `they ${told === 2 ? 'both' : 'all'} meant it` : !meant ? `${told === 2 ? 'neither' : 'none'} of them meant it` : `only ${num(meant)} of them meant it`)
const said = (told, meant) => (!told ? 'Nobody wrote “I got you” to you this round.' : `${cap(many(told))} wrote “I got you” to you, ${told === 1 ? (meant ? 'and they meant it' : 'but they didn’t mean it') : `${meant === told ? 'and' : 'but'} ${meantIt(told, meant)}`}.`)
export const knife = {
  big: (o) => (o.length === 2 ? `You have the Knife. Who are you cutting, ${list(o, 'or')}?` : o.length === 1 ? `You have the Knife, and you have to cut ${o[0]}.` : 'You have the Knife, and you can cut anyone.'), backBig: 'You’re alive again! Now pick someone to cut.', mitt: (n) => `${list(n)} ${n.length > 1 ? 'are' : 'is'} wearing an oven mitt, so they can’t be cut.`,
  said, let: (n, one = 'them') => `${secs(n)}for ${one} to talk you out of it.`, ready: 'When you’re ready,', drag: 'drag the Knife across a name.', tapOne: 'tap a name.', cut: (n) => `Cut ${n}`, sure: (n) => `Are you sure you want to cut ${n}?`, no: 'Not yet',
  hand: 'I can’t do it, let the raccoon decide', handWarn: (nobody, can) => (!nobody ? 'Then the dead decide who gets cut, and it could be you.' : can.length > 1 ? 'He’ll pick one of the three of you at random, so it could be you.' : `He’ll pick ${list(['you', ...can], 'or')} at random.`), handYes: 'Let him decide',
}
// The other thing that can go in writing, for whoever's up. Free, like everything else anybody says.
export const deal = {
  spare: 'I won’t cut you.',
  // on your phone, while you're holding the Knife: what you put in writing to get here
  yours(d, name) { const to = Object.keys(d).map(name); return to.length ? `You told ${to.length === 2 ? 'both ' : ''}${list(to)} “I won’t cut you.”` : '' },
  // on the phone of whoever it was promised to, once somebody's cut
  kept({ from, cut, name, me, how }) {
    const f = `${name(from)} told you “I won’t cut you,”`
    return cut === me ? (how === 'knife' ? `${f} and then cut you anyway.` : `${f} and technically that’s true, because the raccoon did it.`) : how === 'knife' ? `${f} and kept that promise.` : null
  },
}
// The page about one person: only what your own phone has been told.
export const know = {
  title: (n) => `What you know about ${n}`, dead: (n) => `What ${n} really did`, nothing: 'Nothing yet.',
  got: (h) => (!h ? 'Told you “I got you.”' : h.said.length === 1 ? `Told you “I got you” ${h.meant ? 'and meant it' : 'but didn’t mean it'}.` : `Told you “I got you.” ${cap(many(h.said.length))} did that round, and ${meantIt(h.said.length, h.meant)}.`),
  spare: 'Told you “I won’t cut you.”', knife: (n) => `Got the Knife and cut ${n}.`, handed: 'Got the Knife and gave it to the raccoon.', unused: 'Got the Knife but ran out of time.', chop: (n) => `Their side had the Knife, and they voted to ${n ? `cut ${n}` : 'let the raccoon decide'}.`, grab: 'Grabbed the Knife off the floor.', leave: 'Left the Knife on the floor.', back: 'Came back from the dead.', proof: (n, you) => (you ? 'You told everyone that.' : `That’s from ${n}’s last words.`), more: 'Show more', round: (n) => `Round ${n}`,
}
export const risk = {
  big: (h, o) => (o.length === 1 ? `${h} has to cut you or ${o[0]}.` : `${h} has the Knife and can cut anyone.`), ten: (n) => `${secs(n)}to talk your way out of it.`, now: (h) => `${h} can cut someone any time now.`, over: 'The Knife’s over your name.', overOther: (n) => `The Knife’s over ${n}’s name.`,
  mitt: (h, o) => `You have an oven mitt on, so ${h} has to cut ${o}.`, mittSmall: 'You can’t be cut this round.', bare: (h, o) => `${o} has an oven mitt on, so ${h} has to cut you.`, bareSmall: 'If someone gives you an oven mitt too, they cancel out.',
}
export const watch = { big: (h, o) => (o.length < 3 ? `${h} has to cut ${list(o, 'or')}.` : `${h} has the Knife and can cut anyone.`), ten: (n, one = 'them') => `${secs(n)}for ${one} to get out of it.`, small: 'You’re safe this round.', dead: 'You know who really saved who. You can tell them, or make something up.' }

// One favor each. Everybody can see whose is whose, and it only works on somebody else.
const yours = (x) => (x === 'you' ? 'your' : /^(Checks|Stripes|Dots)$/.test(x) ? `${x}’` : `${x}’s`)
export const favor = {
  law: 'You can only use it on someone else.', chip: 'Your favor', top: (n) => `Your favor is ${n[0].toLowerCase() + n.slice(1)}. Tap the picture at the top to see what it does.`, one: 'You get one per game, and if you’re cut before you use it, you lose it.', who: 'Who do you want to use it on?', sure: 'Yes', wait: 'Not yet', gone: 'used', lost: 'never used',
  short: { mitt: 'Oven mitt', light: 'Flashlight', magnet: 'Second magnet', glue: 'Superglue', pantry: 'Pantry', butter: 'Butter', tape: 'Duct tape' },
  name: { mitt: 'The oven mitt', light: 'The flashlight', magnet: 'A second magnet', glue: 'The superglue', pantry: 'The pantry', butter: 'The butter', tape: 'The duct tape' },
  // what it does, on the phone of whoever's got it
  does: {
    mitt: 'Put this on someone who’s up, and they can’t be cut this round.',
    light: 'Give this to someone, and they get to look back at one round and see who everyone really saved.',
    magnet: 'Give this to someone, and their next save counts twice.',
    glue: 'Use this on someone’s magnet. Then everyone can see who they’re saving, and they can’t change it.',
    pantry: 'Send someone into the pantry with whoever has the Knife. They get twenty seconds to talk alone.',
    butter: 'Use this on whoever has the Knife. They drop it, and it’s on the floor between the other two.',
    tape: 'Put this on someone, and they can’t say anything until someone gets cut.',
  },
  // the three that still work when there are two people left, because then the dead are voting and nobody's getting cut
  late: { magnet: 'Give this to someone who’s dead, and their vote counts twice.', glue: 'Use this on someone who’s dead. Then everyone can see who they’re voting for, and they can’t change it.', tape: 'Put this on someone, and they can’t say anything until the game’s over.' },
  what: (k, last) => (last && favor.late[k]) || favor.does[k],
  when: { mitt: 'You can use it on someone who’s up, any time before the cut.', light: 'You can use it after the first count.', magnet: 'You can use it any time.', glue: 'You can use it while people are saving.', pantry: 'You can use it once someone else has the Knife.', butter: 'You can use it once someone else has the Knife.', tape: 'You can use it any time.' },
  small: { mitt: 'If everyone who could be cut is wearing one, they cancel out.', light: 'They can tell everyone what they saw, or lie about it.', magnet: 'You can give it to someone who’s dead, too, because they still save.', glue: 'It’s the only way to be sure who someone’s saving.', pantry: 'Nobody else can talk to them or send them notes until they come out.', butter: 'If those two both leave it there, the person who dropped it gets cut.', tape: 'They can still point at things.' },
  ask: { mitt: (n) => `Put the oven mitt on ${n}?`, light: (n) => `Give ${n} the flashlight?`, magnet: (n) => `Give ${n} a second magnet?`, glue: (n) => `Glue ${yours(n)} magnet down?`, pantry: (n, h) => `Send ${n} into the pantry with ${h}?`, butter: (n) => `Butter ${yours(n)} fingers?`, tape: (n) => `Put duct tape on ${n}?` },
  // what everybody's phone says when somebody does one. by and to are names, or "You" and "you".
  did: (f, by, to, h) => ({ mitt: `${by} put the oven mitt on ${to}.`, light: `${by} gave ${to} the flashlight.`, magnet: `${by} gave ${to} a second magnet.`, glue: `${by} glued ${yours(to)} magnet down.`, pantry: h === by || (by === 'You' && h === 'you') ? `${by} took ${to} into the pantry.` : `${by} sent ${to} into the pantry${h ? ` with ${h}` : ''}.`, butter: `${by} buttered ${yours(to)} fingers.`, tape: `${by} put duct tape on ${to}.` })[f],
  // last: there are only two left, so what the dead do is vote, and nobody else is getting cut. long: it's a game that goes on for days
  then: (f, to, last, long) => ({ mitt: `${cap(to)} can’t be cut this round.`, light: to === 'you' ? 'Pick a round to look at.' : `${to} gets to look at one round.`, magnet: `${cap(yours(to))} next ${last ? 'vote' : 'save'} counts twice.`, glue: to === 'you' ? 'Everyone can see who you pick.' : `Everyone can see who ${to} picks.`, pantry: `They get ${long ? 'up to an hour' : 'twenty seconds'} to talk alone.`, butter: 'The Knife’s on the floor.', tape: `${cap(to)} can’t talk until ${last ? 'the game’s over' : 'someone gets cut'}.` })[f],
  // the flashlight
  light: { big: 'You’ve got the flashlight.', small: 'Pick a round to look at. You’ll see who everyone really saved, and nobody else will.', keep: 'You can use it now or keep it for a later round.', round: (n, up, cut) => `Round ${n}: ${list(up)}.${cut ? ` ${cut} got cut.` : ''}`, title: (n) => `What really happened in round ${n}`, saw: (who, n) => `${who} looked at round ${n} with the flashlight.`, looking: (who, n) => `${who}${who === 'You' ? '’re' : ' is'} looking at round ${n} with the flashlight.`, pick: 'Pick a round', saved: (a, b) => `${a} saved ${b}.`, hush: 'You can say whatever you want about this, just don’t show anyone your phone.', again: 'From when you had the flashlight' },
  // the pantry. It's an hour in a game that goes on for days.
  pantry: { you: (o, long) => `You and ${o} are in the pantry. You have ${long ? 'up to an hour' : 'twenty seconds'} to talk.`, them: (a, b) => `${a} and ${b} are in the pantry.`, small: 'They’ll be out in', nocut: 'Nobody can get cut until they come out.', long: 'They have up to an hour.', days: 'This game goes on for days, so they get up to an hour instead.' },
  taped: 'You’ve got duct tape on.', tapedSmall: (last) => `You can’t talk until ${last ? 'the game’s over' : 'someone gets cut'}, but you can still point.`,
  grave: (l) => `Favors nobody used: ${list(l)}.`, has: (n, f) => `${n}’s ${f}`,
}

// ---------- sides ----------
// Nine or more of you and the raccoon picks sides: three of them. Then it's the same thing one size up: three sides are up where three people were.
export const SIDE = { T0: 'Checks', T1: 'Stripes', T2: 'Dots' }
// (Object.hasOwn would do it, but an iPhone nobody's updated since 2022 hasn't got one.)
export const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k)
export const isT = (id) => has(SIDE, id)
const TRULE = 'The side with the most saves gets the Knife, and has to cut one of the other two.'
export const sides = {
  deal: { big: (n) => `With ${num(n)} of you, there are three sides.`, you: (t, w) => `You’re on ${t} with ${list(w)}.`, same: 'Anyone with this pattern is on your side.', small: 'You save one of the other two sides. The side with the most saves gets the Knife and cuts another side, and that side has to cut one of its own people.', dead: 'You’re dead, so you’re not on a side, but you still get to save one.', ok: 'Okay', chip: (t) => `Your side: ${t}` },
  save: { big: 'Which side are you saving?', small: TRULE, one: 'If a side gets cut, it has to cut one of its own.', own: 'This is your side, so you can’t save it.', with: (w) => (w.length ? list(['You', ...w]) : 'Just you') },
  count: { you: 'Your side got the most saves, so your side gets the Knife.', tieYou: (o) => `${list(['Your side', ...o])} tied, so the Knife goes on the floor.` },
  knife: {
    big: (o) => (o.length === 2 ? `Your side has the Knife. Who are you cutting, ${list(o, 'or')}?` : o.length === 1 ? `Your side has the Knife, and it has to cut ${o[0]}.` : 'Your side has the Knife.'),
    small: 'Everyone on your side votes. If it’s a tie, the raccoon gets the Knife, and he could cut your side.', cut: (n) => `Cut ${n}`, tapped: (n) => (n === 'raccoon' ? 'You voted to let the raccoon decide.' : `You voted to cut ${n}.`), of: (n, of) => `${n} out of ${of} of you have voted.`, change: 'You can still change your vote.', hand: 'Let the raccoon decide', by: (t) => `Your side has until ${t}.`,
    handWarn: (nobody, can) => (!nobody ? 'Then the dead decide which side gets cut, and it could be yours.' : can.length > 1 ? 'He’ll pick one of the three sides at random, so it could be yours.' : `He’ll pick ${list(['your side', ...can], 'or')} at random.`),
  },
  risk: { big: (h, o) => `${h} has to cut your side or ${o}.`, small: 'If they pick your side, one of you has to go.', mitt: (h, o) => `Your side has an oven mitt on, so ${h} has to cut ${o}.`, bare: (h, o) => `${o} has an oven mitt on, so ${h} has to cut your side.`, any: (h) => `${h} has the Knife, and it could cut your side.`, tapped: (n, of) => `${n} out of ${of} of them have voted.` },
  cut: {
    knife: (b, c) => `${b} cut ${c}.`, floor: (c, you) => `${you ? 'You' : 'They'} both left the Knife, so ${c} got cut.`, raccoon: (c, chance) => (chance ? `The raccoon picked ${c} at random.` : `The dead told the raccoon to cut ${c}.`),
    // it's over once most of a side agrees, so the last one or two might not have voted yet
    split: (n, of) => { const v = Object.values(n || {}).sort((a, b) => b - a); return !v.length ? '' : v[0] === of ? 'They all agreed on it.' : `The vote was ${v[0]} to ${v[1] || 0}.` },
    then: (c) => `Now ${c} has to cut one of its own people.`, you: 'That’s your side, so you have to cut one of your own people.', mine: (b) => (b ? `${b} cut your side, so one of you has to go.` : 'Your side got cut, so one of you has to go.'), theirs: (b, c) => (b ? `${b} cut ${c}.` : `${c} got cut.`),
  },
  inner: { big: (n) => `${n} has to cut one of its own people.`, small: (u, n) => `It’ll be ${list(u, 'or')}. Only ${n} and the dead get to save this time.`, one: 'This isn’t your side, so you don’t save anyone this time. You can still talk to them.', waiting: (n) => (n ? `Waiting for ${n} more of them.` : 'They’ve all picked.') },
  floor: {
    tieYou: (o) => `${list(['Your side', ...o])} tied, so the Knife’s on the floor.`, dropYou: (n, o) => `${n} dropped the Knife, and it’s on the floor between your side and ${o}.`, dropMe: (o) => `Your side dropped the Knife, and it’s on the floor between ${o}.`,
    tap: 'Your side grabs it if more than half of you do.', tapped: (n, of) => `${n} out of ${of} of you have voted.`,
    rules({ you, third, nobody, safe }) {
      const B = you ? 'If you both' : 'If they both', O = you ? 'If one of you' : 'If one of them', his = floor.toHim(nobody ? 'cuts a side at random.' : 'the dead choose which side gets cut.', third, safe)
      if (!third || safe.includes(third)) return [['If only one side grabs it,', 'that side gets the Knife.'], ['Otherwise,', his]]
      return [[`${B} leave it,`, `${you ? 'you’re' : 'they’re'} both safe and ${third} gets cut.`], [`${O} grabs it,`, 'that side gets the Knife.'], [`${B} grab it,`, his]]
    },
    tag: (grab, n, of) => `${grab ? 'grabbed it' : 'left it'}, ${grab ? n : of - n} to ${grab ? of - n : n}`,
    gets: (n, you) => (you ? 'Your side gets the Knife.' : `${n} gets the Knife.`), safe: (c, you, me) => `${you ? 'You’re' : 'They’re'} both safe, and ${me ? 'your side' : c} gets cut.`,
  },
  raccoon: { split: (n) => `${n} couldn’t agree`, you: (o) => `The raccoon has the Knife, and it could be ${list(['your side', ...o], 'or')}.`, small: (why) => `${why}, so the dead are telling the raccoon which side to cut.` },
  after: { again: 'All three sides are up again next.', push: 'There aren’t enough of you left for sides anymore.', pick: 'Pick anyone. If their side gets cut, they’ll be one of the three.' },
  moved: (who, from, to) => `${who} moved from ${from} to ${to}, because every side needs at least three people.`, movedYou: (to) => `You’re on ${to} now, because every side needs at least three people.`,
  pushed: 'There aren’t enough of you left for sides anymore, so it’s everyone for themselves now.',
  was: (n) => `was on ${n}`, head: (n, mine) => (mine ? `${n} (your side)` : n),
  got: 'With sides, “I got you” means you’re saving their whole side.',
  mitt: 'When sides are up, it goes on a whole side, just not your own.',
  tapsFor: (who, n) => `${who} voted to ${n === 'raccoon' ? 'let the raccoon decide' : `cut ${n}`}.`, grabbed: (who, g) => `${who} voted to ${g ? 'grab' : 'leave'} the Knife.`,
}

// The Knife on the floor. The same three lines at every size: a tie, the last two, and the whole game for two people.
export const floor = {
  tieYou: (o) => `${list(['You', ...o])} tied, so the Knife’s on the floor.`, tie: (n) => `${list(n)} tied, so the Knife’s on the floor.`,
  lastYou: (o) => `It’s down to you and ${o}, and the Knife’s on the floor.`, last: (n) => `It’s down to ${list(n)}, and the Knife’s on the floor.`, duel: 'The Knife’s on the floor between you.',
  // third: who's not in the tie, if anybody. safe: whoever's in an oven mitt, so it can't be them.
  rules({ kind, you, third, nobody, safe }) {
    const B = you ? 'If you both' : 'If they both', O = you ? 'If one of you' : 'If one of them', end = kind === 'last', duel = kind === 'duel', his = floor.toHim(nobody ? 'cuts someone at random.' : 'the dead choose who gets cut.', third, safe)
    if (!end && !duel && (!third || safe.includes(third))) return [[`If only one of ${you ? 'you' : 'them'} grabs it,`, 'they get the Knife.'], ['Otherwise,', his]]
    return [
      [`${B} leave it,`, end ? `${you ? 'you' : 'they'} both win.` : duel ? 'you each get a point.' : `${you ? 'you’re' : 'they’re'} both safe and ${third === 'you' ? 'you get' : `${third} gets`} cut.`],
      [`${O} grabs it,`, end ? 'that person wins.' : duel ? 'they get a point.' : 'they get the Knife.'],
      [`${B} grab it,`, end ? 'the dead win instead.' : duel ? 'the raccoon gets one.' : his],
    ]
  },
  // what happens if he ends up with it
  toHim: (what, third, safe) => `the raccoon gets it and ${what}${safe.length ? ` It can’t be ${list(safe, 'or')}, because of the oven mitt${safe.length > 1 ? 's' : ''}.` : third ? ' It could be any of the three.' : ''}`,
  drop: (n, o) => `${n} dropped the Knife, and it’s on the floor between ${o}.`, dropYou: (n, o) => `${n} dropped the Knife, and it’s on the floor between you and ${o}.`, dropMe: (o) => `You dropped the Knife, and it’s on the floor between ${o}.`,
  talk: 'Talk about it first, then each of you picks in secret.', wait: 'You can pick in', grab: 'Grab it', leave: 'Leave it', done: 'You’ve picked.', waiting: (n) => `Waiting for ${list(n)}.`,
  dead: 'Try to get them both to grab it.', deadWhy: (n) => `If they both grab it, ${n === 1 ? 'you win' : `all ${n} of you win`}.`, record: (n, told, meant) => (told ? `${n} ${wrote(told, meant)}.` : `${n} never wrote “I got you.”`),
  first: (t) => (t ? `First to three wins, and the loser has to ${t}. If the raccoon gets there first, you both do.` : 'First to three wins, even if it’s the raccoon.'), noTap: 'If you don’t pick, it counts as leaving it.',
  show: 'Let’s see who grabbed it.', gets: (n) => (n ? `${n} gets the Knife.` : 'You get the Knife.'), safe: (c, you) => `${you ? 'You’re' : 'They’re'} both safe, and ${c ? `${c} gets` : 'you get'} cut.`, his: 'So the raccoon gets it.', mitt: (c) => `${c === 'you' ? 'You have' : `${cap(c)} has`} an oven mitt on, so the raccoon gets it.`,
  point: { one: (n) => `One point for ${n}.`, both: 'You get a point each.', raccoon: 'The raccoon gets the point.' }, next: 'Next round',
  result: { one: (g, l) => `${g} grabbed it and ${list(l)} left it.`, both: 'They both left it.', bothYou: 'You both left it.', all: 'They both grabbed it.', allYou: 'You both grabbed it.', three: (g) => (g.length === 3 ? 'All three grabbed it.' : g.length ? `${list(g)} both grabbed it.` : 'Nobody grabbed it.') },
}
// how often somebody put "I got you" in writing, and how often it was true
function wrote(told, meant) { return `wrote “I got you” ${times(told)} and ${!meant ? (told === 1 ? 'didn’t mean it' : 'never meant it') : meant === told ? (told === 1 ? 'meant it' : 'meant it every time') : `only meant it ${times(meant)}`}` }

export const raccoon = {
  dead: 'Who should the raccoon cut?', deadSmall: (why) => `${why}, so the raccoon has the Knife. He cuts whoever gets the most votes.`,
  // why he's got it
  why: { handed: (n) => `${n} couldn’t do it`, unused: (n) => `${n} ran out of time`, tie: (you, left) => `${you ? 'You' : 'They'} both ${left ? 'left' : 'grabbed'} it`, three: (n) => (n === 0 ? 'Nobody grabbed it' : n === 2 ? 'Two of them grabbed it' : 'All three grabbed it') },
  you: (o) => `The raccoon has the Knife, and it could be ${list(['you', ...o], 'or')}.`, youAll: 'The raccoon has the Knife, and it could be anyone.', small: (why) => `${why}, so the dead are telling the raccoon who to cut.`, living: 'The raccoon has the Knife.', livingSmall: (o) => (o.length < 4 ? `It’ll be ${list(o, 'or')}.` : 'It could be anyone.'),
}

export const dead = {
  big: 'You got cut.', small: 'Pick one true thing to show everyone. It’ll go on all their phones as your last words.', show: 'Show everyone', more: (n) => `Show ${n} more`, none: 'Don’t show anything', nothing: 'There’s nothing to show this time.', lied: 'Lied to you', liedOther: 'Lied to someone else', saved: 'Tried to save you', didnt: 'Didn’t save you', other: 'Something else', honest: 'Nobody lied in writing this round.', feel: (n) => `Make ${n} feel bad`, mine: 'About you',
  job: 'You’re still playing, though. You save someone every round, you tell the raccoon who to cut when he gets the Knife, and at the end you help pick who wins.',
  pick: 'Who do you want up next?', pickSmall: 'The dead choose one person, and the raccoon pulls the other two out of the trash.', last: 'There are two people left, so next you vote for who wins.', back: 'Next round, one of the dead can come back to life.', first: 'You’re the first one in here.', company: (n) => `You’re in here with ${list(n)}.`,
  welcome: 'You’re in the trash now.', hush: 'You can tell the others anything you want, just don’t show them your phone.', nobody: 'Don’t show this to anyone who’s still alive.',
}
export const after = {
  cut: { knife: (b, c) => `${b} cut ${c}.`, floor: (c, you, me) => `${you ? 'You' : 'They'} both left the Knife, so ${me ? 'you' : c} got cut.`, raccoon: (c, chance) => (chance ? `The raccoon picked ${c} at random.` : `The dead told the raccoon to cut ${c}.`) },
  // what everybody’s last words come to, depending on what got shown. The last one’s for when nobody lied in writing. Maybe they did it to your face.
  explain: (n) => `${n} has some explaining to do.`, bow: (n, c) => `${n} really did try to save ${c}.`, guilt: (who, n) => `${n} saved ${who}, and ${who} cut them anyway.`, what: (n) => `Did ${n} tell you something different?`,
  picking: (n) => `${n} is choosing one true thing to show everyone.`, yell: 'We need another minute', yelling: (n, me) => `${list(me ? ['You', ...n] : n)} asked for another minute.`, words: (n) => `${n}’s last words:`, real: 'That’s really what happened.', none: (n) => `${n} didn’t want to show anything.`, you: 'Everyone can see what you did.', youNice: (c) => `Everyone can see you tried to save ${c}.`, youGuilt: (n) => `${n} saved you, and you cut them.`, says: (n) => `${n} said:`,
  names: (t) => `The next round starts ${at(t)}.`, next: (n) => (n.length === 1 ? `${n[0]} is picking who’s up next.` : 'The dead are picking who’s up next.'), three: 'There are only three of you left, so you’re all up next.', last: 'There are two people left. Next, the dead vote for who wins.', back: 'The raccoon is digging around in the wrong trash can.',
  quiet: 'A lot of people have stopped playing.', quietSmall: (t) => `So the last night’s been moved up to ${t}. Try to be there.`, still: (l) => `${list(l)} ${l.length > 1 ? 'are' : 'is'} still playing.`,
  wander: (n) => `${n} stopped playing, so now they’re dead.`, bye: (n) => `${n} had to leave, so they’re out of the game.`,
}
export const late = { wandered: 'You were gone too long, so you’re dead.', big: 'You joined late, so you start out dead.', small: 'You’re still playing. You can see what everyone really did, you save someone every round, and at the end you help pick who wins.', ok: 'Okay', door: (n) => `${n} wants to join. Let them in?`, ends: (n) => `${n} wants to join. If you let them in, that’s the end of this practice game.`, yes: 'Let them in', no: 'No', waiting: 'Someone in the game has to let you in. Hang on.' }
// Two people on one phone, because somebody hasn't got one, or their battery died.
export const friend = {
  none: 'Someone here doesn’t have a phone', name: 'What’s their name?', add: 'Add them',
  menu: 'Someone’s phone died', big: 'Whose phone died?', small: 'They can play on your phone. You’ll pass it back and forth, so no peeking.', give: (n) => `Hand the phone to ${n}.`, giveSmall: 'Don’t look while it’s their turn.', im: (n) => `I’m ${n}`, never: 'Never mind', whose: 'Whose turn is it on this phone?',
  asking: (n) => `Asking the others if that’s really ${n}.`, ask: (a, n) => `${a} says ${n}’s phone died and they want to share. Is that right?`, back: (n) => `${n} is back on their own phone.`, nope: (n) => `Someone said that’s not ${n}.`,
}
export const phone = { ask: (n) => `Someone on a new phone says they’re ${n}. Is that them?`, askYou: 'Someone on another phone says they’re you. Is that you?', yes: 'Yes', no: 'No', yesYou: 'Yes, move me to that phone', noYou: 'No, that’s not me', more: 'One more person has to say yes.', waiting: 'Asking the others if it’s really you.', mine: 'Yes, that’s me' }
// Games that run behind the rest of the day, or for days.
export const slow = { cutBy: (t) => `You have until ${t}. After that the raccoon decides.`, sooner: 'One night earlier', later: 'One night later', gone: 'While you were away', missed: 'See what', strip: 'A few things happened while you were away.', ok: 'Okay, I’m caught up', story: 'What’s happened so far', empty: 'Nothing’s happened yet.', tonight: 'It’s the last night, so you’ll play until someone wins.' }
export const tap = {
  ask: 'Notify me when it’s my turn', why: 'This game runs for a while, so you can get a notification when it’s your turn.', on: 'You’ll get a notification when it’s your turn.', off: 'Turn off notifications', test: 'Notifications are on. They’ll look like this.', busy: 'One second',
  no: 'Notifications are blocked for this site. You can turn them back on in your browser settings.', cant: 'This phone can’t get notifications from here, so keep the page open.', inside: 'This page is open inside another app, so it can’t send you notifications. Open it in Safari or Chrome instead.',
  keep: 'Add it to your Home Screen', ios: ['Tap the Share button. (If you don’t see it, look under the three dots.)', 'Tap “Add to Home Screen.”', 'Open the game from there. You’ll still be in the same game.'], iosWhy: 'iPhones only allow notifications if the game’s on your Home Screen.', kept: 'It’s on your Home Screen now.',
}
export const sound = { on: 'Turn the sound off', off: 'Turn the sound on' }
export const hold = { on: (n) => `${n} paused the game.`, nobody: 'Everyone left, so the game’s been paused.', go: 'Keep going', ask: 'Pause the game' }

// How somebody got cut, and who won, in one line. N turns somebody into their name, or into "you".
export const cutLine = (r, me, name, N) => (r.how === 'floor' ? after.cut.floor(name(r.cut), r.tie.who.includes(me), r.cut === me) : r.how === 'raccoon' ? after.cut.raccoon(N(r.cut), r.chance) : after.cut.knife(N(r.by, true), N(r.cut)))
export function winLine(res, duel, N, me) {
  const first = res.who[0], n = first && N(first, true), one = (l) => (n === 'You' ? l.replace('You wins', 'You win') : l)
  if (res.how === 'both') return end.both(row(res.who, N, true))
  if (res.how === 'dead') return duel ? end.raccoon : me && res.who.includes(me) ? end.dead : end.notdead
  return res.how === 'nobody' ? end.nobody : one(res.how === 'alone' ? end.alone(n) : end.one(n))
}
export const end = {
  one: (n) => `${n} wins!`, nhf: 'No hard feelings.', dead: 'The dead win, and that includes you!', notdead: 'The dead win.', losers: (n) => `They both grabbed the Knife, so everyone wins except ${list(n)}.`, both: (l) => `${l} both win!`, bothSmall: 'They both left the Knife on the floor.', bothYou: 'You both left the Knife on the floor.', alone: (n) => `${n} wins, because everyone else left.`, nobody: 'Everyone stopped playing, so the dead win.', raccoon: 'The raccoon wins.', oneSmall: (g, l) => `${g} grabbed the Knife and ${l} left it.`, saved: (n, [a, b]) => `The dead voted ${a} to ${b} for ${n}.`,
  stakeOne: (l, t) => `${l} has to ${t}.`, stakeBoth: (t) => `Nobody has to ${t}.`, stakeRaccoon: (t) => `You both have to ${t}.`,
  liedTo: 'Who lied to you in writing:', neverLied: 'Everyone who wrote “I got you” to you meant it.', all: 'See what everyone really did', allTitle: 'What everyone really did', again: 'Play again', againMine: 'Waiting for everyone else', send: 'Share the results', sent: 'Copied, now you can paste it anywhere.', sweep: 'This game gets deleted a week after it ends.', againWait: (n) => `${s(n, 'person wants', 'people want')} to play again`,
  liar: (n, told, meant) => `${n} lied the most. They ${wrote(told, meant)}.`, honest: (n) => `${list(n)} never lied in writing.`, quiet: (n) => `${list(n)} never put “I got you” in writing.`, knife: (n, k) => `${list(n)} cut ${s(k, 'person', 'people')}${n.length > 1 ? ' each' : ''}.`, raccoonCut: (k) => `The raccoon cut ${s(k, 'person', 'people')}.`, boring: 'Hardly anyone lied in writing this game.', loyal: (who, b, cut) => `${list(who)} saved ${b} every single time${cut ? `, and ${b} cut ${who.length > 1 ? who[0] : 'them'} anyway` : ''}.`, lied: (n, k) => `${n} got lied to the most, ${times(k)} in writing.`,
}

// One true thing, in words. N turns somebody into a name, or into "you" on their own phone.
export function fact(f, N) {
  const who = N(f.who, true), did = f.saved ? `tried to save ${N(f.saved)}` : 'didn’t save anyone'
  return f.broke.length ? `${who} told ${row(f.broke, N)} “I got you,” but ${did}.` : `${who} ${did}.`
}

// What happened, a line at a time, for somebody who wasn't looking.
export function story(e, N, when) {
  const n = (x) => N(x), c = (x) => N(x, true), me = (x) => N(x) === 'you'
  switch (e.k) {
    case 'names': return isT(e.up[0]) ? 'All three sides were up.' : (e.side ? `${SIDE[e.side]} had to cut one of its own people. ` : '') + (e.pick ? `The dead picked ${n(e.pick)}, and the raccoon pulled out ${row(e.up.filter((x) => x !== e.pick), N)}.` : `The raccoon pulled out ${row(e.up, N)}.`)
    case 'wrong': return `The raccoon opened the wrong trash can, and ${row(e.up, N)} were in it.`
    case 'back': return `${c(e.who)} came back from the dead.`
    case 'tie': return `${row(e.who, N, true)} tied, so the Knife went on the floor.`
    case 'floor': return e.how === 'one' ? `${c(e.grab[0])} grabbed it.` : e.how === 'both' ? (e.mitt ? `They both left it, but ${n(e.third)} had an oven mitt on, so the raccoon got it.` : 'They both left it.') : e.grab.length > 1 ? 'More than one of them grabbed it.' : 'Nobody grabbed it.'
    case 'knife': return `${c(e.who)} ${e.most ? 'got the most saves and ' : ''}got the Knife.`
    case 'handed': return `${c(e.who)} couldn’t do it, so the raccoon got the Knife.`
    case 'unused': return `${c(e.who)} ${isT(e.who) ? 'couldn’t agree' : 'ran out of time'}, so the raccoon got the Knife.`
    case 'moved': return sides.moved(c(e.who), SIDE[e.from], SIDE[e.to])
    case 'push': return sides.pushed
    case 'cut': return e.how === 'knife' ? `${c(e.by)} cut ${n(e.who)}.` : e.how === 'floor' ? `So ${n(e.who)} got cut.` : e.chance ? `The raccoon cut ${n(e.who)} at random.` : `The dead told the raccoon to cut ${n(e.who)}.`
    case 'favor': return favor.did(e.f, c(e.who), n(e.to))
    case 'shine': return favor.light.saw(c(e.who), e.round)
    case 'words': return e.words.fact ? `Last words: ${fact(e.words, N)}` : `${c(e.who)} didn’t show anything.`
    case 'last': return `It was down to ${row(e.up, N)}.`
    case 'wander': return me(e.who) ? 'You were gone too long, so you died.' : `${c(e.who)} stopped playing, so they died.`
    case 'bye': return `${c(e.who)} had to leave.`
    case 'late': return `${c(e.who)} joined late, so ${me(e.who) ? 'you' : 'they'} started out dead.`
    case 'joined': return `${c(e.who)} joined just in time.`
    case 'phone': return `${c(e.who)} switched phones.`
    case 'sooner': return `A lot of people stopped playing, so the last night got moved up${when ? ` to ${when}` : ''}.`
    case 'over': return { one: `${c(e.who[0])} won.`, saved: `The dead voted, and ${n(e.who[0])} won.`, both: 'They both left the Knife, so they both won.', dead: 'They both grabbed the Knife, so the dead won.', alone: `${c(e.who[0])} won, because everyone else left.`, nobody: 'Everyone stopped playing, so the dead won.' }[e.how]
  }
  return null
}

// What a notification says. Short, because it's on a lock screen, and never a secret.
const counted = (when) => (when ? `The saves get counted ${at(when)}.` : 'Open the game to pick.')
export const push = {
  names: (up, others, when) => (up ? ['You’re up!', `It’s you, ${list(others)} this round. Get people to save you.`] : ['Who are you saving?', `${list(others)} are up. ${counted(when)}`]),
  sides: (o, when) => ['Which side are you saving?', `You can save ${list(o, 'or')}. ${counted(when)}`],
  tcut: (line, mine) => (mine ? ['Your side got cut.', `${line} One of you has to go.`] : [line, 'Now they have to cut one of their own people.']),
  tieT: (o, when, dropped) => ['The Knife’s on the floor.', `${dropped ? `${dropped} dropped it, and it’s between your side and ${list(o)}` : `${list(['Your side', ...o])} tied`}. Vote to grab it or leave it${when ? ` by ${when}` : ''}.`], thirdT: (two) => ['The Knife’s on the floor.', `If ${list(two)} both leave it, your side gets cut.`],
  knifeT: (o, when, grabbed) => ['Your side has the Knife.', `You ${grabbed ? 'grabbed it' : 'got the most saves'}. Vote to cut ${list(o, 'or')}${when ? ` by ${when}` : ''}.`],
  riskT: (h, o, grabbed) => [`${h} has the Knife.`, `They ${grabbed ? 'grabbed it' : 'got the most saves'}, and they ${o.length === 1 ? `have to cut your side or ${o[0]}` : 'could cut your side'}.`],
  moved: (to) => [`You’re on ${to} now.`, 'You got moved, because every side needs at least three people.'],
  tonight: (up) => ['It’s the last night.', up ? 'It’s starting now, and you’re up.' : 'It’s starting now.'],
  wrong: (up, others) => (up ? ['You could come back to life!', 'Get people to save you.'] : ['The raccoon opened the wrong trash can.', `You can help bring back ${list(others, 'or')}.`]),
  hurry: (when) => ['You haven’t saved anyone yet.', `The saves get counted ${when ? at(when) : 'any minute now'}.`],
  hurryFloor: (o, when) => ['The Knife’s still on the floor.', `You and ${list(o)} have until ${when}. If you don’t pick, it counts as leaving it.`],
  hurryKnife: (o, when) => ['You still have the Knife.', `You have until ${when} to cut ${o.length > 3 ? 'someone' : list(o, 'or')}. After that the raccoon decides.`],
  tie: (o, when, dropped) => ['The Knife’s on the floor.', `${dropped ? `${dropped} dropped it, and it’s between you and ${list(o)}` : `You and ${list(o)} tied`}. Grab it or leave it${when ? ` by ${when}` : ''}.`], third: (two) => ['The Knife’s on the floor.', `If ${list(two)} both leave it, you get cut.`],
  knife: (o, when, grabbed) => ['You have the Knife.', `You ${grabbed ? 'grabbed it' : 'got the most saves'}. ${o.length > 3 ? 'You can cut anyone' : `You have to cut ${list(o, 'or')}`}${when ? ` by ${when}` : ''}.`],
  risk: (h, o, grabbed) => [`${h} has the Knife.`, `They ${grabbed ? 'grabbed it' : 'got the most saves'}, and they ${o.length === 1 ? `have to cut you or ${o[0]}` : o.length ? 'could cut you' : 'have to cut you'}.`],
  favor: (line, then) => [line, then], shine: (line) => [line, 'You can ask what they saw, but they might lie about it.'],
  raccoon: (when) => ['Who should the raccoon cut?', `He’s waiting for the dead to decide.${when ? ` You have until ${when}.` : ''}`],
  back: (n, me) => (me ? ['You’re back from the dead!', 'You have the Knife, and you can cut anyone.'] : [`${n} is back from the dead.`, 'They have the Knife, and they can cut anyone.']),
  cut: (line, me) => (me ? ['You got cut.', `${line} You can see who lied now, and you get to show everyone one thing.`] : [line, 'They’re dead now, so they can see who lied.']),
  words: (by, f, me) => (me ? [`${by} just showed everyone what you did.`, f] : [`${by}’s last words`, f]),
  last: (n, o, floor) => (o ? [`It’s down to you and ${o}.`, floor ? 'The Knife’s on the floor between you.' : 'The dead vote for who wins, so go talk to them.'] : [`It’s down to ${list(n)}.`, floor ? 'The Knife’s on the floor between them.' : 'You get to vote for who wins.']),
  lastTie: (n) => ['It’s a tie.', `The Knife’s on the floor between ${list(n)}. If they both grab it, the dead win.`],
  over: (line) => ['The game’s over.', line], sooner: (when) => ['The last night got moved up.', `A lot of people stopped playing, so it’s ${at(when)} now.`], soon: (when) => ['The last night is coming up.', `It’s ${at(when)}, and everyone should be there.`], late: ['You’re in!', 'You joined late, so you start out dead, but you still get to play.'],
  mail: (n, t) => [n, t], note: (n) => [`${n} sent you a note.`, 'Open the game to read it.'], lid: (n, t) => [`${n} wrote to the dead`, t],
  door: (n) => [`${n} wants to join.`, 'Someone in the game has to let them in.'], claim: (n, me) => (me ? ['Is this you?', 'Someone on another phone says they’re you.'] : [`Is this ${n}?`, `Someone on a new phone says they’re ${n}.`]),
}
