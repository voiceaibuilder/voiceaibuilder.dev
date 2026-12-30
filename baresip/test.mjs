#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
execFileSync("sh", ["-n", fileURLToPath(new URL("call.sh", import.meta.url))]);
try { execFileSync("sh", ["-c", "command -v baresip"]); } catch { console.error("baresip is not installed"); process.exit(1); }
console.log("ok  the script parses and baresip is installed. Placing a call is the real check.\npassed");
