#!/usr/bin/env node
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
execFileSync(process.execPath, ["--check", fileURLToPath(new URL("bridge.mjs", import.meta.url))]);
assert.equal(typeof (await import("./bridge.mjs")).startBridge, "function");
console.log("ok  the bridge script parses. Starting it needs FreeSWITCH.\npassed");
