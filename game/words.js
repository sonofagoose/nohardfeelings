// Nearly every word in the game, in one place, so the screens, the notifications and the rulebook all say it the same way.
// A few plain buttons ("Okay," "Send") are typed where they're used.
//
// Voice: cute meets absurdly gnarly. Blunt, funny, a little feral—like friends roasting each other around a coffee table.
// Your phone hosts: it calls the shots, tracks the sealed votes and Receipts, and gets out of the way so the living room can burn.

export const list = (a, and = 'and') => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${and} ` + a[a.length - 1])
// The same, but whoever's phone it is comes first: "You and Ray", "you, Kelsey and Wes". N turns somebody into a name, or into "you".
export const row = (ids, N, cap) => { const me = (x) => N(x) === 'you'; return list([...ids.filter(me), ...ids.filter((x) => !me(x))].map((x, i) => N(x, cap && !i))) }
export const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const s = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`
// "at noon", but "tomorrow at noon"
export const at = (t) => (/^(\d|noon|midnight)/.test(t) ? `at ${t}` : t)
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four']
const num = (n) => WORD[n] || String(n), many = (n) => (n === 1 ? 'one person' : `${num(n)} people`), cap = (x) => x[0].toUpperCase() + x.slice(1)

export const GOT = '“I got your back, twin”'
export const TITLE = 'No Hard Feelings'

export const home = {
  big: ['No', 'Hard', 'Feelings'],
  line: 'A cutthroat party game for 2 to 24 trash-tier friends. Everyone plays on their own phone.',
  start: 'Start a game', startSub: 'or test it solo first', join: 'Join a game', how: 'How to play', back: (code) => `Back to your game (${code})`,
}
// Pretend people. They sit in the empty seats, so you can try the whole game by yourself first, or make up the numbers.
export const pretend = {
  start: 'Practice with pretend people', startSub: 'see how a whole game plays out', add: 'Add pretend people', tag: 'pretend', big: 'Practice game',
  how: 'Pretend people', fewer: 'One fewer', more: 'One more',
  why: (n) => (n < 5 ? 'With 6 of them you’ll see nearly everything.' : n < 8 ? 'That’s enough to see nearly everything.' : 'With this many there are sides, too.'), go: 'The pretend people leave the second someone real joins.',
  about: (n, m) => `A practice game with ${n} people takes about ${m} minutes, or less if you skip ahead.`,
  // The strip across the top while you're practicing. It's the room: who's saying what, and whose phone you've picked up.
  whose: 'Whose phone?', yours: 'Yours', skip: 'Skip ahead',
  room: 'Up here is what people in the room are yelling out loud. Tap a name to peek at their phone.', apart: 'Nobody’s in the same place in this one, so it all happens on the phones. Tap a name to see theirs.', some: 'Table talk from pretend players shows up here.',
  says: (who, to, dead) => `${who}${dead ? ' (Afterparty)' : ''}${to ? ` to ${to}` : ''}:`,
  // Everything that can happen, ticked off as it does.
  list: 'What you’ve seen so far', seen: (a, b) => (a === b ? 'You’ve seen everything that can happen.' : `You’ve seen ${a} of the ${b} things that can happen.`), again: 'Play again and they’ll steer toward the rest.',
  ask: 'Want to see something specific? Tap it and they’ll try to make it happen.', soon: 'They’ll trigger it as soon as they can.', own: 'That one’s your Favor, so it’s on you.', favors: 'Favors',
  can: {
    share: 'You both leave the Knife.', take: 'One of you grabs it.', clash: 'You both grab it.',
    sideknife: 'A side takes the Knife and votes on who to stab.', sidecut: 'A side gets cut and has to stab one of its own.', sidetie: 'Two sides tie.', moved: 'Someone has to switch sides.', push: 'Not enough people left for sides.',
    most: 'Someone gets the most votes and takes the Knife.', one: 'Two people tie, and one grabs the Knife.', leave: 'Two people tie, call a truce, and the third gets cut.', grabs: 'Two people tie, and both grab it.', handed: 'Someone chicken-outs and hands the Knife to the raccoon.',
    mine: 'You get the Knife.', cutyou: 'You get sent to the Afterparty.', flip: 'Halfway through, the table flips to the Afterparty.', leak: 'Someone in the Afterparty drops a verified Receipt.', pick: 'The Afterparty picks who’s on the board next.', back: 'The raccoon opens the wrong trash can.', late: 'Someone joins late.', vote: 'The Afterparty votes for the winner.', votetie: 'The final vote ties, so the Knife hits the floor.',
  },
}
// A round that doesn't count, for real people who'd rather try it before they play it.
export const trial = { ask: 'Practice round first', strip: 'Practice round—none of this counts yet.', next: 'Practice round’s over. Everybody’s back in the trash, and now it’s for real.' }
export const nopes = {
  charger: 'Nobody else is left to vouch for them, so they’ll have to use their own phone.', noname: 'Type your name first.', taken: 'Someone already grabbed that name. Is that you on another phone?', raccoon: 'That name’s taken by the game. Pick another one.', oddname: 'That name will confuse everybody. Pick another one.',
  full: 'This game is maxed out at 24 people.', crowd: 'A few people are already knocking. Try again in a minute.', alone: 'You need at least one other person to start.', nocode: 'No game with that code. Check the spelling and try again.', slow: 'Too many wrong codes. Wait ten minutes and try again.',
  late: 'Too late, the game already moved on.', counted: 'Too late, the votes are already locked.', yourself: 'You can’t trust yourself with the Knife.', yourside: 'You can’t vote for your own side.', nosave: 'You don’t get a vote—the Afterparty runs the votes now.', waitflip: 'Not yet—the Afterparty takes over voting at the Flip.', theirs: 'Not your side, so you’re just watching this one.', talk: 'Hold on—talk it out first.', beg: 'Not yet. Let them beg for their life first.', pantryCut: 'Nobody gets stabbed while they’re in the pantry.', onlyyou: 'Everyone else already passed, so you’re reading.', once: 'You already burned that.', alive: 'Only the Afterparty can do that.', again: 'You can’t throw the same person on the board twice in a row.',
  host: 'Only the person who started the game can do that.', hold: 'The game’s paused. Tap “Keep going” to resume.', fast: 'Easy, turbo. Wait a second and try again.', empty: 'Type something first.', magnet: 'Someone already took that magnet.', finale: 'Pick a night between one day and three weeks from now.', kicked: 'The host booted you from the lobby.', gone: 'That game ended and got tossed out.', nodoor: 'Nobody let you in. Text someone at the table.', noclaim: 'They said that wasn’t you. Text someone at the table.', signedout: 'You moved to another phone, so this one’s signed out.', net: 'Lost connection. Reconnecting…', odd: 'That didn’t work. Try again.', early: 'Can’t do that yet.', nobody: 'This phone isn’t in that game.', fullmail: 'Too many notes in this game—talk out loud instead.',
  selfish: 'Favors only work on someone else.', nofavor: 'You don’t have a Favor left.', notnow: 'You can’t use that right now.', noknife: 'Wait until someone actually has the Knife.', nomitt: 'The oven mitt only fits someone on the cutting board right now.', twice: 'Someone already hit them with that.', dark: 'Wait until after the first count—there are no Receipts yet.', seesall: 'They’re already in the Afterparty; they can see every Receipt.',
  tape: 'You’ve got duct tape over your mouth—no notes or Receipt drops until someone gets cut.', glued: 'Your magnet’s superglued down. No take-backs.', pantry: 'They’re locked in the pantry. No notes until they come out.',
}

