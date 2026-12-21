// Every word a player reads comes from here, so the app and the rulebook can be
// kept in step in one place. The rulebook is the source: if a name or a clock
// changes there, change it here and nowhere else.

export const GAME = {
  title: "No Hard Feelings",
  tagline: "The party game where the people you cut pick the winner.",
  killLine: "No hard feelings.",
  law: "You can't do yourself any favors.",
  rules: "1.1", // the rulebook version these names and numbers were taken from
};

// The five steps of a round, in order.
export const STEPS = [
  { id: "pick", name: "Pick Three" },
  { id: "vote", name: "Vote" },
  { id: "suckup", name: "Suck Up" },
  { id: "cut", name: "Cut" },
  { id: "beef", name: "Beef" },
];

// The seven Favors, with the one-line text from the rulebook's one-page summary.
// `to` says who it is any use to: "any", "in" (wasted on the dead) or
// "notknife" (can't go to the Knife).
export const FAVORS = {
  plus: {
    name: "Plus-One",
    icon: "➕",
    line: "An extra vote, next Vote.",
    to: "any",
  },
  late: {
    name: "Fashionably Late",
    icon: "🕶️",
    line: "Vote last, next Vote, after the count.",
    to: "any",
  },
  crash: {
    name: "Party Crasher",
    icon: "🚪",
    line: "Up for the Knife as an extra name, next Vote.",
    to: "in",
  },
  dd: {
    name: "Designated Driver",
    icon: "🚗",
    line: "Can't be cut this round. Once a game.",
    to: "in",
  },
  fingers: {
    name: "Crossed Fingers",
    icon: "🤞",
    line: "Take back your Pinky, if no Beef has broken it.",
    to: "any",
  },
  smoke: {
    name: "Smoke Break",
    icon: "🚬",
    line: "20 seconds alone with the Knife after the clock.",
    to: "notknife",
  },
  shot: {
    name: "Screenshot",
    icon: "📸",
    line: "Read one round of the Receipts. Before the Flip only.",
    to: "in",
  },
};

export const FAVOR_ORDER = ["plus", "late", "crash", "dd", "fingers", "smoke", "shot"];

// Clocks, in seconds. These are the rulebook's numbers.
export const CLOCK = {
  pick: 30,
  vote: 60,
  late: 15,
  suckupEach: 30,
  smoke: 20,
  stall: 10,
  beef: 30,
  speech: 60,
  answer: 30,
};

export const LIMITS = { min: 5, max: 10 };

export const flipPoint = (seats) => Math.floor(seats / 2);

// The whole game on one screen, for the app's "How to play". Kept short on
// purpose: the rulebook is where the rules live.
export const HOW_TO = [
  ["Pick Three", "The MC picks three players to be up for the Knife. Not themself, and not last round's Knife."],
  ["Vote", "Everyone still in votes in secret for one of them. Most votes holds the Knife. Next most holds the Shield and is safe this round."],
  ["Suck Up", "30 seconds for each player still in. Say anything to anyone. Give your Favor. Swear your Pinky. The clock never stops."],
  ["Cut", "The Knife cuts one player and says \"No hard feelings.\" Not themself, and not the Shield."],
  ["Beef", "Any broken promises? Say so now. The Afterparty rules by thumbs."],
];

export const HOW_TO_MORE = [
  ["The dead", "Cut players go to the Afterparty. They read the Receipts, every signed vote, and can say anything about them, true or not. The first one dead is the MC and runs the round."],
  ["The Flip", "When half the players are dead, the Receipts are read out loud. From then on the dead do the voting, and everyone still in is up for the Knife except the last one who held it."],
  ["Last Call", "Two players left. The dead question them and vote for the winner. A broken Pinky is a hard feeling: one vote against you."],
  ["Favors", "Your Favor is a power you can never use yourself. Give it to someone else during Suck Up, out loud. They can say no."],
  ["Pinkies", "Your one sworn promise. Hand your Pinky to someone with a promise about what you will do. Keep it and you get it back."],
];

// Party codes: a word and two digits, easy to say across a room.
export const CODE_WORDS = "BEEF TACO SOUP GOAT VIBE MOSH RIFF KICK GRIP DROP FIZZ GLOW HISS JINX LIME MINT NOPE OOPS PUNK QUIZ TOFU WOOF YEET ZINE AMPS BASS CHUG DRUM FUZZ GUAC HYPE ITCH JAMS KALE LOUD MOOD ORBS POGO RAMP TUNE WAVE YARN ZEST BONK CLAP FLIP GULP HOWL JOLT KOOK LURK NEON PEAR WHIZ".split(" ");
