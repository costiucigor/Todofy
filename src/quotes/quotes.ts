export interface Quote {
  text: string;
  author: string;
}

// Short, well-attested quotes only (no popular misattributions)
export const QUOTES: Quote[] = [
  { text: "A journey of a thousand miles begins with a single step.", author: "Lao Tzu" },
  { text: "Well done is better than well said.", author: "Benjamin Franklin" },
  { text: "Lost time is never found again.", author: "Benjamin Franklin" },
  { text: "Little strokes fell great oaks.", author: "Benjamin Franklin" },
  { text: "Diligence is the mother of good luck.", author: "Benjamin Franklin" },
  { text: "Never leave that till tomorrow which you can do today.", author: "Benjamin Franklin" },
  { text: "While we are postponing, life speeds by.", author: "Seneca" },
  { text: "It is not that we have a short time to live, but that we waste a lot of it.", author: "Seneca" },
  { text: "Begin at once to live, and count each separate day as a separate life.", author: "Seneca" },
  { text: "Waste no more time arguing about what a good man should be. Be one.", author: "Marcus Aurelius" },
  { text: "If it is not right, do not do it; if it is not true, do not say it.", author: "Marcus Aurelius" },
  { text: "The happiness of your life depends upon the quality of your thoughts.", author: "Marcus Aurelius" },
  { text: "First say to yourself what you would be; and then do what you have to do.", author: "Epictetus" },
  { text: "No great thing is created suddenly.", author: "Epictetus" },
  { text: "Men are disturbed not by things, but by the views which they take of things.", author: "Epictetus" },
  { text: "Well begun is half done.", author: "Aristotle" },
  { text: "The beginning is the most important part of the work.", author: "Plato" },
  { text: "Our life is frittered away by detail. Simplify, simplify.", author: "Henry David Thoreau" },
  { text: "Go confidently in the direction of your dreams.", author: "Henry David Thoreau" },
  { text: "Write it on your heart that every day is the best day in the year.", author: "Ralph Waldo Emerson" },
  { text: "Finish each day and be done with it.", author: "Ralph Waldo Emerson" },
  { text: "Things which matter most must never be at the mercy of things which matter least.", author: "Johann Wolfgang von Goethe" },
  { text: "The best is the enemy of the good.", author: "Voltaire" },
  { text: "Time stays long enough for anyone who will use it.", author: "Leonardo da Vinci" },
  { text: "Never put off till tomorrow what may be done day after tomorrow just as well.", author: "Mark Twain" },
  { text: "Seize the day, put no trust in tomorrow.", author: "Horace" },
  { text: "Dripping water hollows out stone, not through force but through persistence.", author: "Ovid" },
  { text: "No man ever steps in the same river twice.", author: "Heraclitus" },
  { text: "Practice is the best of all instructors.", author: "Publilius Syrus" },
  { text: "Life is short, art long.", author: "Hippocrates" },
  { text: "Genius is one percent inspiration and ninety-nine percent perspiration.", author: "Thomas Edison" },
  { text: "Slow and steady wins the race.", author: "Aesop" },
  { text: "Little by little does the trick.", author: "Aesop" },
];

// FNV-1a: a stable, well-spread pick for each calendar day
const hash = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

/** Same quote all day long (in local time), a different random one the next day. */
export const quoteOfTheDay = (date: Date): Quote => {
  const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  return QUOTES[hash(day) % QUOTES.length];
};
