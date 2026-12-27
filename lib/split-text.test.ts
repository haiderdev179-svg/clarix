import { expect, test } from "vitest";
import { splitText } from "./split-text";

test("short text stays as one piece", () => {
  const chunks = splitText("Hello    world");
  expect(chunks).toEqual(["Hello world"]);
});

test("long text is cut into small pieces", () => {
  const text = "word ".repeat(400); // 2000 characters
  const chunks = splitText(text);

  expect(chunks.length).toBeGreaterThan(1);

  for (const chunk of chunks) {
    expect(chunk.length).toBeLessThanOrEqual(800);
  }
});

test("next piece repeats the end of the one before", () => {
  const text = Array.from({ length: 400 }, (_, i) => `word${i}`).join(" ");
  const chunks = splitText(text);

  const startOfSecond = chunks[1]!.slice(0, 50);
  expect(chunks[0]).toContain(startOfSecond);
});