import { spawnSync } from "node:child_process";
import { loadEnvFile } from "node:process";

const target = process.argv[2];
if (!["preview", "production"].includes(target)) throw Error("Choose preview or production");
const branch = target === "preview" ? "sandbox" : "main";
const repository = "https://github.com/Dhirajcode18/Callsync.git";
const cli = process.env.AWS_CLI_PATH || "aws";
function aws(args, input) {
  const result = spawnSync(cli, ["amplifygen3", ...args], {
    stdio: [input ? "pipe" : "inherit", "inherit", "inherit"], input,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

aws(["app", "list"]);
aws(["app", "get", "--app", "callsync"]);
if (process.argv.includes("--configure-mail")) {
  loadEnvFile(".env.local");
  const key = process.env.RESEND_API_KEY?.trim();
  const sender = process.env.INVITATION_FROM_EMAIL?.trim();
  if (!key || /x{4,}/i.test(key) || !sender) throw Error("Check local Resend settings");
  aws(["var", "set", "RESEND_API_KEY", "--secret", "-e", target], key + "\n");
  aws(["var", "set", "INVITATION_FROM_EMAIL", sender, "-e", target]);
}
if (process.argv.includes("--connect") && target === "preview") {
  // Connecting Git sets default branch triggers. Hold main until sandbox acceptance.
  aws(["app", "edit", "--git", repository, "--git-branch", "main"]);
  aws(["env", "edit", "--deploy-on-push", "disable", "--deploy-on-pull-request", "disable",
    "--deploy-on-fork-pull-request", "disable", "-e", "production"]);
  aws(["env", "get", "-e", "production"]);
}
aws(["env", "edit", "--git-branch", branch, "--deploy-on-push", "enable", "-e", target]);
aws(["env", "get", "-e", target]);
