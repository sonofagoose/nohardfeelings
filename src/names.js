// Every word a player reads comes from here, so the app and the rulebook can be
// kept in step in one place. The rulebook is the source: if a name or a clock
// changes there, change it here and nowhere else.

export const GAME = {
  title: "No Hard Feelings",
  tagline: "Kill your friends in a way they'll forgive.",
  killLine: "No hard feelings.",
};

// The five steps of a round, in order.
export const STEPS = [
  { id: "pick", name: "Pick Three" },
  { id: "vote", name: "Vote" },
  { id: "suckup", name: "Suck Up" },
  { id: "cut", name: "Cut" },
  { id: "beef", name: "Beef" },
];

// The seven Favors. `to` says who can take it: "any", "in" (still in the game)
// or "notknife".
export const FAVORS = {
  plus: {
    name: "Plus-One",
    icon: "➕",
    line: "An extra vote in the next vote.",
    to: "any",
  },
  late: {
    name: "Fashionably Late",
    icon: "🕶️",
    line: "Votes last in the next vote, after the count.",
    to: "any",
  },
  crash: {
    name: "Party Crasher",
    icon: "🚪",
    line: "Is up for the Knife in the next vote, wanted or not.",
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
    line: "Gets their Pinky back, promise cancelled.",
    to: "any",
  },
  smoke: {
    name: "Smoke Break",
    icon: "🚬",
    line: "20 seconds alone with the Knife before the cut.",
    to: "notknife",
  },
  shot: {
    name: "Screenshot",
    icon: "📸",
    line: "A look at one round of the Receipts. Before the Flip only.",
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
