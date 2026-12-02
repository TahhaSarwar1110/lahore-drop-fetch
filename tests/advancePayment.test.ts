import { describe, it, expect } from "bun:test";
import { advanceForAmount, validateAdvanceTiers, DEFAULT_ADVANCE_TIERS, advanceStillDue, expectedRemainingAfterAdvance } from "@/utils/advancePayment";

describe("advance tiers", () => {
  it.each([[5000, 30, 1500], [10000, 30, 3000], [15000, 40, 6000], [20000, 40, 8000], [25000, 50, 12500], [50000, 50, 25000], [60000, 60, 36000]])(
    "Rs. %i requires %i%% = Rs. %i", (amount, pct, req) => {
      const r = advanceForAmount(DEFAULT_ADVANCE_TIERS, amount)!;
      expect(r.percent).toBe(pct);
      expect(r.required).toBe(req);
    });
  it("accepts defaults", () => expect(validateAdvanceTiers(DEFAULT_ADVANCE_TIERS)).toBeNull());
  it("rejects gaps", () => expect(validateAdvanceTiers([{ min: 0, max: 100, percent: 30 }, { min: 200, max: null, percent: 40 }])).toMatch(/gaps/));
  it("rejects overlaps", () => expect(validateAdvanceTiers([{ min: 0, max: 100, percent: 30 }, { min: 50, max: null, percent: 40 }])).toMatch(/overlaps/));
  it("rejects 0% and over 100%", () => {
    expect(validateAdvanceTiers([{ min: 0, max: null, percent: 0 }])).toMatch(/percentage/);
    expect(validateAdvanceTiers([{ min: 0, max: null, percent: 101 }])).toMatch(/percentage/);
  });
  it("requires open-ended last tier", () => expect(validateAdvanceTiers([{ min: 0, max: 100, percent: 30 }])).toMatch(/last tier/));
});

describe("advance balances", () => {
  it("unverified payments do not reduce the advance due", () => {
    expect(advanceStillDue({ advance_required_pkr: 12500, paid_amount_pkr: 0 })).toBe(12500);
  });
  it("verified advance leaves the expected remaining", () => {
    const o = { agreed_amount_pkr: 25000, advance_required_pkr: 12500, paid_amount_pkr: 12500 };
    expect(advanceStillDue(o)).toBe(0);
    expect(expectedRemainingAfterAdvance(o)).toBe(12500);
  });
  it("legacy orders have no advance", () => expect(advanceStillDue({ advance_required_pkr: null })).toBe(0));
});
