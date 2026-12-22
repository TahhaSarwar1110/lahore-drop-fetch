import { describe, expect, it } from "bun:test";
import { getPaymentAmountMismatch } from "../src/utils/paymentVerification";

describe("manager payment amount confirmation", () => {
  it("requires confirmation when the manager enters less than the submitted amount", () => {
    expect(getPaymentAmountMismatch(700, 778)).toEqual({
      submittedAmount: 778,
      enteredAmount: 700,
      difference: 78,
      direction: "less",
    });
  });

  it("requires confirmation when the manager enters more than the submitted amount", () => {
    expect(getPaymentAmountMismatch(850, 778)).toEqual({
      submittedAmount: 778,
      enteredAmount: 850,
      difference: 72,
      direction: "greater",
    });
  });

  it("requires confirmation for Rs. 8,000 against the customer's Rs. 2,640 advance", () => {
    expect(getPaymentAmountMismatch(8000, 2640)).toEqual({
      submittedAmount: 2640,
      enteredAmount: 8000,
      difference: 5360,
      direction: "greater",
    });
  });

  it("does not interrupt an exact match or a legacy payment without a submitted amount", () => {
    expect(getPaymentAmountMismatch(778, 778)).toBeNull();
    expect(getPaymentAmountMismatch(778, null)).toBeNull();
    expect(getPaymentAmountMismatch(778, undefined)).toBeNull();
  });
});
