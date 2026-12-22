import { describe, expect, it } from "bun:test";
import { getSubmittedItemDetails } from "../src/utils/submittedItemDetails";

describe("manager submitted item details", () => {
  it("keeps every supplied field without a category whitelist", () => {
    const data = {
      "Shop/Store Name": "Nishat", "Item Description": "2 piece suit",
      "Dress Code": "NS-123", Quantity: "2", "Expected Price (PKR)": "6000",
      "Pickup Address": "Gulberg", "Special Instructions": "Blue only\nSize medium",
      Brand: "Legacy brand", "Approx. Weight (kg)": "1", "New field": "Keep me",
    };
    expect(getSubmittedItemDetails(data)).toEqual(Object.entries(data).map(([label, value]) => ({ label, value })));
  });
  it("preserves zero and false but skips unfilled optional fields", () => {
    expect(getSubmittedItemDetails({ Price: 0, Required: false, Empty: " ", Missing: null }))
      .toEqual([{ label: "Price", value: "0" }, { label: "Required", value: "false" }]);
  });
  it("supports older JSON strings and structured values without crashing", () => {
    expect(getSubmittedItemDetails('{"Dress Code":"A1"}')).toEqual([{ label: "Dress Code", value: "A1" }]);
    expect(getSubmittedItemDetails({ Options: ["blue", "medium"] })[0].value).toContain('"blue"');
    for (const data of [null, "invalid", "[]", 4]) expect(getSubmittedItemDetails(data)).toEqual([]);
  });
});
