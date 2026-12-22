// Use a native, non-passive listener: React's wheel listener can be passive.
export function installNumberInputScrollGuard(input: HTMLInputElement) {
  const onWheel = (event: WheelEvent) => {
    if (input.type === "number") event.preventDefault();
  };
  input.addEventListener("wheel", onWheel, { passive: false });
  return () => input.removeEventListener("wheel", onWheel);
}