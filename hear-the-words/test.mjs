#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import { compare } from "./compare.mjs";
const said = fs.readFileSync(new URL("said.txt", import.meta.url), "utf8");
assert.ok(fs.statSync(new URL("sample.mp3", import.meta.url)).size > 10000);
assert.deepEqual(compare(said).filter((r) => !r.heard), []);
const wrong = said.replace("Natarajan", "Nadarajan").replace("not fifty", "fifty");
assert.deepEqual(compare(wrong).filter((r) => !r.heard).map((r) => r.detail), ["name", "the word not, before fifty"]);
console.log("ok  the sample is present and a wrong name and a lost \"not\" are both caught\npassed");
