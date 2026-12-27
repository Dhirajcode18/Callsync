import { after } from "next/server";
import { z } from "zod";
import { platformHost } from "@/lib/auth/platform-host";
import { passwordResetEmailConfigured, resetPassword, sendPasswordReset } from "@/lib/auth/password-reset";
import { configured } from "@/lib/db/pool";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), email: z.string().trim().max(254).email().toLowerCase() }),
  z.object({
    action: z.literal("reset"),
    token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    password: z.string().min(8).max(256),
  }),
]);
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });

export async function POST(request: Request) {
  const host = request.headers.get("host");
  const origin = request.headers.get("origin");
  if (!host || platformHost(host) || request.headers.get("sec-fetch-site") === "cross-site" ||
      (origin && !["https://" + host, "http://" + host].includes(origin)) ||
      !request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ error: "Invalid password reset request." }, 403);
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Check the email, new password, or reset link and try again." }, 400);
  const data = parsed.data;

  try {
    if (!configured() || (data.action === "request" && !passwordResetEmailConfigured())) {
      return json({ error: "Password reset email isn’t configured for this server. Contact your workspace administrator." }, 503);
    }
    if (data.action === "request") {
      after(async () => {
        try {
          await sendPasswordReset(data.email);
        } catch {
          console.error("Password reset email could not be submitted");
        }
      });
      return json({ message: "If this email can receive a reset link, it will arrive shortly." }, 202);
    }
    const signInPath = await resetPassword(data.token, data.password);
    return signInPath
      ? json({ signInPath })
      : json({ error: "This reset link has expired or was already used. Request a new one." }, 410);
  } catch {
    return json({ error: "Password reset is temporarily unavailable. Try again shortly." }, 503);
  }
}
