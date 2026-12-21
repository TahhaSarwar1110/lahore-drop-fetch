import { expect, test } from "bun:test";
import { isPasswordValid, passwordPolicySchema } from "../src/utils/passwordPolicy";

test("password needs at least 6 characters", () => {
  expect(isPasswordValid("a1@bc")).toBe(false);
  expect(isPasswordValid("a1@bcd")).toBe(true);
});
test("password needs at least 1 number", () => {
  expect(isPasswordValid("secure@pass")).toBe(false);
});
test("password needs at least 1 special character", () => {
  expect(isPasswordValid("secure123456")).toBe(false);
  expect(isPasswordValid("secure@123456")).toBe(true);
});
test("schema applies the same policy", () => {
  expect(passwordPolicySchema.safeParse("abcdef").success).toBe(false);
  expect(passwordPolicySchema.safeParse("abc#12").success).toBe(true);
});
