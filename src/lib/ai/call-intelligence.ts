import { configured,pool } from "@/lib/db/pool";
import { upsertCallRecord } from "@/lib/dal/calls";
import type { Sentiment } from "@/types/database";

export interface CallIntelligenceResult {
  transcript: string;
  summary: string;
  sentiment: Sentiment;
}

async function transcribeWithDeepgram(recordingUrl: string): Promise<string | null> {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key || key.includes("xxxx")) return null;

  try {
    const res = await fetch("https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true", {
      method: "POST",
      headers: {
        Authorization: `Token ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: recordingUrl }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || null;
  } catch {
    return null;
  }
}

async function summarizeWithGemini(transcript: string): Promise<{
  summary: string;
  sentiment: Sentiment;
}> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && !apiKey.includes("xxxx") && transcript) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL || "gemini-2.5-flash")}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Summarize this CRM call in 1 concise sentence and classify sentiment as positive, neutral, or negative. Return JSON {"summary": string, "sentiment": "positive"|"neutral"|"negative"}.\nTranscript:\n${transcript}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed.summary && ["positive", "neutral", "negative"].includes(parsed.sentiment)) {
            return { summary: parsed.summary, sentiment: parsed.sentiment };
          }
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  const lower = transcript.toLowerCase();
  const sentiment: Sentiment =
    lower.includes("cancel") || lower.includes("angry") || lower.includes("issue")
      ? "negative"
      : lower.includes("demo") || lower.includes("interested") || lower.includes("quote")
        ? "positive"
        : "neutral";

  return {
    summary:
      sentiment === "positive"
        ? "Customer expressed clear buying interest and requested pricing/demo follow-up."
        : sentiment === "negative"
          ? "Customer flagged an issue or objection requiring prompt manager attention."
          : "Call completed; standard inquiry logged to Customer 360° timeline.",
    sentiment,
  };
}

export async function analyzeCallWithAI(params: {
  orgId: string;
  providerCallSid: string;
  fromNumber: string;
  toNumber: string;
  recordingUrl?: string | null;
  transcript?: string | null;
}): Promise<CallIntelligenceResult> {
  let transcript = params.transcript || "";
  if (!transcript && params.recordingUrl) {
    transcript = (await transcribeWithDeepgram(params.recordingUrl)) || "";
  }
  if (!transcript) {
    return {transcript:"",summary:"Transcript unavailable",sentiment:"neutral"};
  }

  const { summary, sentiment } = await summarizeWithGemini(transcript);

  if(configured()){
    await pool().query("UPDATE calls SET transcript=$3,ai_summary=$4,sentiment=$5 WHERE org_id=$1 AND provider_call_sid=$2",
      [params.orgId,params.providerCallSid,transcript,summary,sentiment]);
  } else await upsertCallRecord(
    params.orgId,
    {
      provider_call_sid: params.providerCallSid,
      from_number: params.fromNumber,
      to_number: params.toNumber,
      transcript,
      ai_summary: summary,
      sentiment,
      recording_url: params.recordingUrl ?? null,
    },
    true
  );

  return { transcript, summary, sentiment };
}
