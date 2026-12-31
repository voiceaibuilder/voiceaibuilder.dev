#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8").trim();
assert.ok(read("greeting.txt").endsWith("What would you like to know?"));
assert.ok(read("instructions.txt").includes("Boundary: if the answer is not in this guide"));
assert.equal(read("questions.txt").split("\n").length, 4);
console.log("ok  greeting, instructions and four questions are present\npassed");
