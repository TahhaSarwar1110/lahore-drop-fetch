import { z } from "zod";
import { passwordPolicySchema } from "./passwordPolicy";

export const createContactSignupSchema = (minLength: number, maxLength: number, countryName: string) =>
  z.object({
    fullName: z.string().trim().min(2, "Name must be at least 2 characters"),
    phone: z.string().trim().min(1, "Mobile number is required").refine(value => /^\d+$/.test(value) && value.length >= minLength && value.length <= maxLength,
      `Enter a valid ${minLength === maxLength ? minLength : `${minLength}-${maxLength}`} digit mobile number for ${countryName}`),
    email: z.string().trim().email("Enter a valid email address").optional().or(z.literal("")),
    password: passwordPolicySchema,
  });