// The pretend people: who they are, and how they talk. They fill the empty seats when somebody wants to try the game out,
// or when there aren't quite enough of you. They talk like messy friends around a coffee table.
// How they play is in pretend.js.

// Name, then how often they lie, how soft they are about cutting, how grabby, how much they talk
export const PEOPLE = [
  ['Dom', 0.75, 0.05, 0.7, 0.95], ['Kelsey', 0.15, 0.7, 0.2, 0.6], ['Priya', 0.5, 0.05, 0.6, 0.8], ['Odell', 0.1, 0.2, 0.35, 0.25], ['Gloria', 0.3, 0.15, 0.4, 0.8], ['Hollis', 0.6, 0.1, 0.65, 0.9], ['Mina', 0.35, 0.25, 0.45, 0.45],
  ['Tasha', 0.1, 0.1, 0.3, 0.7], ['Theo', 0.55, 0.05, 0.6, 0.7], ['Ren', 0.6, 0.05, 0.6, 0.8], ['Wes', 0.4, 0.2, 0.5, 0.35], ['Bea', 0.55, 0.02, 0.75, 0.6], ['Ray', 0.2, 0.25, 0.4, 0.3], ['Simone', 0.65, 0.02, 0.8, 0.9], ['Greg', 0.4, 0.15, 0.4, 0.6], ['Imani', 0.35, 0.1, 0.5, 0.5], ['Fern', 0.4, 0.3, 0.45, 0.55], ['Sam', 0.25, 0.2, 0.4, 0.4], ['Lorna', 0.35, 0.1, 0.55, 0.6],
  ['Caleb', 0.6, 0.15, 0.55, 0.85], ['Jonah', 0.8, 0.03, 0.85, 0.95], ['Nadia', 0.45, 0.05, 0.5, 0.5], ['Marisol', 0.5, 0.02, 0.7, 0.55], ['Ty', 0.3, 0.3, 0.45, 0.2],
]
// What they say, out loud. {a} and {b} are whoever else is in trouble, {h} has the Knife, {s} is their own side.
export const SAY = {
  got: ['I got your back, twin. Don’t trip.', 'Trusting you with the Knife, swear on my life.', 'You’re locked in, I already picked you.', 'My vote’s on you this round.', 'I got your back, twin—just don’t tell the other two.'],
  plea: ['Give me the Knife, I’ll do the dirty work.', 'Trust me with the Knife and I’ll return the favor.', 'Put the blade in my hand, I swear I’m chill.', 'If I get the Knife I’m stabbing {a}, easy.', 'Do NOT trust {a} with the Knife.'],
  livingFlip: ['Afterparty, please—give me the Knife and I’ll send {a} straight to you.', 'Y’all know I never crossed you. Trust me with the Knife!', 'Don’t hand {a} the blade, they were talking crazy earlier.', 'I’ll literally owe the whole Afterparty if you give me the Knife.'],
  deadFlip: ['Oh, NOW you want to talk to us?', 'Beg harder. We run the votes now.', 'Remember how nice you weren’t? Yeah, we do.', 'Give me one good reason not to hand the Knife to {a}.'],
  beg: ['Please don’t—stab {a} instead.', 'I literally trusted you with the Knife, you can’t cut me.', 'You put in writing you wouldn’t cut me!', '{a} didn’t even vote for you.', 'Spare me and I’ll owe you one.', 'Stab me and I’m dropping your Receipts from the Afterparty.'],
  stir: ['I’d stab {a} if I were you.', 'It’s gotta be {a}.', 'Don’t buy a word {a} is saying.', 'Pretty sure one of them lied straight to your face.', '{a} would’ve cut you in a heartbeat.'],
  ghost: ['{h}, I’m staring at the Receipts right now.', 'Stab {a}, trust the Afterparty.', '{a} lied to you—I can literally see it.', 'Ask {a} who they ACTUALLY voted for.'],
  bribe: ['Afterparty, sic him on {a}, please!', 'I’ve been an angel to y’all, don’t feed me to the raccoon.', 'Tell him to maul {a} and I’ll never forget it.'],
  leave: ['Let’s call a truce and leave it, yeah?', 'I’m leaving it, swear on everything.', 'Hands off the Knife, truce—you in?'],
  grab: ['{a} is 100% lunging for it.', 'Grab it before {a} snakes you.', 'Zero chance I’d trust {a} to leave it.'],
  explain: ['Okay wait, let me explain!', 'I meant it when I typed it, plans changed!', 'It looks worse on paper than it was!', 'Fine, yeah, I’m trash.'],
  sorry: ['Wait, you voted for me?! Now I feel awful.', 'Oh no, that’s actually tragic.', 'You should’ve told me before I stabbed you!'],
  bow: ['See? Receipts don’t lie.', 'Told you I had your back, twin.'],
  shrug: ['I only get one vote!', 'I had to pick somebody.', 'Never put it in writing, did I?'],
  want: { mitt: ['Who’s holding the oven mitt? Slap it on me!', 'Someone throw me the oven mitt, please!'], butter: ['Somebody butter {h}’s fingers right now!', 'Who has the butter? Drop that Knife!'], pantry: ['Shove me into the pantry with {h}, quick!'] },
  // with sides up: {s} is their own side, {a} another one
  sidePlea: ['Trust {s} with the Knife!', 'Vote {s} and we’ll have your back next round.', 'Give {s} the Knife and we’re cutting {a}.', 'Come on, back {s}.', 'Do NOT let {a} hold the Knife.'],
  sideBeg: ['Cut {a}, not us.', 'We backed you, come on.', '{a} wasn’t voting for you.', 'Cut {a} and we owe you big.', 'Cut us and the Afterparty is gonna hear about it.'],
  huddle: ['We’re cutting {a}, right?', 'I’m voting to cut {a}.', 'Gotta be {a}.', 'Lock in {a}.'],
  sideLeave: ['Call a truce—leave it.', 'Nobody grab it, okay?', 'If we both leave it, we’re safe.'], sideGrab: ['Grab it—no way they leave it.', 'I’m voting grab.'],
  heckle: ['I’d stab {a}.', 'My money’s on {a} going to the Afterparty.', 'Don’t cut {a}!', 'So glad that’s not our side.', 'Somebody on that board is lying.'],
  wantUs: { mitt: ['Who’s got the oven mitt? Throw it on {s}!', 'Someone save {s} with the mitt!'], butter: ['Butter their fingers!', 'Who has the butter? Use it!'] },
  // two left. {a} is the other one.
  lastSorry: ['Look, I stabbed you, no hard feelings—vote for me?', 'It was you or me! You’d have stabbed me too.', 'I hated sending you to the Afterparty.', 'Okay I cut you, but {a} is pure evil.'],
  lastSaved: ['I trusted you with the Knife, remember?', 'I had your back—vote for me!'],
  lastPick: ['Crown me, Afterparty.', '{a} lied to half this room.', 'My hands are clean on you—vote for me.', 'Do NOT let {a} walk away with this.'],
  judge: ['Convince me.', 'Still deciding who’s less trash.', 'Let’s hear the pitch.'], judgeCut: ['You literally stabbed me though.', 'Oh, NOW it’s “no hard feelings”?', 'Explain why you sent me here first.'], judgeNice: ['You did back me that one time.', 'You’re actually in the running.'],
  thanks: ['Legend! I owe you one.', 'Clutch—thank you!', 'I’ll remember that, twin.'],
  dead: ['These Receipts are WILD.', 'They really looked them in the eye and lied.', 'Cannot wait for the Flip.', 'Drinks are cold in the Afterparty.', 'Wait till they see who we put on the board next.'],
  back: ['Maybe.', 'You tell everyone that, twin.', 'Put it in writing then.', 'Sure, totally.', 'We’ll see.'],
}