const howLong = (m) => { const h = Math.round(m / 30) / 2; return m === 30 ? 'about half an hour' : m < 55 ? `about ${m} minutes` : m < 65 ? 'about an hour' : m < 100 ? 'about an hour and a half at most' : m < 120 ? 'about an hour and three quarters' : `about ${Math.floor(h)}${h % 1 ? ' and a half' : ''} hours` }
export const lobby = {
  go: 'Scan this to get in the trash', type: (site) => `Or go to ${site} and type:`, inn: 'You’re in the trash!', show: 'Flash this to anyone still joining.',
  alone: 'Just you in the can so far.', waiting: (host) => `Waiting for ${host} to kick it off.`,
  where: 'Are you all in the same place?', yes: 'Yes', no: 'No', call: 'A group call counts.',
  about: (n, m) => `With ${n} people ${n >= 9 ? 'there are three sides, and ' : ''}it takes ${howLong(m)}.${n >= 13 ? ' You can do other things in between.' : ''}`,
  days: (n, when) => `With ${n} people in different places, someone gets cut every day until the last night, which is ${when}. Everyone should show up for that one.`,
  start: 'Start', startSub: 'once everyone’s in', send: 'Send the join link', more: 'More', magnet: 'Tap your magnet to swap it',
  stake: 'The loser has to', stakes: ['do the dishes', 'make the coffee', 'take out the trash', 'buy the milkshakes'], pride: 'nothing, just pure ego',
  two: 'With two people it’s a quick standoff. First to three points wins.',
}

// Somebody who isn't in the room with everybody else. Nobody else ever sees any of this.
export const room = {
  ask: 'Are you in the same room as everyone else? (A group call counts.)', yes: 'Yes', no: 'No', isnt: 'not in the room',
  not: 'I’m not in the room with everyone', far: 'Since you’re remote, you’ll type what everyone else yells across the room.', now: 'I’m in the room now', leave: 'I’m leaving the room but still playing',
}

// One person tells everybody this, once, in these words or their own. The rulebook starts with the exact same lines.
export const reading = [
  'Everyone here is trash. Each round, the raccoon hauls three of us onto the cutting board.',
  'We each cast a sealed vote for who we trust with the Knife. You can’t vote for yourself.',
  'Whoever gets the most votes takes the Knife and has to stab one of the other two—after a short clock for them to beg, bribe, and bullshit for their life.',
  'Talk first. Make deals. Look three people in the eye and swear “I got your back, twin.” Nobody sees the Receipts until somebody’s dead.',
  'Whoever gets cut goes to the Afterparty, where the Receipts come out. The dead can spill the truth, lie through their teeth, and drop one verified Receipt whenever they want.',
  'Halfway through, the table flips—the Afterparty takes over the votes, and the living can only plead.',
  'You each get one Favor for the whole game, and you can only use it on someone else.',
  'When two people are left, the dead vote for who wins. So try not to be a dick when you stab your friends. No hard feelings.',
]
// Nine or more of you and there are sides, so there's one more line, straight after the third.
const SIDES_LINE = 'There are a lot of us, so we start out on three sides. Vote for a side that isn’t yours, and the side that gets cut has to stab one of its own.'
export const readingFor = (n) => (n >= 9 ? [...reading.slice(0, 3), SIDES_LINE, ...reading.slice(3)] : reading)
export const read = {
  big: 'Read this out loud.', done: 'Okay, let’s get messy', pass: 'Make someone else read', pretend: 'In a real game, one of you reads this out loud.', fresh: (n) => `${list(n)} ${n.length > 1 ? 'haven’t' : 'hasn’t'} played before, so read this out loud.`,
  got: (n) => `${n} is reading the rules.`, small: 'Takes a minute.', here: 'Read it here instead', rerun: (n) => `${list(n)} ${n.length > 1 ? 'haven’t' : 'hasn’t'} played before, so everybody’s hearing it again.`, foryou: 'First time? This one’s for you.',
  alone: { big: 'Here’s the deal.', ok: 'Got it' }, same: (n) => `${n} is reading this to the room, so here it is on your screen too.`,
}
// Notes. The one thing a phone's better at than a mouth: nobody else hears it.
// Two things can go in writing with one tap, and the game holds Receipts on those. Anything else, yell it or type it.
export const notes = {
  chip: 'Notes', title: 'Notes', sub: 'Slip someone a private note. Nobody else sees it.', writing: 'Put it in writing (creates a Receipt):', got: 'I got your back, twin.', spare: 'I won’t cut you.',
  means: 'Put it in writing and the Afterparty can prove you lied.',
  to: (n) => `Write to ${n}`, dead: 'Write to the Afterparty', all: 'Write to everyone', back: 'Reply to everyone', send: 'Send', sent: 'Sent', none: 'Nothing here yet.',
  taped: 'You’ve got duct tape on—no talking, no notes, no Receipt drops.', deadRead: 'The Afterparty can read what you send here, and you can’t see their chat.',
}

// What the sticky clock at the top is counting down to. Long ones say a time of day (t) instead. whose is "You have", "Ray has".
export const clock = (stage, whose, t) => {
  const on = !t ? ' in' : at(t) === t ? '' : ' at'
  return {
    pantry: 'Pantry ends' + on,
    beg: 'Knife unlocks' + on,
    talk: 'Grab/Leave unlocks' + on,
    save: 'Counting votes' + on,
    votes: 'Counting votes' + on,
    after: 'Next' + on,
    end: 'Final vote' + on,
    again: 'Next round' + on,
    rest: 'Last night is',
  }[stage] ?? `${whose}${t ? ' until' : ''}`
}
// What goes right after the number while somebody's begging, so it reads as one sentence: "16" "seconds to beg for your life."
const secs = (n) => (n > 59 ? '' : n === 1 ? 'second ' : 'seconds ')

// What somebody did to somebody else over the whole game, for the last two and the people voting on them.
const deeds = (d, them) => list([d.cut === 'knife' && `stabbed ${them}`, d.lied && `lied to ${them} in writing${d.lied > 1 ? ` ${times(d.lied)}` : ''}`, d.saved && `trusted ${them} with the Knife ${times(d.saved)}`].filter(Boolean))

