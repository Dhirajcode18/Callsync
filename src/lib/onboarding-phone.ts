export const phoneHint = "Enter 10 digits, optionally preceded by +91.";

export function validOnboardingPhone(value: string) {
  return /^(?:\+91 ?)?\d{10}$/.test(value.trim());
}
