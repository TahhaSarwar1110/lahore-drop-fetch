import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 6;

export const PASSWORD_RULES = [
  { id: "length", label: `At least ${PASSWORD_MIN_LENGTH} characters`, test: (v: string) => v.length >= PASSWORD_MIN_LENGTH },
  { id: "number", label: "At least 1 number (0-9)", test: (v: string) => /[0-9]/.test(v) },
  { id: "special", label: "At least 1 special character (e.g. @ # $ ! %)", test: (v: string) => /[^A-Za-z0-9\s]/.test(v) },
] as const;

export const PASSWORD_POLICY_MESSAGE =
  `Password must be at least ${PASSWORD_MIN_LENGTH} characters and include at least 1 number and 1 special character (e.g. @ # $ ! %).`;

export const COMMON_PASSWORD_MESSAGE =
  "This password is too common and easy to guess. Please choose a different one that still follows the password rules.";

export const isPasswordValid = (value: string) => PASSWORD_RULES.every((rule) => rule.test(value));

export const isRejectedPasswordError = (message: string) =>
  /weak|easy to guess|pwned|should contain|at least \d+ characters/i.test(message);

export const passwordPolicySchema = z.string().max(72, "Password must be 72 characters or fewer").refine(isPasswordValid, PASSWORD_POLICY_MESSAGE);