const RULE = 'Most sealed votes takes the Knife and stabs one of the other two.'
export const save = {
  up: { big: 'You’re on the cutting board!', picked: 'The Afterparty threw you onto the board.', small: (o, rule) => `It’s you, ${list(o)} on the board.${rule ? ` ${RULE}` : ''}`, one: 'You still cast a sealed vote—just not for yourself.' },
  not: { big: 'Who do you trust with the Knife?', picked: (n) => `The Afterparty put ${n} on the board.`, small: RULE, one: 'Swear loyalty to all three if you want. Only the Afterparty sees the Receipts.' },
  // Pre-Flip dead (waiting in the Afterparty) vs. Post-Flip living (stripped of voting rights) vs. Post-Flip dead (in charge!)
  deadWait: { big: 'You’re in the Afterparty.', small: (left) => (left === 1 ? '1 more cut until the Flip—then you take over the votes.' : `${left} more cuts until the Flip—then you take over the votes.`), tip: 'Stir the pot out loud, or drop your 1 verified Receipt to blow up a deal.' },
  deadVote: { big: 'The Afterparty votes now. Who gets the Knife?', small: 'The living don’t get a vote anymore. Make them sweat.' },
  livingFlipped: { big: 'The table flipped. The Afterparty votes now.', upBig: 'You’re on the board—and the Afterparty holds the votes.', small: 'Living players don’t vote anymore. Plead, bribe, and spend your Favors.' },
  dead: 'You’re in the Afterparty, and your vote still counts on this one.',
  back: { up: 'You could crawl out of the Afterparty!', big: 'Who are you dragging back to life?', small: 'Most votes comes back alive, takes the Knife, and can stab ANYONE. Everybody votes on this one.', raccoon: 'The raccoon cracked open the wrong trash can.', in: (l) => `Three ghosts fell out: ${l}.`, dead: 'Remember: they’ve already seen all the Receipts.' },
  // the last two. The Afterparty votes for who wins.
  last: {
    big: (u) => `Who deserves to win, ${list(u, 'or')}?`, small: 'Most votes wins the whole game, and every ballot goes public.', tie: 'If it’s a tie, the Knife hits the floor between them. If they both grab it, the Afterparty wins instead—including you.', alone: 'You’re the only ghost voting. Crown whoever you want.',
    you: (o) => `Final two: you and ${o}. The Afterparty picks the winner.`, cut: (l) => (l.length ? `You stabbed ${list(l)}, and now you need ${l.length > 1 ? 'their votes' : 'their vote'}.` : 'Your hands are clean—you didn’t stab any of them.'), one: 'No vote for you two. Start groveling.', wait: (n) => (n.length === 0 ? 'Every ghost has voted—still time to flip them.' : n.length > 3 ? `${n.length} ghosts haven’t voted yet.` : `Waiting on ${list(n)}.`),
    save: 'Vote', done: 'Vote locked in.', saved: (n) => `Voted for ${n}.`,
    did: (d) => { const l = deeds(d, 'them'), how = { floor: 'You called a truce on the floor and left them for the raccoon.', handed: 'You handed the Knife to the raccoon, and he took them out.' }[d.cut]; return how ? how + (l ? ` You also ${l}.` : '') : l ? `You ${l}.` : 'You never gave them the Knife.' },
    toYou: (d) => { const l = deeds(d, 'you'), how = { floor: 'Called a truce on the floor and left you for the raccoon.', handed: 'Handed the Knife to the raccoon, and he took you out.' }[d.cut]; return how ? how + (l ? ` Also ${l}.` : '') : l ? `${cap(l)}.` : 'Never gave you the Knife.' },
  },
  save: 'Trust with knife', done: 'Sealed vote in.', picked: 'Picked',
  tips: { 2: 'Want to look honest? Let them watch you tap—you can always swap it right after.', 3: 'Ask all three who they’re stabbing before you lock anything in.', 4: 'Tap any name to open their Rap Sheet or slip a private note.' },
  twice: (n) => `${n ? `${n}’s` : 'Your'} vote counts twice this round.`, glued: 'Your magnet’s superglued down—everyone sees your pick and you can’t change it.', glue: 'Someone superglued your magnet. Everyone will see your vote and you can’t change it.', stuck: (n) => (n ? `${n}’s magnet is glued here.` : 'Your magnet is glued here.'), saved: (n) => `Trusted ${n} with the Knife.`, change: 'Change',
  waiting: (n) => (n.length === 0 ? 'Everyone’s voted. Still time to flip.' : n.length > 3 ? `Waiting on ${n.length} more votes.` : `Waiting on ${list(n)}.`),
  waitingDead: (n) => (n.length === 0 ? 'The Afterparty’s votes are in. Still time to beg.' : n.length > 3 ? `Waiting on ${n.length} ghosts.` : `Waiting on the Afterparty (${list(n)}).`),
  onyou: 'Everyone’s waiting on you.', lastcall: 'All votes are in—last chance to flip someone.', nowait: 'Everyone else is locked in. Pick fast.', sigh: 'Everybody’s yelling and nobody’s voting. The raccoon’s giving you one more minute.',
}

export const flip = {
  big: 'THE FLIP.',
  sub: 'Half the table is dead. The Afterparty runs the votes now.',
  living: 'Living players don’t vote anymore. Beg, bribe, and burn your Favors.',
  dead: 'You’re in charge now. Pick who gets the Knife—and keep your Receipts close.',
  ok: 'Let’s go',
}

export const receipt = {
  chip: 'Receipts', title: 'The Receipts', sub: 'Every sealed vote so far—and every broken “I got your back, twin.”',
  drop: 'Drop Receipt', ask: 'Blast this Receipt to every phone? You only get one all game.', yes: 'Drop it', no: 'Hold it',
  stamp: 'LEAKED', badge: 'RECEIPT DROPPED',
  by: (n) => `Dropped by ${n}`, exposed: 'You just got exposed.',
  left: '1 Receipt drop left (use anytime)', spent: 'You already dropped your Receipt',
  taped: 'Duct-taped—wait until someone gets cut to drop a Receipt.',
  empty: 'No Receipts yet. Wait for the first count.',
  btn: (left) => (left ? 'Open Receipts · 1 drop left' : 'Open Receipts'),
  none: 'Everyone who voted is listed below—tap any row to expose them.',
}

export const vibe = ['Twin', 'Sus', 'Dead to me']
export const vibeLabel = 'Private gut check (only you see this)'

export const count = {
  told: (n) => `${cap(many(n))} wrote “I got your back, twin.” Let’s see who’s full of shit.`, big: 'The raccoon’s counting the votes.', votes: 'The raccoon’s counting the votes.', small: 'Each magnet is one sealed vote.', most: (n) => `${n} got the most votes and takes the Knife.`, you: 'You got the most votes. The Knife is yours.', tie: (l) => `${l} tied—the Knife hits the floor.`,
  dead: 'You see every Receipt. The living are flying blind.', deadNear: 'You see every Receipt—tilt your screen away from the living.', back: (n) => (n ? `${n} crawled back out of the Afterparty!` : 'You’re back from the dead!'), coin: (n) => `${list(n)} tied, so the raccoon picked one at random.`,
  wins: (n) => `${n} takes the crown!`, winsYou: 'You got the votes. You win!', each: (a, b) => `${a} voted for ${b}.`, open: 'All final votes are public.', twice: (l, n, last) => `${l} had ${n > 1 ? 'second magnets' : 'a second magnet'}, so ${/^You(,| |$)/.test(l) ? 'your' : 'their'} vote${n > 1 ? 's' : ''} counted twice.`,
}

