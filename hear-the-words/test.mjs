#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import { compare } from "./compare.mjs";
const said = fs.readFileSync(new URL("said.txt", import.meta.url), "utf8");
assert.ok(fs.statSync(new URL("sample.mp3", import.meta.url)).size > 10000);
assert.deepEqual(compare(said).filter((r) => !r.heard), []);
const wrong = said.replace("Natarajan", "Nadarajan").replace("not fifty", "fifty");
assert.deepEqual(compare(wrong).filter((r) => !r.heard).map((r) => r.detail), ["name", "the word not, before fifty"]);
const nova = "Hello. My name is Priya Nadarajan. Please call me back at 555-0142. I would like a table on March 9 for 15 people, not 50. My budget is $12.50 each. Do not call before ten. The reference is a 407.";
assert.deepEqual(compare(nova).filter((r) => !r.heard).map((r) => r.detail), ["name", "reference letter and number"]);
console.log("ok  the sample is present and a wrong name and a lost \"not\" are both caught\npassed");
