import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const input = process.argv.slice(2);
const args = [];
for (let index = 0; index < input.length; index += 1) {
  if (input[index] === "--host") args.push("--hostname", input[++index] ?? "0.0.0.0");
  else if (input[index] !== "--strictPort") args.push(input[index]);
}
const binary = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url));
const child = spawn(process.execPath, [binary, "dev", "--webpack", ...args], { stdio: "inherit" });
child.on("exit", (code, signal) => signal ? process.kill(process.pid, signal) : process.exit(code ?? 0));