// Your phone only knows what went through it. If nobody used written pledges, stay completely out of the way!
const meantIt = (told, meant) => (meant === told ? `they ${told === 2 ? 'both' : 'all'} meant it` : !meant ? `${told === 2 ? 'neither' : 'none'} of them meant it` : `only ${num(meant)} of them meant it`)
const said = (told, meant) => (!told ? '' : `${cap(many(told))} wrote “I got your back, twin,” ${told === 1 ? (meant ? 'and actually meant it' : 'and straight-up lied') : `${meant === told ? 'and' : 'but'} ${meantIt(told, meant)}`}.`)
export const knife = {
  big: (o) => (o.length === 2 ? `You have the Knife. Who are you stabbing, ${list(o, 'or')}?` : o.length === 1 ? `You have the Knife, and ${o[0]} is the only one left.` : 'You have the Knife—stab anyone you want.'), backBig: 'Back from the Afterparty! Stab anyone still breathing.', mitt: (n) => `${list(n)} ${n.length > 1 ? 'are' : 'is'} wearing an oven mitt—can’t be cut.`,
  said, let: (n, one = 'them') => `${secs(n)}for ${one} to beg for their life.`, ready: 'When you’re ready,', tap: 'tap a name on the cutting board.', tapOne: 'tap a name.', cut: (n) => `Stab ${n}`, sure: (n) => `Send ${n} to the Afterparty?`, no: 'Not yet',
  hand: 'Too messy—hand the Knife to the raccoon', handWarn: (nobody, can) => (!nobody ? 'Then the Afterparty picks who gets cut—and it can be you.' : can.length > 1 ? 'He’ll stab one of the three of you at random—could be you.' : `He’ll pick ${list(['you', ...can], 'or')} at random.`), handYes: 'Hand it over',
}
// The other thing that can go in writing, for whoever's up. Free, like everything else anybody says.
export const deal = {
  spare: 'I won’t cut you.',
  yours(d, name) { const to = Object.keys(d).map(name); return to.length ? `You put in writing to ${to.length === 2 ? 'both ' : ''}${list(to)}: “I won’t cut you.”` : '' },
  kept({ from, cut, name, me, how }) {
    const f = `${name(from)} put “I won’t cut you” in writing,`
    return cut === me ? (how === 'knife' ? `${f} and stabbed you anyway.` : `${f} and technically kept it—the raccoon did you in.`) : how === 'knife' ? `${f} and actually kept it.` : null
  },
}
// The Rap Sheet about one person: what your phone knows, plus leaked Receipts and your private gut check.
export const know = {
  title: (n) => `${n}’s Rap Sheet`, dead: (n) => `${n}’s Receipts`, nothing: 'Clean slate so far.',
  got: (h) => (!h ? 'Wrote “I got your back, twin.”' : h.said.length === 1 ? `Wrote “I got your back, twin” ${h.meant ? 'and meant it' : 'and lied'}.` : `Wrote “I got your back, twin.” ${cap(many(h.said.length))} did that round, and ${meantIt(h.said.length, h.meant)}.`),
  spare: 'Wrote “I won’t cut you.”', knife: (n) => `Took the Knife and stabbed ${n}.`, handed: 'Choked and handed the Knife to the raccoon.', unused: 'Held the Knife until time ran out.', chop: (n) => `Their side held the Knife; they voted to ${n ? `cut ${n}` : 'hand it to the raccoon'}.`, grab: 'Grabbed the Knife off the floor.', leave: 'Left the Knife on the floor.', back: 'Crawled back out of the Afterparty.', proof: (n, you) => (you ? 'You dropped this Receipt.' : `Receipt dropped by ${n}.`), more: 'Show more', round: (n) => `Round ${n}`,
}
export const risk = {
  big: (h, o) => (o.length === 1 ? `${h} has to stab you or ${o[0]}.` : `${h} has the Knife and can stab anyone.`), ten: (n) => `${secs(n)}to beg for your life.`, now: (h) => `${h} can drop the blade any second now.`, over: 'The Knife is hovering over YOUR name.', overOther: (n) => `The Knife is hovering over ${n}.`,
  mitt: (h, o) => `You’ve got an oven mitt on—${h} has to stab ${o}.`, mittSmall: 'You’re untouchable this round.', bare: (h, o) => `${o} has an oven mitt on—${h} has to stab you.`, bareSmall: 'Get someone to put a mitt on you too and they cancel out.',
  pantry: 'Pantry lock—nobody gets cut until they come out.',
}
export const watch = { big: (h, o) => (o.length < 3 ? `${h} has to stab ${list(o, 'or')}.` : `${h} has the Knife and can stab anyone.`), ten: (n, one = 'them') => `${secs(n)}for ${one} to beg.`, small: 'You’re safe in the trash this round.', dead: 'You see all the Receipts. Stir the pot—or drop your Receipt right now.' }

// One favor each. Everybody can see whose is whose, and it only works on somebody else.
const yours = (x) => (x === 'you' ? 'your' : /^(Checks|Stripes|Dots)$/.test(x) ? `${x}’` : `${x}’s`)
export const favor = {
  law: 'You can only use it on someone else.', chip: 'Your Favor', top: (n) => `Your Favor is ${n[0].toLowerCase() + n.slice(1)}. Tap it at the top to see what it does.`, one: 'One per game. Get cut before you spend it and it dies with you.', who: 'Who gets it?', sure: 'Do it', wait: 'Not yet', gone: 'used', lost: 'lost',
  short: { mitt: 'Oven mitt', light: 'Flashlight', magnet: 'Second magnet', glue: 'Superglue', pantry: 'Pantry', butter: 'Butter', tape: 'Duct tape' },
  name: { mitt: 'The oven mitt', light: 'The flashlight', magnet: 'A second magnet', glue: 'The superglue', pantry: 'The pantry', butter: 'The butter', tape: 'The duct tape' },
  does: {
    mitt: 'Slap this on someone on the cutting board—they can’t be cut this round.',
    light: 'Hand this to a living player so they can peek at one round’s Receipts.',
    magnet: 'Give this to someone and their next vote counts twice.',
    glue: 'Glue an active voter’s magnet down—everyone sees their vote and they can’t change it.',
    pantry: 'Shove someone into the pantry with whoever holds the Knife for twenty private seconds.',
    butter: 'Butter the Knife holder’s fingers. Normal round: hits the floor between the other two. Wrong Trash Can: the raccoon grabs it.',
    tape: 'Tape someone’s mouth shut until someone gets cut—no talking, no notes, no Receipt drops.',
  },
  late: { magnet: 'Give this to someone in the Afterparty and their final vote counts twice.', glue: 'Glue a ghost’s magnet down—everyone sees their final vote and they can’t change it.', tape: 'Tape someone’s mouth shut until the game’s over—no talking, no notes, no Receipt drops.' },
  what: (k, last) => (last && favor.late[k]) || favor.does[k],
  when: { mitt: 'Use on someone on the board, any time before the cut.', light: 'Use after the first count.', magnet: 'Use any time.', glue: 'Use while people are voting.', pantry: 'Use once someone else holds the Knife.', butter: 'Use once someone else holds the Knife.', tape: 'Use any time.' },
  small: { mitt: 'If everyone at risk wears one, they cancel out.', light: 'They can spill what they saw—or lie about it.', magnet: 'Works on the Afterparty too (especially after the Flip).', glue: 'The only way to force an honest vote.', pantry: 'Nobody else can talk or send notes to them until the timer hits zero.', butter: 'If the other two call a truce and leave it, the butter-fingered holder gets cut. On Wrong Trash Can, the raccoon grabs it.', tape: 'They can still point dramatically.' },
  ask: { mitt: (n) => `Put the oven mitt on ${n}?`, light: (n) => `Hand ${n} the flashlight?`, magnet: (n) => `Give ${n} a second magnet?`, glue: (n) => `Superglue ${yours(n)} magnet down?`, pantry: (n, h) => `Shove ${n} into the pantry with ${h}?`, butter: (n) => `Butter ${yours(n)} fingers?`, tape: (n) => `Duct-tape ${n}?` },
  did: (f, by, to, h) => ({ mitt: `${by} slapped the oven mitt on ${to}.`, light: `${by} handed ${to} the flashlight.`, magnet: `${by} gave ${to} a second magnet.`, glue: `${by} superglued ${yours(to)} magnet down.`, pantry: h === by || (by === 'You' && h === 'you') ? `${by} dragged ${to} into the pantry.` : `${by} shoved ${to} into the pantry${h ? ` with ${h}` : ''}.`, butter: `${by} buttered ${yours(to)} fingers.`, tape: `${by} duct-taped ${to}.` })[f],
  then: (f, to, last, long, back) => ({ mitt: `${cap(to)} can’t be cut this round.`, light: to === 'you' ? 'Pick a round to inspect.' : `${to} gets to peek at one round’s Receipts.`, magnet: `${cap(yours(to))} next vote counts twice.`, glue: to === 'you' ? 'Everyone can see your vote.' : `Everyone can see who ${to} votes for.`, pantry: `They get ${long ? 'up to an hour' : 'twenty seconds'} alone.`, butter: back ? 'The raccoon grabbed it!' : 'The Knife hit the floor.', tape: `${cap(to)} is silenced until ${last ? 'the game’s over' : 'someone gets cut'}.` })[f],
  light: { big: 'You’ve got the flashlight.', small: 'Pick one counted round to see the Receipts. Nobody else sees your screen.', keep: 'Use it now or save it for later.', round: (n, up, cut) => `Round ${n}: ${list(up)}.${cut ? ` ${cut} got cut.` : ''}`, title: (n) => `Round ${n} Receipts`, saw: (who, n) => `${who} shined the flashlight on round ${n}.`, looking: (who, n) => `${who}${who === 'You' ? '’re' : ' is'} checking round ${n} with the flashlight.`, pick: 'Pick a round', saved: (a, b) => `${a} trusted ${b} with the Knife.`, hush: 'Say whatever you want about what you saw—just don’t flash your phone.', again: 'From your flashlight' },
  pantry: {
    you: (o, long, by) => `${by ? `${by} shoved you and ${o}` : `You and ${o} are`} in the pantry—${long ? 'up to an hour' : '20 seconds'} alone.`,
    them: (a, b, by) => `${by ? `${by} shoved ${a} and ${b}` : `${a} and ${b} are`} into the pantry.`,
    small: 'Out in', nocut: 'Knife’s frozen until they come out.', long: 'Up to an hour alone.', days: 'Multi-day game, so they get up to an hour.',
  },
  taped: 'You’re duct-taped.', tapedSmall: (last) => `No talking, no notes, no Receipt drops until ${last ? 'the game’s over' : 'someone gets cut'}. Pointing is still legal.`,
  grave: (l) => `Favors taken to the grave: ${list(l)}.`, has: (n, f) => `${n}’s ${f}`,
}

