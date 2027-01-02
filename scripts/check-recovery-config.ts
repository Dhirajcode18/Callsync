import { z } from "zod";
import { resendSettings } from "../src/lib/resend-settings";
import { passwordResetEmailConfigured } from "../src/lib/auth/password-reset";

Object.assign(process.env, { NODE_ENV: "production" });
const env = process.env;
const missing = ["RESEND_API_KEY", "INVITATION_FROM_EMAIL", "PLATFORM_ADMIN_HOST", "WORKSPACE_PUBLIC_URL", "DATABASE_URL"]
  .filter(key => !env[key]?.trim());
if (missing.length) throw Error("Missing recovery configuration: " + missing.join(", "));
const mail = resendSettings();
if (!mail || !z.string().email().safeParse(mail.sender.match(/<([^>]+)>$/)?.[1] ?? mail.sender).success)
  throw Error("Check RESEND_API_KEY and INVITATION_FROM_EMAIL");
if (!passwordResetEmailConfigured()) throw Error("Set WORKSPACE_PUBLIC_URL to a public HTTPS origin");
const workspace = new URL(env.WORKSPACE_PUBLIC_URL!);
const platform = env.PLATFORM_ADMIN_HOST!.trim().toLowerCase();
if (workspace.origin !== env.WORKSPACE_PUBLIC_URL!.replace(/\/$/, "") ||
    !/^[a-z0-9.-]+$/.test(platform) || !platform.includes(".") || platform === workspace.hostname)
  throw Error("Use a workspace HTTPS origin and a separate PLATFORM_ADMIN_HOST hostname");
console.log("Recovery configuration present. Provider delivery still requires an inbox check.");
