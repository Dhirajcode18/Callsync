import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";

const require = createRequire(import.meta.url);
const cwd = fileURLToPath(new URL("../", import.meta.url));
const frontendArgs = process.argv.slice(2).map(arg => arg.replace(/^--hostname(?==|$)/, "--host"));
const commands = [
  [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", "3001"],
  [require.resolve("vite/package.json").replace(/package\.json$/, "bin/vite.js"), ...frontendArgs],
];
const servers = commands.map(args => spawn(process.execPath, args, {cwd, stdio: "inherit"}));

function stop(code) {
  process.exitCode = code;
  for (const server of servers) {
    if (server.exitCode === null && !server.killed) server.kill();
  }
}

for (const server of servers) {
  server.once("error", error => {
    console.error(error);
    stop(1);
  });
  server.once("exit", code => {
    if (process.exitCode === undefined) stop(code ?? 1);
  });
}
process.once("SIGINT", () => stop(0));
process.once("SIGTERM", () => stop(0));
