import { describe, expect, test } from "bun:test";
import { getStepBlocker, resolveStep, type PlaceOrderStepState } from "../src/utils/placeOrderSteps";

const ready: PlaceOrderStepState = { itemCount: 1, minimum: 3500, shortfall: 0, deliveryFromCity: "Lahore", deliveryAddress: "House 1, Street 2, Gulberg" };

describe("three-step Place Order", () => {
  test("step 1 needs at least one item", () => {
    expect(getStepBlocker(1, { ...ready, itemCount: 0 })).toContain("Add at least one item");
    expect(resolveStep(2, { ...ready, itemCount: 0 }).step).toBe(1);
  });
  test("step 1 stops an order below the minimum order price", () => {
    const blocker = getStepBlocker(1, { ...ready, shortfall: 1000 });
    expect(blocker).toContain("3,500");
    expect(blocker).toContain("1,000");
  });
  test("step 2 needs a shopping city and a full delivery address", () => {
    expect(getStepBlocker(2, { ...ready, deliveryFromCity: "" })).toContain("city");
    expect(getStepBlocker(2, { ...ready, deliveryAddress: "short" })).toContain("delivery address");
    expect(resolveStep(3, { ...ready, deliveryAddress: "short" }).step).toBe(2);
  });
  test("a complete order can reach the review step and go back freely", () => {
    expect(resolveStep(3, ready)).toEqual({ step: 3, blocker: null });
    expect(resolveStep(1, { ...ready, itemCount: 0 })).toEqual({ step: 1, blocker: null });
  });
});
