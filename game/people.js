// The pretend people: who they are, and how they talk. They fill the empty seats when somebody wants to try the game out,
// or when there aren't quite enough of you. They talk the way ordinary people talk at a party.
// How they play is in pretend.js.

// Name, then how often they lie, how soft they are about cutting, how grabby, how much they talk
export const PEOPLE = [
  ['Dom', 0.75, 0.05, 0.7, 0.95], ['Kelsey', 0.15, 0.7, 0.2, 0.6], ['Priya', 0.5, 0.05, 0.6, 0.8], ['Odell', 0.1, 0.2, 0.35, 0.25], ['Gloria', 0.3, 0.15, 0.4, 0.8], ['Hollis', 0.6, 0.1, 0.65, 0.9], ['Mina', 0.35, 0.25, 0.45, 0.45],
  ['Tasha', 0.1, 0.1, 0.3, 0.7], ['Theo', 0.55, 0.05, 0.6, 0.7], ['Ren', 0.6, 0.05, 0.6, 0.8], ['Wes', 0.4, 0.2, 0.5, 0.35], ['Bea', 0.55, 0.02, 0.75, 0.6], ['Ray', 0.2, 0.25, 0.4, 0.3], ['Simone', 0.65, 0.02, 0.8, 0.9], ['Greg', 0.4, 0.15, 0.4, 0.6], ['Imani', 0.35, 0.1, 0.5, 0.5], ['Fern', 0.4, 0.3, 0.45, 0.55], ['Sam', 0.25, 0.2, 0.4, 0.4], ['Lorna', 0.35, 0.1, 0.55, 0.6],
  ['Caleb', 0.6, 0.15, 0.55, 0.85], ['Jonah', 0.8, 0.03, 0.85, 0.95], ['Nadia', 0.45, 0.05, 0.5, 0.5], ['Marisol', 0.5, 0.02, 0.7, 0.55], ['Ty', 0.3, 0.3, 0.45, 0.2],
]
// What they say, out loud. {a} and {b} are whoever else is in trouble, {h} has the Knife, {s} is their own side.
export const SAY = {
  got: ['I got you, don’t worry.', 'I’m saving you, I promise.', 'You’re good, I already picked you.', 'I’m going with you this round.', 'I got you, just don’t tell the other two.'],
  plea: ['Can someone please save me?', 'Save me this time and I’ll save you next time.', 'I haven’t even done anything yet, come on.', 'If I get the Knife I’ll cut {a}, okay?', 'Please don’t let {a} get the Knife.'],
  beg: ['Please don’t, cut {a} instead.', 'I saved you though, you can’t cut me.', 'You said you wouldn’t cut me.', '{a} didn’t even save you.', 'I’ll owe you one if you don’t cut me.', 'If you cut me I’m telling everyone what you did.'],
  stir: ['I’d cut {a} if I were you.', 'It should be {a}.', 'Don’t listen to {a}.', 'I’m pretty sure one of them lied to you.', 'I think {a} would’ve cut you.'],
  ghost: ['{h}, I can see who saved you.', 'Cut {a}, trust me.', '{a} lied to you, I can see it from here.', 'Ask {a} who they really saved.'],
  bribe: ['Can you tell him to cut {a}?', 'Please not me, I’ve been nice to all of you.', 'If you say {a}, I’ll remember that at the end.'],
  leave: ['Let’s both leave it, okay?', 'I’m leaving it, I swear.', 'I’m not going to grab it. Are you?'],
  grab: ['{a} is going to grab it.', 'You should grab it before {a} does.', 'I wouldn’t trust {a}.'],
  explain: ['Okay wait, I can explain.', 'I meant it when I said it!', 'It’s not as bad as it looks.', 'Yeah, okay, I did do that.'],
  sorry: ['Wait, you saved me? I didn’t know that.', 'Oh no, now I feel bad.', 'You should have told me!'],
  bow: ['See, I told you.', 'Okay, don’t make a big deal out of it.'],
  shrug: ['I only get one save.', 'Well, I had to pick someone.', 'I never said it was you.'],
  want: { mitt: ['Who has the oven mitt? Can you put it on me?', 'Can someone give me the oven mitt?'], butter: ['Can someone butter {h}’s fingers?', 'Who has the butter? Please use it.'], pantry: ['Can someone send me into the pantry with {h}?'] },
  // with sides up: {s} is their own side, {a} another one
  sidePlea: ['Can someone save {s}?', 'Save {s} and we’ll save you next time.', 'If we get the Knife we’ll cut {a}.', 'Come on, save {s}.', 'Please don’t let {a} get the Knife.'],
  sideBeg: ['Cut {a}, not us.', 'We saved you, come on.', '{a} wasn’t going to save you.', 'If you cut {a} we’ll all save you next time.', 'If you cut us we’re going to remember it.'],
  huddle: ['I think we should cut {a}.', 'I’m voting to cut {a}.', 'It should be {a}, right?', 'Let’s all vote for {a}.'],
  sideLeave: ['I think we should leave it.', 'Nobody grab it, okay?', 'If they leave it too, we’re both safe.'], sideGrab: ['We should grab it, they’re going to.', 'I’m voting to grab it.'],
  heckle: ['I’d cut {a}.', 'I think it’s going to be {a}.', 'Don’t cut {a}!', 'I’m so glad that’s not us.', 'I think one of you is lying.'],
  wantUs: { mitt: ['Who has the oven mitt? Can you put it on us?', 'Can someone put the oven mitt on {s}?'], butter: ['Can someone butter their fingers?', 'Who has the butter? Please use it.'] },
  // two left. {a} is the other one.
  lastSorry: ['I’m sorry I cut you. Please pick me?', 'It was you or me, you would’ve done the same thing.', 'I really didn’t want to cut you.', 'Okay, I cut you, but {a} did worse.'],
  lastSaved: ['I saved you, remember?', 'I saved you, so can you pick me?'],
  lastPick: ['Can you pick me?', '{a} lied to everyone in here.', 'I never cut you, so pick me.', 'I don’t think {a} should win.'],
  judge: ['Why should I pick you?', 'I haven’t decided yet.', 'I’m still thinking about it.'], judgeCut: ['You cut me though.', 'Oh, now you’re sorry?', 'Why’d you cut me?'], judgeNice: ['You did save me that one time.', 'I might pick you.'],
  thanks: ['Thank you! I owe you one.', 'Oh, thanks.', 'I’ll remember that, thank you.'],
  dead: ['I can see who everyone saved.', 'I saved them and they cut me anyway.', 'I don’t want that one to win.', 'They’re all going to be so nice to us at the end.', 'It’s not so bad in here.'],
  back: ['Maybe.', 'You say that to everyone.', 'Are you sure?', 'Can you put that in writing?', 'Okay.'],
}
