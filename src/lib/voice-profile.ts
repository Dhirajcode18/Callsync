import { z } from "zod";
import { flowSchema } from "./conversation-flow";

export const voiceProfile = z.object({
  flow: flowSchema.optional(),
  sourceIds: z.array(z.uuid()).max(12).optional(),
  name: z.string().trim().min(1).max(60),
  voice: z.enum(["shubh", "simran", "priya"]),
  opening: z.string().trim().max(160),
  steps: z.array(z.string().trim().min(1).max(120)).max(6),
  business: z.string().trim().min(1).max(60),
  industry: z.enum(["General", "Clinic", "Real estate", "Education", "Salon"]),
  goal: z.string().trim().min(1).max(180),
  facts: z.string().trim().max(1800),
  language: z.enum(["en-IN", "hi-IN"]),
});
export type VoiceProfile = z.infer<typeof voiceProfile>;
export type StudioAgent = {
  id: string;
  profile: VoiceProfile;
  published: VoiceProfile | null;
  published_at: string | null;
  updated_at: string;
  revision: number;
};

export function greeting(profile: VoiceProfile) {
  if (profile.opening.trim()) return profile.opening.trim();
  return profile.language === "hi-IN"
    ? `नमस्ते! मैं ${profile.business} का एआई सहायक हूँ। मैं आपकी क्या मदद कर सकता हूँ?`
    : `Hi, I'm the AI receptionist for ${profile.business}. How can I help you today?`;
}
