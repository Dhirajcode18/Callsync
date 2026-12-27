export const onboardingChannelNames = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
  voice: "Voice",
} as const;

export type OnboardingChannel = keyof typeof onboardingChannelNames;
export type ChannelConfigurationCheck =
  | "credentials_present"
  | "credentials_required"
  | "provider_selection_required";

export type OnboardingChannels = Partial<Record<OnboardingChannel, ChannelConfigurationCheck>>;

export const channelConfigurationLabels: Record<ChannelConfigurationCheck, string> = {
  credentials_present: "Server credentials present",
  credentials_required: "Server credentials required",
  provider_selection_required: "Telephony provider selection required",
};
