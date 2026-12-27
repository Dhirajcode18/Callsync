import { AccessToken, RoomAgentDispatch, RoomConfiguration, TrackSource } from "livekit-server-sdk";
import { AuthError, requireRole } from "@/lib/auth/session";
import { greeting, voiceProfile } from "@/lib/voice-profile";
import { grant } from "@/lib/knowledge-grant";
import { ownsSources } from "@/lib/knowledge";
import { deflateSync } from "node:zlib";
import { pool } from "@/lib/db/pool";

export async function POST(request: Request) {
  if (request.headers.get("content-type") !== "application/json" ||
      request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Invalid request" }, { status: 403 });
  }
  try {
    const session = await requireRole(["super_admin","agent"]);
    if (session.mode !== "postgres") throw new AuthError("Sign in to test voice", 403);
    const allowed=await pool().query("SELECT id FROM organizations WHERE id=$1 AND voice_enabled",[session.orgId]);
    if (!allowed.rowCount) throw new AuthError("Browser voice is disabled for this organization.",403);
    const input = await request.json().catch(() => null);
    if (input?.confirmPaidTest !== true) {
      return Response.json({error:"Confirm the paid test before connecting. Refresh if you do not see the confirmation."}, {status:400});
    }
    if (input?.language !== "en-IN" && input?.language !== "hi-IN") {
      return Response.json({ error: "Choose English or Hindi." }, { status: 400 });
    }
    const parsed = voiceProfile.optional().safeParse(input.profile);
    if (!parsed.success) return Response.json({error:"Check your agent settings."},{status:400});
    const profile = parsed.data && {...parsed.data, language: input.language};
    const { LIVEKIT_API_KEY, LIVEKIT_API_SECRET, LIVEKIT_URL } = process.env;
    if (LIVEKIT_API_SECRET && /^[*•●·▪]+$/.test(LIVEKIT_API_SECRET)) {
      return Response.json({ error: "LiveKit secret is masked. Save the actual secret in .env.local and restart the voice worker." }, { status: 503 });
    }
    if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !LIVEKIT_URL?.startsWith("wss://")) {
      return Response.json({ error: "Check the LiveKit credentials in .env.local." }, { status: 503 });
    }
    const ids=profile?.sourceIds??[];
    if(!await ownsSources(session,ids)) return Response.json({error:"Check your linked sources."},{status:400});
    // Positions and the previous linear checklist are editor-only for visual flows.
    const flow=profile?.flow?.map(({id,kind,text,next,otherwise})=>({id,kind,text,next,otherwise}));
    const metadata=JSON.stringify({
      language:input.language,profile:profile && {...profile,sourceIds:undefined,flow:undefined,steps:flow?undefined:profile.steps},
      routing:flow?deflateSync(JSON.stringify(flow)).toString("base64"):undefined,
      greeting:profile && greeting(profile),knowledge:ids.length?grant(session,ids,LIVEKIT_API_SECRET):undefined,
    });
    if(Buffer.byteLength(metadata)>4000)
      return Response.json({error:"This voice session is too large. Shorten the flow or notes, or link fewer sources."},{status:400});
    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: crypto.randomUUID(), ttl: 120,
    });
    token.addGrant({
      roomJoin: true, room: "voice-test-" + crypto.randomUUID(),
      canPublish: true, canPublishSources: [TrackSource.MICROPHONE],
      canSubscribe: true, canPublishData: false,
    });
    token.roomConfig = new RoomConfiguration({
      agents: [new RoomAgentDispatch({
        agentName: "business-os-voice", metadata,
      })],
    });
    return Response.json({ url: LIVEKIT_URL, token: await token.toJwt() },
      { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof AuthError) return Response.json({ error: error.message }, { status: error.status });
    return Response.json({ error: "Could not start a voice session." }, { status: 500 });
  }
}
