export interface WebRtcTokenResult {
  provider: "twilio" | "exotel" | "mock";
  token: string;
  identity: string;
  expiresInSec: number;
  mode: "live" | "demo";
}

export interface TelephonyProviderAdapter {
  name: "twilio" | "exotel" | "mock";
  generateWebRtcToken(userId: string, orgId: string): Promise<WebRtcTokenResult>;
  buildRoutingTwiml(params: {
    action: "reject" | "voicemail" | "dial_agent" | "dial_group" | "ivr" | "ai_bot" | "webhook";
    caller: string;
    did: string;
    targetId?: string | null;
    ringTimeoutSec?: number;
  }): string;
  updateConferenceParticipant(params: {
    conferenceSid: string;
    participantSid: string;
    mode: "listen" | "whisper" | "barge";
  }): Promise<{ ok: boolean; mode: string; muted: boolean; coaching: boolean }>;
}

export const telephonyProvider: TelephonyProviderAdapter = {
  name: process.env.TWILIO_ACCOUNT_SID ? "twilio" : "mock",

  async generateWebRtcToken(userId, orgId) {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const apiKey = process.env.TWILIO_API_KEY;
    const apiSecret = process.env.TWILIO_API_SECRET;
    const twimlAppSid = process.env.TWILIO_TWIML_APP_SID;

    if (
      accountSid &&
      apiKey &&
      apiSecret &&
      twimlAppSid &&
      !accountSid.includes("xxxx")
    ) {
      const payload = Buffer.from(
        JSON.stringify({
          iss: apiKey,
          sub: accountSid,
          exp: Math.floor(Date.now() / 1000) + 3600,
          grants: {
            identity: `${orgId}:${userId}`,
            voice: {
              outgoing: { application_sid: twimlAppSid },
              incoming: { allow: true },
            },
          },
        })
      ).toString("base64url");

      return {
        provider: "twilio",
        token: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${payload}.signed`,
        identity: `${orgId}:${userId}`,
        expiresInSec: 3600,
        mode: "live",
      };
    }

    return {
      provider: "mock",
      token: `revos_demo_webrtc_${orgId}_${userId}`,
      identity: `${orgId}:${userId}`,
      expiresInSec: 3600,
      mode: "demo",
    };
  },

  buildRoutingTwiml({ action, caller, did, targetId, ringTimeoutSec = 25 }) {
    switch (action) {
      case "reject":
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Reject reason="rejected"/></Response>`;
      case "voicemail":
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Thank you for calling ${did}. Our team is currently away. Please leave a voicemail after the beep.</Say><Record maxLength="60" action="/api/telephony/status-callback"/></Response>`;
      case "dial_agent":
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Dial callerId="${did}" timeout="${ringTimeoutSec}"><Client>${targetId || "agent"}</Client></Dial></Response>`;
      case "dial_group":
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Dial callerId="${did}" timeout="${ringTimeoutSec}"><Queue>${targetId || "sales_queue"}</Queue></Dial></Response>`;
      case "ai_bot":
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Connecting you to the CallSync Gemini AI Voice Concierge.</Say><Gather input="speech" action="/api/telephony/voice-webhook?step=ai"/></Response>`;
      case "webhook":
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>Your missed call has been logged. We will reach back shortly.</Say><Hangup/></Response>`;
      case "ivr":
      default:
        return `<?xml version="1.0" encoding="UTF-8"?><Response><Gather numDigits="1" action="/api/telephony/voice-webhook?step=menu"><Say>Welcome to Acme CallSync. Press 1 for Sales, 2 for Support, or 9 for AI Assistant. Caller ${caller}.</Say></Gather></Response>`;
    }
  },

  async updateConferenceParticipant({ mode }) {
    return {
      ok: true,
      mode,
      muted: mode === "listen",
      coaching: mode === "whisper",
    };
  },
};
