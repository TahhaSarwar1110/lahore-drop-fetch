import { expect, test } from "bun:test";
import { fetchWithTimeout } from "../src/lib/fetchWithTimeout";

test("requests succeed without AbortSignal.timeout and preserve request options", async () => {
  const original = AbortSignal.timeout;
  Object.defineProperty(AbortSignal, "timeout", { value: undefined, configurable: true });
  try {
    let signal: AbortSignal | undefined;
    const request = (async (_url, init) => {
      expect(init?.method).toBe("POST");
      expect(init?.body).toBe("test");
      signal = init?.signal as AbortSignal;
      return new Response("ok");
    }) as typeof fetch;
    expect(await (await fetchWithTimeout("/test", { method: "POST", body: "test" }, 5, request)).text()).toBe("ok");
    await new Promise(resolve => setTimeout(resolve, 10));
    expect(signal?.aborted).toBe(false);
  } finally { Object.defineProperty(AbortSignal, "timeout", { value: original, configurable: true }); }
});

test("slow requests are still aborted", async () => {
  const request = ((_url, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(new Error("request timed out")), { once: true });
  })) as typeof fetch;
  await expect(fetchWithTimeout("/test", {}, 5, request)).rejects.toThrow("request timed out");
});

test("a synchronous request failure becomes a rejected promise and clears its timer", async () => {
  let signal: AbortSignal | undefined;
  const request = ((_url, init) => { signal = init?.signal as AbortSignal; throw new Error("offline"); }) as typeof fetch;
  await expect(fetchWithTimeout("/test", {}, 5, request)).rejects.toThrow("offline");
  await new Promise(resolve => setTimeout(resolve, 10));
  expect(signal?.aborted).toBe(false);
});