// ---------- sides ----------
export const SIDE = { T0: 'Checks', T1: 'Stripes', T2: 'Dots' }
export const has = (o, k) => Object.prototype.hasOwnProperty.call(o || {}, k)
export const isT = (id) => has(SIDE, id)
const TRULE = 'The side with the most votes takes the Knife and cuts one of the other two.'
export const sides = {
  deal: { big: (n) => `With ${num(n)} of you, there are three sides.`, you: (t, w) => `You’re on ${t} with ${list(w)}.`, same: 'Everyone with this pattern is on your side.', small: 'Vote for a side that isn’t yours. The side with the most votes takes the Knife and cuts another side—and that side has to stab one of its own.', dead: 'You’re in the Afterparty, so you have no side.', ok: 'Got it', chip: (t) => `Side: ${t}` },
  save: { big: 'Which side do you trust with the Knife?', small: TRULE, one: 'Whichever side gets cut has to stab one of its own.', own: 'That’s your side—you can’t vote for it.', with: (w) => (w.length ? list(['You', ...w]) : 'Just you') },
  count: { you: 'Your side got the most votes and takes the Knife.', tieYou: (o) => `${list(['Your side', ...o])} tied—the Knife hits the floor.` },
  knife: {
    big: (o) => (o.length === 2 ? `Your side has the Knife. Who are you cutting, ${list(o, 'or')}?` : o.length === 1 ? `Your side has the Knife and has to cut ${o[0]}.` : 'Your side has the Knife.'),
    small: 'Everyone on your side votes in secret. Tie goes to the raccoon—and he can cut your side.', cut: (n) => `Cut ${n}`, tapped: (n) => (n === 'raccoon' ? 'You voted to hand it to the raccoon.' : `You voted to cut ${n}.`), of: (n, of) => `${n} of ${of} voted.`, change: 'You can still switch.', hand: 'Hand it to the raccoon', by: (t) => `Your side has until ${t}.`,
    handWarn: (nobody, can) => (!nobody ? 'Then the Afterparty picks which side gets cut—could be yours.' : can.length > 1 ? 'He’ll pick one of the three sides at random—could be yours.' : `He’ll pick ${list(['your side', ...can], 'or')} at random.`),
  },
  risk: { big: (h, o) => `${h} has to cut your side or ${o}.`, small: 'If they pick your side, one of you hits the Afterparty.', mitt: (h, o) => `Your side has an oven mitt on—${h} has to cut ${o}.`, bare: (h, o) => `${o} has an oven mitt on—${h} has to cut your side.`, any: (h) => `${h} has the Knife and could cut your side.`, tapped: (n, of) => `${n} of ${of} voted.` },
  cut: {
    knife: (b, c) => `${b} cut ${c}.`, floor: (c, you) => `${you ? 'You' : 'They'} called a truce and left ${c} for the raccoon.`, raccoon: (c, chance) => (chance ? `The raccoon picked ${c} at random.` : `The Afterparty told the raccoon to cut ${c}.`),
    split: (n, of) => { const v = Object.values(n || {}).sort((a, b) => b - a); return !v.length ? '' : v[0] === of ? 'Unanimous.' : `Split ${v[0]} to ${v[1] || 0}.` },
    then: (c) => `Now ${c} has to stab one of its own.`, you: 'That’s your side—one of you has to go.', mine: (b) => (b ? `${b} cut your side—one of you has to go.` : 'Your side got cut—one of you has to go.'), theirs: (b, c) => (b ? `${b} cut ${c}.` : `${c} got cut.`),
  },
  inner: { big: (n) => `${n} has to stab one of its own.`, small: (u, n, flipped) => `It’s ${list(u, 'or')} on the board. ${flipped ? 'The Afterparty votes on who gets the Knife.' : `Only ${n} votes on this one.`}`, one: 'Not your side, so sit back and stir the pot.', waiting: (n) => (n ? `Waiting on ${n} more.` : 'All votes are in.') },
  floor: {
    tieYou: (o) => `${list(['Your side', ...o])} tied—the Knife’s on the floor.`, dropYou: (n, o) => `${n} butter-fingered the Knife! It’s on the floor between your side and ${o}.`, dropMe: (o) => `Your side dropped the Knife—it’s on the floor between ${o}.`,
    tap: 'Your side grabs it if more than half of you vote grab.', tapped: (n, of) => `${n} of ${of} voted.`,
    rules({ you, third, nobody, safe }) {
      const B = you ? 'If you both' : 'If they both', O = you ? 'If one of you' : 'If one of them', his = floor.toHim(nobody ? 'cuts a side at random.' : 'the Afterparty chooses which side gets cut.', third, safe)
      if (!third || safe.includes(third)) return [['If only one side grabs it,', 'that side takes the Knife.'], ['Otherwise,', his]]
      return [[`${B} leave it (truce),`, `${you ? 'you’re' : 'they’re'} both safe and ${third} gets fed to the raccoon.`], [`${O} grabs it,`, 'that side takes the Knife.'], [`${B} grab it,`, his]]
    },
    tag: (grab, n, of) => `${grab ? 'grabbed it' : 'left it'}, ${grab ? n : of - n} to ${grab ? of - n : n}`,
    gets: (n, you) => (you ? 'Your side takes the Knife.' : `${n} takes the Knife.`), safe: (c, you, me) => `${you ? 'You' : 'They'} called a truce—${me ? 'your side' : c} gets left for the raccoon.`,
  },
  raccoon: { split: (n) => `${n} couldn’t agree`, you: (o) => `The raccoon has the Knife—it could be ${list(['your side', ...o], 'or')}.`, small: (why) => `${why}, so the Afterparty is telling the raccoon which side to cut.` },
  after: { again: 'All three sides are back up next.', push: 'Not enough people left for sides anymore.', pick: 'Pick anyone. If their side gets cut, they’re on the board.' },
  moved: (who, from, to) => `${who} moved from ${from} to ${to} (every side needs at least three).`, movedYou: (to) => `You’re on ${to} now (every side needs at least three).`,
  pushed: 'Not enough people left for sides—every trash goblin for themselves now.',
  was: (n) => `was on ${n}`, head: (n, mine) => (mine ? `${n} (your side)` : n),
  got: 'With sides, “I got your back, twin” means you’re voting for their whole side.',
  mitt: 'With sides up, the oven mitt protects a whole side—just not yours.',
  tapsFor: (who, n) => `${who} voted to ${n === 'raccoon' ? 'hand it to the raccoon' : `cut ${n}`}.`, grabbed: (who, g) => `${who} voted to ${g ? 'grab' : 'leave'} the Knife.`,
}

