// Every word in the game. One set, in one place: the screens, the notifications and the rulebook all say it this way.

export const list = (a, and = 'and') => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${and} ` + a[a.length - 1])
export const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const s = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

export const GOT = '“I got you”'
export const TITLE = 'No Hard Feelings'

export const home = {
  big: ['No', 'Hard', 'Feelings'],
  line: 'Everybody’s about to tell you “I got you.” Most of them are lying.',
  start: 'Start a game', join: 'I’ve got a code', practice: 'Practice with pretend people', how: 'How it works', back: (code) => `Get back in ${code}`,
  pretendOnly: 'This copy is for practice. Everybody you meet in it is pretend.',
}
export const nopes = {
  noname: 'You need a name. Any name. We’re not the bank.', taken: 'Somebody’s already called that. Is it you, on a new phone?', raccoon: 'That’s the raccoon’s name. He was here first.', oddname: 'That’s going to get confusing. Pick another name.',
  full: 'It’s full. Twenty’s the most.', crowd: 'There’s a crowd at the door already. Try again in a minute.', alone: 'You need at least one other person. A dog doesn’t count.', nocode: 'There’s no game called that. Look again.', slow: 'That’s a lot of wrong guesses. Wait ten minutes.',
  late: 'Too late. It moved on without you.', counted: 'Too late. The raccoon already counted.', yourself: 'Nice try. Not yourself.', talk: 'Talk first. The Knife’s not going anywhere.', once: 'You only get one last thing.', alive: 'You have to be dead for that.', again: 'You picked them last time. Pick on somebody else.',
  host: 'Only the person who started it can do that.', hold: 'Everything’s on hold. Somebody has to tap “Keep going.”', fast: 'Slow down.', empty: 'Say something first.', magnet: 'Somebody already has that one.', finale: 'Pick a night that’s at least a day away and not a month away.', kicked: 'You’ve been taken off the list. No hard feelings.', gone: 'That game’s over and swept up.', nodoor: 'They didn’t open the door. Text one of them.', noclaim: 'They said that’s not you. Text one of them.', signedout: 'You’re playing on another phone now. This one’s out.', net: 'No signal. Trying again.', odd: 'That didn’t work. Try again.', early: 'Not yet.', nobody: 'That phone isn’t in this game.', fullmail: 'The mail’s full. All of it.',
}

export const lobby = {
  go: (site) => `Everybody opens ${site} and types this:`,
  alone: 'Just you so far. It’s a hard game to win alone. Also a hard one to lose.',
  waiting: (host) => `You’re in. Waiting on ${host} to start.`,
  where: 'Is everybody in one place?', yes: 'Yes', no: 'No', call: 'All on one call counts.',
  about: (n, m) => `${s(n, 'person', 'people')}. ${m < 55 ? `About ${m} minutes.` : m < 100 ? 'About an hour and a half, tops.' : `About ${Math.round(m / 60)} hours.`}${n >= 13 ? ' It runs behind the rest of your day.' : ''}`,
  days: (n, when) => `${n} people. One round a day, and the last night’s ${when}.`,
  start: 'Start', startSub: 'All your names go in the trash.', send: 'Send the link', magnet: 'Tap your magnet to change it',
  stake: 'Loser has to', stakes: ['do the dishes', 'make the coffee', 'get up and get it', 'say something nice, out loud'], pride: 'Nothing. Just pride.',
  two: 'Just the two of you? Then the Knife’s already on the floor.',
}

export const intro = {
  first: { big: 'This raccoon works for the dead.', small: 'Nobody’s dead yet. Give it a minute.', ok: 'Okay' },
  pulls: 'He pulls three names out of the trash.',
}

const RULE = 'Whoever gets the most saves gets the Knife, and cuts one of the other two.'
export const save = {
  up: { big: 'You’re up. Get saved or get cut.', picked: 'The dead picked you.', small: (o) => `It’s you, ${list(o, 'or')}. ${RULE}`, one: 'You save one too. Not yourself.' },
  not: { big: (u) => `Save one: ${list(u, 'or')}.`, picked: (n) => `The dead picked ${n}.`, small: RULE, one: 'Tell them anything you like. It’s free. You only get to save one.' },
  dead: 'You’re dead, and you still count.',
  back: { up: 'You might be coming back. Get saved.', big: (u) => `${list(u)} are dead. Save one.`, small: 'Whoever gets the most saves is alive again, gets the Knife, and cuts anybody.', raccoon: 'The raccoon’s in the wrong trash.', dead: 'They’re all dead. They know everything you did.' },
  save: 'Save', got: GOT, told: 'You told them', beg: 'Beg somebody', done: 'Done. Act natural.', peek: 'Hold to see who you saved', saved: (n) => `You saved ${n}.`, change: 'Change it', means: '“I got you” means “I’m saving you.” Nobody checks. Until somebody’s dead.',
  waiting: (n) => (n.length === 0 ? 'Everybody’s in. He’s counting.' : n.length > 3 ? `Waiting on ${n.length} people.` : `Waiting on ${list(n)}.`), onyou: 'Everybody’s waiting on you.',
}
export const count = { big: 'The raccoon’s counting.', small: 'He uses his hands.', most: (n) => `${n} got the most saves.`, you: 'You got the most saves.', tie: (n) => `${list(n)} tied.`, plain: 'Plain ones for you. The dead can see whose is whose.', dead: 'You can see whose is whose. They can’t.', coin: (n) => `${list(n)} tied, so the raccoon picked one.` }

const said = (told, meant) => (!told ? 'Nobody told you “I got you.” At least they’re honest.' : meant === told ? (told === 1 ? 'One person told you “I got you,” and meant it.' : `${told} people told you “I got you,” and they all meant it. Check them for a fever.`) : `${told === 1 ? 'One person' : `${told} people`} told you “I got you.” ${meant === 0 ? (told === 1 ? 'They didn’t mean it.' : 'None of them meant it.') : `${meant} meant it.`}`)
export const knife = {
  big: (o) => (o.length === 2 ? `Here’s the Knife. Cut ${list(o, 'or')}.` : 'Here’s the Knife. Cut anybody.'), backBig: 'You’re alive again. Pick who takes your place.',
  said, look: 'Look at them and say it: “No hard feelings.”', drag: 'Drag the Knife through a name.', tapOne: 'Tap a name.', cut: (n) => `Cut ${n}`, sure: (n) => `Cut ${n}. For real.`, no: 'Wait',
  hand: 'I can’t. Give it to the raccoon.', handWarn: (n, nobody) => (nobody ? 'Then he picks. Any of the three. Could be you.' : `Then the dead pick who gets cut. Could be you.`), handYes: 'Give it to him',
}
export const risk = { big: (h, o) => (o.length === 1 ? `${h} has to cut you or ${o[0]}. Beg.` : `${h} has the Knife, and can cut anybody. Beg.`), beg: 'Beg for me', nice: 'Say something nice for me', type: 'Type my own', sent: 'Sent.' }
export const watch = { big: (h, o) => (o.length === 2 ? `${h} has to cut ${list(o, 'or')}.` : `${h} has the Knife, and can cut anybody.`), small: 'You’re safe. Make it worse.', dead: 'You know what really happened. Tell them. Or lie.', stir: 'Stir it up for me' }

// The Knife on the floor. The same three lines at every size: a tie, the last two, and the whole game for two people.
export const floor = {
  tieYou: (o) => `You and ${list(o)} tied. The Knife’s on the floor.`, tie: (n) => `${list(n)} tied. The Knife’s on the floor.`,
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
  third: 'If they both leave it, you’re cut. So talk.', others: 'Say something helpful. Or don’t.', dead: 'Make them both grab it.', deadWhy: (n) => (n === 1 ? 'If they do, you win. Just you. From the trash.' : `If they do, you win. All ${n} of you.`), record: (n, said, meant) => (said ? `${n} said “I got you” ${times(said)} and meant it ${meant === 0 ? 'never' : times(meant)}.` : `${n} never told anybody “I got you.”`),
  first: 'First to three wins. The raccoon’s playing too.', noTap: 'If you don’t tap, you left it.',
  result: { one: (g, l) => `${g} grabbed it. ${list(l)} left it.`, both: 'They both left it.', bothYou: 'You both left it.', all: 'They both grabbed it.', allYou: 'You both grabbed it.', three: (g) => (g.length === 3 ? 'All three grabbed it.' : g.length ? `${list(g)} both grabbed it.` : 'Nobody grabbed it.') },
}

export const raccoon = {
  dead: 'Who do I cut, boss?', deadSmall: 'The raccoon’s got the Knife, and he works for you. Most taps goes.', why: { handed: (n) => `${n} couldn’t do it.`, unused: (n) => `${n} never used it.`, tie: 'They both grabbed it.', three: 'Nobody got it clean.' },
  you: (o) => `The raccoon’s got the Knife. It’s you, ${list(o, 'or')}.`, youAll: 'The raccoon’s got the Knife, and it could be anybody.', youSmall: 'He’s asking the dead who to cut. Be nice to the dead.', living: 'The raccoon’s got the Knife. He’s asking the dead.', livingSmall: (o) => (o.length === 3 ? `It’s ${list(o, 'or')}.` : 'It could be anybody.'), beg: 'Beg the dead for me', cut: 'Cut',
}

export const dead = {
  big: 'You’re dead. Now you know everything.', small: 'Pick one true thing. It goes on everybody’s phone. Those are your last words.', show: 'Show everybody', none: 'Say nothing. Spooky.', nothing: 'There’s nothing juicy to show. Everybody told the truth. Gross.', lied: 'Lied to you', liedOther: 'Lied', saved: 'Tried to save you', other: 'Also true',
  works: 'The raccoon works for you now.', pick: 'Who do you want up next?', pickSmall: 'The dead pick one. He pulls the other two out of the trash.', three: 'Three left. They’re all up next.', last: 'Two left. The Knife’s going on the floor.', back: 'The raccoon’s about to get the wrong trash.', job: 'When he gets the Knife, you tell him who to cut. And if the last two both grab it at the end, you win. All of you.', picked: (n) => `You picked ${n}.`, first: 'You’re the first one here. It gets busier.', company: (n) => `In here with you: ${list(n)}.`, room: 'The dead',
}
export const after = {
  cut: { knife: (b, c) => `${b} cut ${c}.`, floor: (b, c) => `They both left it. ${c}’s cut.`, raccoon: (b, c, chance) => (chance ? `The raccoon cut ${c}. He didn’t ask anybody.` : `The raccoon asked the dead. They said ${c}.`) }, nhf: 'No hard feelings.',
  picking: (n) => `${n}’s picking one true thing to put on everybody’s phone.`, calm: 'Everybody stay calm.', words: (n) => `${n}’s last words:`, real: 'That’s real.', none: (n) => `${n} had no last words. Unlike ${n}.`, next: 'The dead are picking who’s up next. Be nice to them.', three: 'Three left. You’re all up next.', last: 'Two left. The Knife’s going on the floor.', back: 'The raccoon’s digging in the wrong trash.',
  wander: (n) => `${n} wandered off. ${n}’s dead now. It happens.`, bye: (n) => `${n} had to go. Dead, but in a nice way.`,
}
export const late = { big: 'You’re late. So you’re dead.', small: 'It’s better here. You know what everybody really did, the dead pick who’s up, and the raccoon works for you.', ok: 'Fine', door: (n) => `${n}’s at the door. Let them in?`, yes: 'Let them in', no: 'Not them', waiting: 'You’re at the door. Somebody inside has to let you in.' }
export const phone = { ask: (n) => `Somebody on a new phone says they’re ${n}. Is it?`, askYou: 'Somebody on another phone says they’re you. Is it you?', yes: 'That’s them', no: 'No', yesYou: 'Yes, move me there', noYou: 'No!', more: 'One more person has to say so.', waiting: 'Asking the others if it’s really you.', mine: 'Yes, that’s me', other: 'No, I need another name' }
export const hold = { on: (n) => `${n} said hold on.`, nobody: 'Everybody left, so the raccoon waited.', go: 'Keep going', ask: 'Hold on, everybody' }

export const end = {
  one: (n) => `${n} wins.`, you: 'You win.', nhf: 'No hard feelings.', dead: 'The dead win. That’s you.', notdead: 'The dead win. That’s not you.', losers: (n) => `${list(n)} are the only two people who lost.`, both: (n) => `${list(n)} both win.`, bothSmall: 'They both left it. Who does that?', bothYou: 'You both left it. Nobody’s going to believe this.', alone: (n) => `${n} wins, because everybody else left.`, nobody: 'Everybody wandered off. The dead win.', raccoon: 'The raccoon wins.', oneSmall: (g, l) => `${g} grabbed it. ${l} left it.`, bothGrab: 'They both grabbed it.',
  stakeOne: (l, t) => `${l} has to ${t}.`, stakeBoth: (t) => `Nobody has to ${t}. It just sits there.`, stakeRaccoon: (t) => `You both have to ${t}.`,
  liedTo: 'Told you “I got you” and didn’t:', neverLied: 'Everybody who told you “I got you” meant it. That’s suspicious.', all: 'What everybody really did', again: 'Again', againWait: (n) => `${s(n, 'person', 'people')} want another one.`,
  liar: (n, said, meant) => `Biggest liar: ${n}. Said “I got you” ${times(said)}. Meant it ${meant ? times(meant) : 'never'}.`, honest: (n) => `Never lied once: ${list(n)}. Suspicious.`, quiet: (n) => `Never said “I got you” to anybody: ${list(n)}. Rude.`, knife: (n, k) => `${n} cut ${s(k, 'person', 'people')}.`, nice: (n, k) => `${n} said ${s(k, 'nice thing')}. All of them to somebody holding a Knife.`, raccoonCut: (k) => `The raccoon cut ${s(k, 'person', 'people')}. He’d like a raise.`, boring: 'Hardly anybody lied. What are you, nice?',
}

// One true thing, in words. N turns somebody into a name, or into "you" on their own phone.
export function fact(f, N) {
  const who = N(f.who, true)
  return (f.saved ? `${who} tried to save ${N(f.saved)}` : `${who} didn’t save anybody`) + (f.broke.length ? `, after telling ${list(f.broke.map((x) => N(x)))} “I got you.”` : '.')
}

// ---------- the piles of ready-made lines ----------
export const PILE = {
  got: ['Like a seatbelt.', 'Look at this face.', 'I swear on my good pan.', 'On my mother. Not mine. A mother.', 'I’d save you twice if the raccoon let me.', 'Tell your family.', 'Basically. Emotionally.', 'I’ve never been this sure, and I’ve been wrong a lot.', 'I would never lie to you on a weekday.', 'Consider yourself saved. Consider lunch.', 'I swear on the last slice.', 'It was always you. Who else. Them?', 'I wrote it on my hand.', 'If I’m lying, may my socks be wet.', 'Don’t check.', 'Like a cold.', 'Put it in writing. This is the writing.', 'Don’t tell the other two I got them.', 'Cross my heart and hope somebody else dies.', 'No further questions.', 'So hard. It’s weird how hard.', 'My dentist can confirm.', 'I already told the raccoon.', 'Go relax. Have a bath.', 'Like gum got a shoe.', 'I’d put it on a mug.', 'I’m basically your lawyer.', 'You can stop sweating on the furniture.', 'I looked at the other two and laughed.', 'And I want nothing for it. Yet.', 'Ask anybody. Actually, don’t ask anybody.', 'I’d get it tattooed. Small. Somewhere private.', 'With both hands. Look, both hands.', 'I practiced saying this and it still sounds fake, but I do.', 'Like a dad got a guy.', 'It’s done. I tapped it. You heard the tap.', 'One hundred percent. A hundred and four.', 'Forever. Or until about ten minutes from now.', 'If this were a boat, you’d be in it.', 'I’d never do this to you. That’s how you know.'],
  plea: ['Save me. I have a houseplant that only knows me.', 'Save me and I’ll name a sandwich after you.', 'Save me. The other two clap when the plane lands.', 'Save me. I can’t die. I have leftovers.', 'Save me and I’ll help you move. Stairs and everything.', 'Save me. I already told my mom I was winning.', 'Save me. I’m too pretty to be a cautionary tale.', 'Save me and I’ll laugh at your jokes until Thursday.', 'Save me. I’ve got a coupon that expires Friday.', 'Save me or explain it to my cat.', 'Save me. I’d be no use dead. I’m barely any use now.', 'I’m not begging. (I’m begging.)', 'Save me and I’ll tell you what they said about your haircut.', 'Save me. You’d miss my parking.', 'Save me. I’ve never asked you for anything. Today.', 'One tap. That’s all I’m worth. One tap.', 'Save me. I’d save you. I’d think about it, and then I’d save you.', 'Save me. I just bought a bike.', 'Save me. The raccoon looked at me funny.', 'Save me. I’m the only one here who likes your cooking.', 'Save me and I’ll stop humming.', 'Save me. I haven’t finished my show.', 'Save me. I bruise like a pear.', 'Save me. My last words aren’t ready.'],
  beg: ['I’ve never looked worse and I’ve never loved you more.', 'You and me. We could own a boat.', 'If I go, who’s going to laugh at your jokes? Look around.', 'I will wash your car with my own shirt.', 'I’ve done nothing wrong tonight that you can prove.', 'Cut the other one. They chew loud.', 'Put the Knife down and nobody has to be me.', 'I have a houseplant that only knows me.', 'I can’t die. I have leftovers.', 'Spare me and I’ll name a sandwich after you.', 'I’m small. You’d barely notice I was still here.', 'Not the face. Not the rest of it either.', 'I’d be a terrible ghost. I’d apologize.', 'Take my snacks. Take their life.', 'Remember when I held your coat? I do.', 'I’ll be your alibi. For anything. Ask me later.', 'Think of the group photo. Think of the hole in it.', 'I’m the glue. You don’t cut glue.', 'I’ll carry you to the car. Tonight. You don’t even have to be tired.', 'If you cut me I’ll know everything, and I’m so petty.', 'I’ll tell your mom you were kind today.', 'You don’t want my blood on that shirt. It’s a nice shirt.', 'I let you have the good chair.', 'I’m begging you in lowercase so nobody hears.', 'Cut them and I’ll never tell anybody what I saw you eat.', 'I’d do it for you. I’d hate it. I’d do it.', 'You’ll have to sit next to my empty chair. All night. It creaks.', 'I have one good year left in me and it’s this one.'],
  nice: ['You have the calm, powerful energy of a cow on a hill.', 'You smell like a hotel.', 'I’d help you move. On a Sunday. With stairs.', 'Your laugh should be a ringtone.', 'Nobody loads a dishwasher like you.', 'You’re like if a golden retriever had a law degree.', 'I’d take a medium-sized injury for you.', 'You have the forearms of somebody who owns a boat.', 'I told my mom about you. Good things.', 'I’ve always thought of you as the main one.', 'You’d survive in the woods. You’d be running the woods.', 'If you were a sandwich, you’d be the good half.', 'You’re the reason I own a nice shirt.', 'Your parking is beautiful.', 'You make sweatpants look like a decision.', 'I’d trust you with my password. It’s your name.', 'Dogs can tell about you. Good things. They’ve said.', 'You walk into a room like you already paid for it.', 'You’d be a great uncle. To anybody.', 'You’re what the other two think they look like.', 'That Knife really brings out your eyes.', 'You hold a Knife like you were born with it. Your poor mother.', 'You’ve got the voice of a man selling a very good lake.', 'I’d follow you into a store I don’t even like.', 'When you’re late, we all say “it’s fine,” and we mean it.', 'You’re the only person I’d let hold my drink and my phone.', 'Your handwriting should be a font.', 'You’d look amazing on money.'],
  stir: ['One of those two doesn’t return shopping carts.', 'I’ve seen one of them clap when a plane lands.', 'One of them microwaves fish at work. I won’t say which.', 'Ask them both what they said about your haircut.', 'One of them owes me eleven dollars. Choose wisely.', 'I’m not saying anything. I’m just raising my eyebrows at you.', 'One of those two says “expresso.”', 'I’d cut both. But that’s me. I’m decisive.', 'One of them reads your texts out loud in a voice.', 'Whichever one you’re thinking, it’s the other one.', 'One of them told everybody “I got you.” Guess how many they got.', 'One of those two would push you off a boat for a good seat on the boat.', 'One of them is smiling. Look. Which one’s smiling.', 'I’d ask them who they saved. And then I’d watch their neck.', 'One of them practiced looking sad in the bathroom.', 'You’re going to pick wrong. That’s okay. I’ll be here.', 'One of them already has a plan for you. It’s got a drawing.', 'Don’t look now, but one of them mouthed “sorry” at me.', 'If I had that Knife we’d be home by now.', 'One of those two has never once offered to drive.'],
}
Object.assign(PILE, {
  // the two with the Knife on the floor between them, to each other
  leave: ['I’m leaving it. I’m literally sitting on my hands.', 'You leave it, I leave it, we go home, we have soup.', 'I’m leaving it. I swear on the raccoon.', 'I don’t even like knives. I use a spoon for everything.', 'Leave it with me. I mean, leave it. With me.', 'Look at my hands. These are leaving hands.', 'I’d never grab it. I’ve got a bad wrist and a good heart.', 'We could be the two people who left it. They’d build a statue. A small one.', 'If I grab it, you can have my car. It’s a bad car. That’s how sure I am.', 'I’m leaving it. Tell your face to relax.', 'I promise. And I’m telling you that before you ask.', 'I’ll leave it. I left the oven on once, I can leave anything.'],
  // everybody who’d like them both to grab it
  grab: ['They’re going to grab it. I saw their hand twitch.', 'They told me they’re grabbing it. Just so you know.', 'Look at that face. That’s a grabbing face.', 'If you leave it, you’ll be telling this story for years, and not the good version.', 'I’d grab it. But what do I know. Everything.', 'They’ve been lying all night. Why would they stop now?', 'You’ll hate yourself if you leave it. I’d hate you a bit too.', 'Leave it if you want. They won’t.', 'That Knife’s got your name on it. I wrote it on there.', 'They just winked at me. Not in a nice way.', 'Trust them. Ha. Sorry. I couldn’t even type it.', 'Grab it. Do it for me. I died for this.'],
})
export const pull3 = (kind, used, rnd = Math.random) => {
  const fresh = PILE[kind].filter((x) => !used.has(x)), from = fresh.length >= 3 ? fresh : PILE[kind], out = []
  while (out.length < 3) { const x = from[Math.floor(rnd() * from.length)]; if (!out.includes(x)) out.push(x) }
  return out
}

// ---------- how it works, in the time it takes to say it ----------
export const how = [
  ['The raccoon pulls three names out of the trash.', 'Everybody secretly saves one of the three. Not yourself.'],
  ['Most saves is safe, gets the Knife, and cuts one of the other two.', 'Tell anybody “I got you.” It’s free. It doesn’t have to be true.'],
  ['Tie? The Knife’s on the floor between you.', 'You both leave it: you’re both safe, and the third one’s cut. One of you grabs it: that one gets the Knife. You both grab it: the raccoon gets it, and the dead say who’s cut.'],
  ['Dead is good.', 'You see what everybody really did. You show everybody one true thing. You still save somebody every round, the dead pick one of the next three, and the raccoon works for you.'],
  ['The last two get the Knife on the floor.', 'They both leave it: they both win. One grabs it: that one wins. They both grab it: the dead win. All of them.'],
  ['Just two of you?', 'You start at the end. A point each, a point for the one who grabbed it, or a point for the raccoon. First to three.'],
]
