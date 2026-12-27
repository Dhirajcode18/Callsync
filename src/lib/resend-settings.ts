export function resendSettings(localTest = false) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey || /x{4,}/i.test(apiKey)) return null;

  const testRecipient = localTest && process.env.NODE_ENV === "development"
    ? process.env.RESEND_TEST_RECIPIENT_EMAIL?.trim().toLowerCase()
    : undefined;
  const sender = process.env.INVITATION_FROM_EMAIL?.trim() ||
    (testRecipient ? "onboarding@resend.dev" : undefined);
  return sender ? { sender, apiKey, testRecipient } : null;
}