// The Knife on the floor. The same three lines at every size: a tie, the last two, and the whole game for two people.
export const floor = {
  tieYou: (o) => `${list(['You', ...o])} tied—the Knife’s on the floor.`, tie: (n) => `${list(n)} tied—the Knife’s on the floor.`,
  lastYou: (o) => `Final standoff: you and ${o}. The Knife’s on the floor.`, last: (n) => `Final standoff: ${list(n)}. The Knife’s on the floor.`, duel: 'The Knife’s on the floor between you.',
  rules({ kind, you, third, nobody, safe }) {
    const B = you ? 'If you both' : 'If they both', O = you ? 'If one of you' : 'If one of them', end = kind === 'last', duel = kind === 'duel', his = floor.toHim(nobody ? 'stabs someone at random.' : 'the Afterparty picks who gets cut.', third, safe)
    if (!end && !duel && (!third || safe.includes(third))) return [[`If only one of ${you ? 'you' : 'them'} grabs it,`, 'they take the Knife.'], ['Otherwise,', his]]
    return [
      [`${B} leave it,`, end ? `${you ? 'you' : 'they'} both win.` : duel ? 'you each get a point.' : `${you ? 'you call a truce—' : 'they call a truce—'}${third === 'you' ? 'leaving you' : `leaving ${third}`} alone with the raccoon.`],
      [`${O} grabs it,`, end ? 'that person steals the win.' : duel ? 'they get a point.' : 'they take the Knife.'],
      [`${B} grab it,`, end ? 'the Afterparty wins instead.' : duel ? 'the raccoon gets one.' : his],
    ]
  },
  toHim: (what, third, safe) => `the raccoon snatches it and ${what}${safe.length ? ` Can’t be ${list(safe, 'or')} (oven mitt${safe.length > 1 ? 's' : ''}).` : third ? ' Any of the three can go.' : ''}`,
  drop: (n, o) => `${n} butter-fingered the Knife! It’s on the floor between ${o}.`, dropYou: (n, o) => `${n} butter-fingered the Knife! It’s between you and ${o}.`, dropMe: (o) => `You butter-fingered the Knife—it’s on the floor between ${o}.`,
  talk: 'Look them in the eye and lie, then pick in secret.', wait: 'Unlocks in', grab: 'Grab it', leave: 'Leave it', done: 'Locked in.', waiting: (n) => `Waiting on ${list(n)}.`,
  dead: 'Goad them into both grabbing it.', deadWhy: (n) => `If they both lunge for the Knife, ${n === 1 ? 'you steal the win' : `all ${n} of you in the Afterparty win`}.`, record: (n, told, meant) => (told ? `${n} ${wrote(told, meant)}.` : `${n} never put “I got your back, twin” in writing.`),
  first: (t) => (t ? `First to three wins, and the loser has to ${t}. If the raccoon wins, you both do it.` : 'First to three wins—even if it’s the raccoon.'), noTap: 'Time out = leaving it.',
  show: 'Hands up—who lunged for it?', gets: (n) => (n ? `${n} takes the Knife.` : 'You take the Knife.'),
  safe: (c, two, you, me) => (two && two.length === 2 ? `${you ? 'You and ' + two.find((x) => x !== 'You') : `${two[0]} and ${two[1]}`} called a truce and walked off the board—leaving ${me ? 'you' : c} alone with the raccoon.` : `${you ? 'You' : 'They'} called a truce—leaving ${me ? 'you' : c} alone with the raccoon.`),
  his: 'The raccoon snatches the Knife!', mitt: (c) => `Truce—except ${c === 'you' ? 'you have' : `${cap(c)} has`} an oven mitt on, so the raccoon takes the Knife!`,
  point: { one: (n) => `Point to ${n}.`, both: 'Truce—one point each.', raccoon: 'Clash! The raccoon takes the point.' }, next: 'Next round',
  result: { one: (g, l) => `${g} grabbed it and ${list(l)} left it.`, both: 'Both left it—truce.', bothYou: 'You both left it—truce.', all: 'Both grabbed it!', allYou: 'You both grabbed it!', three: (g) => (g.length === 3 ? 'All three lunged for it!' : g.length ? `${list(g)} both grabbed it!` : 'Nobody touched it.') },
}
function wrote(told, meant) { return `wrote “I got your back, twin” ${times(told)} and ${!meant ? (told === 1 ? 'straight-up lied' : 'never meant it once') : meant === told ? (told === 1 ? 'meant it' : 'meant it every single time') : `only meant it ${times(meant)}`}` }

export const raccoon = {
  dead: 'Who should the raccoon maul?', deadSmall: (why) => `${why}, so the raccoon’s got the Knife. Most Afterparty votes gets cut.`,
  why: { handed: (n) => `${n} chickened out`, unused: (n) => `${n} ran out of time`, dropped: (n) => `${n} butter-fingered the Knife`, tie: (you, left) => `${you ? 'You' : 'They'} both ${left ? 'left' : 'grabbed'} it`, three: (n) => (n === 0 ? 'Nobody grabbed it' : n === 2 ? 'Two of them grabbed it' : 'All three lunged for it') },
  you: (o) => `The raccoon has the Knife—it could be ${list(['you', ...o], 'or')}.`, youAll: 'The raccoon has the Knife—ANYBODY still breathing can go.', small: (why) => `${why}, so the Afterparty is aiming the raccoon.`, living: 'The raccoon has the Knife.', livingSmall: (o) => (o.length < 4 ? `It’s between ${list(o, 'or')}.` : 'Literally anyone can go.'),
}

export const dead = {
  big: 'Welcome to the Afterparty.',
  welcome: 'Welcome to the Afterparty.',
  job: 'You see all the Receipts now. Gossip, lie to the living, pick who goes on the board next, and drop your 1 verified Receipt whenever it’ll do the most damage.',
  flipSoon: (n) => (n === 1 ? '1 more cut until THE FLIP—then the Afterparty takes over the votes.' : `${n} more cuts until THE FLIP—then the Afterparty takes over the votes.`),
  flipped: 'The table has flipped—the Afterparty runs the votes now.',
  pick: 'Throw someone on the cutting board next:', pickSmall: 'The Afterparty picks one name; the raccoon hauls the other two out of the trash.',
  three: 'Only three living left—they’re all on the cutting board next.',
  last: 'Down to two. Next up: the Afterparty votes for the winner.',
  back: 'Next round, the raccoon cracks open the wrong trash can—one ghost comes back.',
  first: 'First one at the Afterparty. Grab a drink and read the Receipts.',
  company: (n) => `In the Afterparty with ${list(n)}.`,
  hush: 'Say whatever you want out loud—just don’t flash your screen to the living.',
  nobody: 'Keep your screen tilted away from the living.',
  latest: 'Fresh Receipts from that round:',
}
export const after = {
  cut: {
    knife: (b, c) => `${b} stabbed ${c}.`,
    floor: (c, two, you, me) => (two && two.length === 2 ? `${you ? 'You and ' + two.find((x) => x !== 'You') : `${two[0]} and ${two[1]}`} called a truce and walked off the board—leaving ${me ? 'you' : c} alone with the raccoon.` : `${you ? 'You' : 'They'} called a truce—leaving ${me ? 'you' : c} alone with the raccoon.`),
    raccoon: (c, chance) => (chance ? `The raccoon picked ${c} at random.` : `The Afterparty sicced the raccoon on ${c}.`),
  },
  yell: 'We need another minute', yelling: (n, me) => `${list(me ? ['You', ...n] : n)} asked for another minute.`,
  names: (t) => `Next cutting board ${at(t)}.`, next: (n) => (n.length === 1 ? `${n[0]} is picking who hits the board next.` : 'The Afterparty is picking who hits the board next.'),
  three: 'Only three of you left—you’re all on the cutting board next.',
  last: 'Two left. Next: the Afterparty votes for the winner.',
  back: 'The raccoon’s rummaging in the wrong trash can…',
  quiet: 'Half the table vanished.', quietSmall: (t) => `Last night moved up to ${t}. Be there.`, still: (l) => `${list(l)} ${l.length > 1 ? 'are' : 'is'} still in.`,
  wander: (n) => `${n} went AFK and got tossed into the Afterparty.`, bye: (n) => `${n} bailed.`,
}
export const late = { wandered: 'You wandered off too long—welcome to the Afterparty.', big: 'Late to the party, so you start in the Afterparty.', small: 'You’re still in! You see all the Receipts, you get 1 Receipt drop, you pick who hits the board, and at the Flip you run the votes.', ok: 'Let’s go', door: (n) => `${n} is knocking. Let them in?`, ends: (n) => `${n} wants to join. Letting them in ends this practice run.`, yes: 'Let them in', no: 'Nah', waiting: 'Waiting for someone inside to open the door…' }
// Two people on one phone, because somebody hasn't got one, or their battery died.
export const friend = {
  none: 'Someone here doesn’t have a phone', name: 'What’s their name?', add: 'Add them',
  menu: 'Someone’s phone died', big: 'Whose phone died?', small: 'Share this phone—pass it back and forth, no peeking.', give: (n) => `Hand the phone to ${n}.`, giveSmall: 'Don’t peek while it’s their turn.', im: (n) => `I’m ${n}`, never: 'Never mind', whose: 'Whose turn is it on this phone?',
  asking: (n) => `Asking the table to confirm ${n}.`, ask: (a, n) => `${a} says ${n}’s phone died and they’re sharing. Legit?`, back: (n) => `${n} is back on their own phone.`, nope: (n) => `Someone vetoed that as ${n}.`,
}
export const phone = { ask: (n) => `Someone on a new phone claims to be ${n}. Legit?`, askYou: 'Someone on another phone claims to be you. Is that you?', yes: 'Yes', no: 'No', yesYou: 'Yes, move me there', noYou: 'No, imposter', more: 'One more person needs to confirm.', waiting: 'Waiting on the table to confirm it’s you.', mine: 'Yes, that’s me' }
// Games that run behind the rest of the day, or for days.
export const slow = { cutBy: (t) => `You have until ${t}. After that, the raccoon decides.`, sooner: 'One night earlier', later: 'One night later', gone: 'While you were away', missed: 'Catch up', strip: 'Stuff went down while you were gone.', ok: 'Caught up', story: 'The Story So Far', empty: 'Nothing’s happened yet.', tonight: 'Final night—play live until someone wins.' }
export const tap = {
  ask: 'Notify me when it’s my turn', why: 'Long game—get pinged when it’s your turn.', on: 'Notifications are on.', off: 'Turn off notifications', test: 'Notifications are on. They’ll look like this.', busy: 'One second',
  no: 'Notifications are blocked in your browser settings.', cant: 'This phone can’t push notifications here—keep the tab open.', inside: 'Opened inside another app, so no push notifications. Open in Safari or Chrome.',
  keep: 'Add to Home Screen', ios: ['Tap the Share button (or the three dots).', 'Tap “Add to Home Screen.”', 'Open the game from there—you’ll still be in the same room.'], iosWhy: 'iPhones only allow notifications from the Home Screen.', kept: 'Added to Home Screen.',
}
export const sound = { on: 'Mute sound', off: 'Unmute sound' }
export const hold = { on: (n) => `${n} paused the game.`, nobody: 'Everyone bounced—game paused.', go: 'Keep going', ask: 'Pause the game' }

