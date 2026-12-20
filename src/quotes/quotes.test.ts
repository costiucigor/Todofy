import { expect, test } from "vitest";
import { QUOTES, quoteOfTheDay } from "./quotes";

test("the quote stays the same for the whole local day", () => {
  expect(quoteOfTheDay(new Date(2026, 11, 20, 0, 1))).toBe(quoteOfTheDay(new Date(2026, 11, 20, 23, 59)));
});

test("over a year most quotes come up, without long repeats", () => {
  const seen = new Set<string>();
  let repeatsInARow = 0;
  let previous = "";
  for (let day = 0; day < 365; day++) {
    const { text } = quoteOfTheDay(new Date(2026, 0, 1 + day, 12));
    seen.add(text);
    repeatsInARow += text === previous ? 1 : 0;
    previous = text;
  }
  expect(seen.size).toBeGreaterThan(QUOTES.length * 0.9);
  expect(repeatsInARow).toBeLessThan(20);
});

test("every quote has text and an author", () => {
  for (const quote of QUOTES) {
    expect(quote.text.length).toBeGreaterThan(0);
    expect(quote.author.length).toBeGreaterThan(0);
  }
});
