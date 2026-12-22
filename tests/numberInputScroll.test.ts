import { describe, expect, it } from "bun:test";
import { installNumberInputScrollGuard } from "../src/utils/numberInputScroll";

class TestInput extends EventTarget {
  type = "number";
}

describe("number input scrolling", () => {
  it("cancels wheel changes in number fields without cancelling keyboard input", () => {
    const input = new TestInput();
    installNumberInputScrollGuard(input as unknown as HTMLInputElement);
    for (const direction of [-1, 1]) {
      const wheel = new Event("wheel", { cancelable: true });
      Object.assign(wheel, { deltaY: direction * 100 });
      expect(input.dispatchEvent(wheel)).toBe(false);
      expect(wheel.defaultPrevented).toBe(true);
    }
    expect(input.dispatchEvent(new Event("keydown", { cancelable: true }))).toBe(true);
  });

  it("leaves non-number inputs unchanged and handles type changes", () => {
    const input = new TestInput();
    input.type = "text";
    installNumberInputScrollGuard(input as unknown as HTMLInputElement);
    expect(input.dispatchEvent(new Event("wheel", { cancelable: true }))).toBe(true);
    input.type = "number";
    expect(input.dispatchEvent(new Event("wheel", { cancelable: true }))).toBe(false);
  });

  it("removes the listener on cleanup", () => {
    const input = new TestInput();
    const cleanup = installNumberInputScrollGuard(input as unknown as HTMLInputElement);
    cleanup();
    expect(input.dispatchEvent(new Event("wheel", { cancelable: true }))).toBe(true);
  });
});