// How somebody got cut, and who won, in one line. N turns somebody into their name, or into "you".
export const cutLine = (r, me, name, N) => (r.how === 'floor' ? after.cut.floor(name(r.cut), r.tie ? r.tie.who.map((x) => N(x, true)) : null, r.tie?.who.includes(me), r.cut === me) : r.how === 'raccoon' ? after.cut.raccoon(N(r.cut), r.chance) : after.cut.knife(N(r.by, true), N(r.cut)))
export function winLine(res, duel, N, me) {
  const first = res.who[0], n = first && N(first, true), one = (l) => (n === 'You' ? l.replace('You wins', 'You win') : l)
  if (res.how === 'both') return end.both(row(res.who, N, true))
  if (res.how === 'dead') return duel ? end.raccoon : me && res.who.includes(me) ? end.dead : end.notdead
  return res.how === 'nobody' ? end.nobody : one(res.how === 'alone' ? end.alone(n) : end.one(n))
}
export const end = {
  one: (n) => `${n} wins!`, nhf: 'No hard feelings.', dead: 'The Afterparty wins—and that includes you!', notdead: 'The Afterparty wins.', losers: (n) => `They both lunged for the Knife, so everyone wins except ${list(n)}.`, both: (l) => `${l} both win!`, bothSmall: 'They both left the Knife on the floor.', bothYou: 'You both left the Knife on the floor.', alone: (n) => `${n} wins—everyone else bailed.`, nobody: 'Everyone stopped playing, so the Afterparty wins.', raccoon: 'The raccoon wins.', oneSmall: (g, l) => `${g} lunged for the Knife while ${l} left it.`, saved: (n, [a, b]) => `The Afterparty voted ${a} to ${b} for ${n}.`,
  stakeOne: (l, t) => `${l} has to ${t}.`, stakeBoth: (t) => `Nobody has to ${t}.`, stakeRaccoon: (t) => `You both have to ${t}.`,
  liedTo: 'Who lied to you in writing:', neverLied: 'Everyone who wrote “I got your back, twin” actually meant it.', all: 'See every Receipt', allTitle: 'All the Receipts', again: 'Run it back', againMine: 'Waiting on everyone else', send: 'Share the carnage', sent: 'Copied—go paste it in the group chat.', sweep: 'This room auto-deletes a week after it ends.', againWait: (n) => `${s(n, 'person wants', 'people want')} to run it back`,
  liar: (n, told, meant) => `Biggest snake in writing: ${n} (${wrote(told, meant)}).`, honest: (n) => `${list(n)} never broke a written promise.`, quiet: (n) => `${list(n)} never put “I got your back, twin” in writing.`, knife: (n, k) => `${list(n)} racked up ${s(k, 'stab', 'stabs')}${n.length > 1 ? ' each' : ''}.`, raccoonCut: (k) => `The raccoon mauled ${s(k, 'person', 'people')}.`, leaks: (k) => `The Afterparty dropped ${s(k, 'Receipt', 'Receipts')}.`, boring: 'Not a single written betrayal—either you’re angels or you kept the lies strictly verbal.', loyal: (who, b, cut) => `${list(who)} trusted ${b} with the Knife every single time${cut ? `, and ${b} stabbed ${who.length > 1 ? who[0] : 'them'} anyway` : ''}.`, lied: (n, k) => `${n} got lied to the most in writing (${times(k)}).`,
}

// One Receipt, in plain words. N turns somebody into a name, or into "you" on their own phone.
export function fact(f, N) {
  const who = N(f.who, true), did = f.saved ? `trusted ${N(f.saved)} with the Knife` : 'didn’t vote'
  return f.broke.length ? `${who} wrote “I got your back, twin” to ${row(f.broke, N)}, then ${did}.` : `${who} ${did}.`
}

