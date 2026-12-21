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
