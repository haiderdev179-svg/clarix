import { expect, test } from "vitest";
import { FREE_TOKEN_LIMIT, usageOf } from "./usage";

test("a plan with tokens left is not blocked", () => {
  expect(usageOf({ creditedUnits: 25000, consumedUnits: 100 }).isOverLimit).toBe(false);
});

test("a used up plan is blocked and never shows below zero", () => {
  const usage = usageOf({ creditedUnits: 25000, consumedUnits: 26085 });
  expect(usage).toMatchObject({ isOverLimit: true, remaining: 0, percent: 100 });
});

test("without plan credits the free limit applies", () => {
  expect(usageOf(undefined).isOverLimit).toBe(false);
  expect(usageOf({ creditedUnits: 0, consumedUnits: FREE_TOKEN_LIMIT }).isOverLimit).toBe(true);
});