// What happened, a line at a time, for somebody who wasn't looking.
export function story(e, N, when) {
  const n = (x) => N(x), c = (x) => N(x, true), me = (x) => N(x) === 'you'
  switch (e.k) {
    case 'flip': return 'THE FLIP: Half the table is dead—the Afterparty took over voting.'
    case 'leak': return `Receipt dropped by ${c(e.who)}: ${fact(e.leak, N)}`
    case 'names': return isT(e.up[0]) ? 'All three sides hit the board.' : (e.side ? `${SIDE[e.side]} had to stab one of its own. ` : '') + (e.pick ? `The Afterparty put ${n(e.pick)} on the board, and the raccoon pulled ${row(e.up.filter((x) => x !== e.pick), N)}.` : `The raccoon hauled ${row(e.up, N)} onto the board.`)
    case 'wrong': return `The raccoon cracked open the wrong trash can: ${row(e.up, N)} fell out.`
    case 'back': return `${c(e.who)} crawled back out of the Afterparty.`
    case 'tie': return `${row(e.who, N, true)} tied—the Knife hit the floor.`
    case 'floor': return e.how === 'one' ? `${c(e.grab[0])} lunged for the Knife.` : e.how === 'both' ? (e.mitt ? `Truce on the floor, but ${n(e.third)} had an oven mitt on—the raccoon took it.` : `Truce—${row(e.who, N)} left it, abandoning ${n(e.third)} to the raccoon.`) : e.grab.length > 1 ? 'Multiple people lunged for the Knife.' : 'Nobody touched it.'
    case 'knife': return `${c(e.who)} ${e.most ? 'got the most votes and ' : ''}took the Knife.`
    case 'handed': return `${c(e.who)} chickened out and handed the Knife to the raccoon.`
    case 'unused': return `${c(e.who)} ${isT(e.who) ? 'couldn’t agree' : 'ran out of time'}, so the raccoon took the Knife.`
    case 'moved': return sides.moved(c(e.who), SIDE[e.from], SIDE[e.to])
    case 'push': return sides.pushed
    case 'cut': return e.how === 'knife' ? `${c(e.by)} stabbed ${n(e.who)}.` : e.how === 'floor' ? `So ${n(e.who)} got sent to the Afterparty.` : e.chance ? `The raccoon mauled ${n(e.who)} at random.` : `The Afterparty sicced the raccoon on ${n(e.who)}.`
    case 'favor': return favor.did(e.f, c(e.who), n(e.to)) + (e.back ? ' The raccoon grabbed the Knife.' : '')
    case 'shine': return favor.light.saw(c(e.who), e.round)
    case 'last': return `Final two: ${row(e.up, N)}.`
    case 'wander': return me(e.who) ? 'You went AFK and got tossed into the Afterparty.' : `${c(e.who)} went AFK and hit the Afterparty.`
    case 'bye': return `${c(e.who)} bailed.`
    case 'late': return `${c(e.who)} joined late and started in the Afterparty.`
    case 'joined': return `${c(e.who)} slid into the trash just in time.`
    case 'phone': return `${c(e.who)} switched phones.`
    case 'sooner': return `Half the table vanished—last night moved up${when ? ` to ${when}` : ''}.`
    case 'over': return { one: `${c(e.who[0])} won.`, saved: `The Afterparty voted, and ${n(e.who[0])} won.`, both: 'Both left the Knife—both won.', dead: 'Both lunged for the Knife—the Afterparty won.', alone: `${c(e.who[0])} won—everyone else bailed.`, nobody: 'Everyone stopped playing—the Afterparty won.' }[e.how]
  }
  return null
}

// What a notification says. Short, because it's on a lock screen, and never a secret.
const counted = (when) => (when ? `Votes lock ${at(when)}.` : 'Open the game to vote.')
export const push = {
  flip: () => ['THE FLIP!', 'Half the table is dead. The Afterparty takes over the votes now.'],
  leak: (by, f, me) => (me ? [`${by} just dropped a Receipt on YOU.`, f] : [`Receipt dropped by ${by}`, f]),
  names: (up, others, when, flipped) => (up ? ['You’re on the cutting board!', `It’s you and ${list(others)}. ${flipped ? 'Start pleading with the Afterparty.' : 'Get people to trust you with the Knife.'}`] : ['Who do you trust with the Knife?', `${list(others)} are on the board. ${counted(when)}`]),
  sides: (o, when) => ['Which side gets the Knife?', `Vote for ${list(o, 'or')}. ${counted(when)}`],
  tcut: (line, mine) => (mine ? ['Your side got cut.', `${line} One of you hits the Afterparty.`] : [line, 'Now they have to stab one of their own.']),
  tieT: (o, when, dropped) => ['The Knife’s on the floor.', `${dropped ? `${dropped} butter-fingered it—between your side and ${list(o)}` : `${list(['Your side', ...o])} tied`}. Grab or leave${when ? ` by ${when}` : ''}.`], thirdT: (two) => ['The Knife’s on the floor.', `If ${list(two)} call a truce, your side gets cut.`],
  knifeT: (o, when, grabbed) => ['Your side has the Knife.', `You ${grabbed ? 'grabbed it' : 'got the most votes'}. Vote to cut ${list(o, 'or')}${when ? ` by ${when}` : ''}.`],
  riskT: (h, o, grabbed) => [`${h} has the Knife.`, `They ${grabbed ? 'grabbed it' : 'got the most votes'}, and they ${o.length === 1 ? `have to cut your side or ${o[0]}` : 'could cut your side'}.`],
  moved: (to) => [`You’re on ${to} now.`, 'Moved so every side has at least three.'],
  tonight: (up) => ['It’s the last night.', up ? 'Starting now—and you’re on the board.' : 'Starting now.'],
  wrong: (up, others) => (up ? ['You could crawl back out of the Afterparty!', 'Convince the table to vote for you.'] : ['Wrong trash can!', `Vote to bring back ${list(others, 'or')}.`]),
  hurry: (when) => ['You haven’t voted yet.', `Votes lock ${when ? at(when) : 'any second now'}.`],
  hurryFloor: (o, when) => ['The Knife’s still on the floor.', `You and ${list(o)} have until ${when}. No tap = leaving it.`],
  hurryKnife: (o, when) => ['You still have the Knife.', `Stab ${o.length > 3 ? 'someone' : list(o, 'or')} by ${when} or the raccoon takes it.`],
  tie: (o, when, dropped) => ['The Knife’s on the floor.', `${dropped ? `${dropped} butter-fingered it—between you and ${list(o)}` : `You and ${list(o)} tied`}. Grab or leave${when ? ` by ${when}` : ''}.`], third: (two) => ['The Knife’s on the floor.', `If ${list(two)} call a truce, you get fed to the raccoon.`],
  knife: (o, when, grabbed) => ['You have the Knife.', `You ${grabbed ? 'grabbed it' : 'got the most votes'}. ${o.length > 3 ? 'Stab anyone' : `Stab ${list(o, 'or')}`}${when ? ` by ${when}` : ''}.`],
  risk: (h, o, grabbed) => [`${h} has the Knife.`, `They ${grabbed ? 'grabbed it' : 'got the most votes'}, and they ${o.length === 1 ? `have to stab you or ${o[0]}` : o.length ? 'could stab you' : 'have to stab you'}.`],
  favor: (line, then) => [line, then], shine: (line) => [line, 'Ask what they saw—they might lie anyway.'],
  raccoon: (when) => ['Who should the raccoon maul?', `He’s waiting on the Afterparty.${when ? ` Until ${when}.` : ''}`],
  back: (n, me) => (me ? ['You’re back from the dead!', 'You have the Knife—stab anyone still breathing.'] : [`${n} is back from the dead.`, 'They have the Knife and can stab anyone.']),
  cut: (line, me, who) => (me ? ['Welcome to the Afterparty.', `${line} You see all the Receipts now—and you get 1 Receipt drop.`] : [`${who || 'Someone'} hit the Afterparty.`, `${line} They’re reading all the Receipts now.`]),
  last: (n, o, floor) => (o ? [`Final two: you and ${o}.`, floor ? 'The Knife’s on the floor between you.' : 'The Afterparty votes for who wins—start groveling.'] : [`Final two: ${list(n)}.`, floor ? 'The Knife’s on the floor between them.' : 'Vote for who wins.']),
  lastTie: (n) => ['Tie vote!', `The Knife hits the floor between ${list(n)}. If they both lunge, the Afterparty wins.`],
  over: (line) => ['Game over.', line], sooner: (when) => ['Last night moved up.', `Half the table vanished, so it’s ${at(when)} now.`], soon: (when) => ['Last night is coming up.', `It’s ${at(when)}—don’t flake.`], late: ['Welcome to the Afterparty!', 'You joined late, so you start dead—with full Receipts.'],
  mail: (n, t) => [n, t], note: (n) => [`${n} slipped you a note.`, 'Open the game to read it.'], lid: (n, t) => [`${n} wrote to the Afterparty`, t],
  door: (n) => [`${n} wants in.`, 'Someone inside has to open the door.'], claim: (n, me) => (me ? ['Is this you?', 'Someone on another phone claims to be you.'] : [`Is this ${n}?`, `Someone on a new phone claims to be ${n}.`]),
}
