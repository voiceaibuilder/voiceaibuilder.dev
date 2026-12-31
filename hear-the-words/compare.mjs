#!/usr/bin/env node
// node compare.mjs said.txt transcript.txt
import fs from "node:fs";
import { pathToFileURL } from "node:url";

// The details that change what a caller gets. Each entry lists the accepted spellings.
export const CHECKS = [
  ["name", [/\bnatarajan\b/]],
  ["phone number", [/555[- ]?0142/]],
  ["date", [/march (9|9th|ninth)\b/]],
  ["party size", [/\b(15|fifteen)\b/]],
  ["the word not, before fifty", [/\bnot (50|fifty)\b/]],
  ["budget", [/\$12\.50|twelve dollars and fifty cents/]],
  ["the word not, before call", [/\bdo not call\b/]],
  ["time", [/before (10|ten)\b/]],
  ["reference letter and number", [/\bA[- ,]*(407|four,? zero,? seven)\b/], "exact case"],
];

export function compare(text) {
  const t = text.toLowerCase().replace(/\s+/g, " ");
  const exact = text.replace(/\s+/g, " "); // a lost capital "A" reads as the word "a", not the letter
  return CHECKS.map(([detail, ok, mode]) => ({ detail, heard: ok.some((r) => r.test(mode ? exact : t)) }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [said, heard] = process.argv.slice(2);
  if (!said || !heard) { console.error("usage: node compare.mjs said.txt transcript.txt"); process.exit(2); }
  console.log("SAID:  " + fs.readFileSync(said, "utf8").trim());
  const text = fs.readFileSync(heard, "utf8").trim();
  console.log("HEARD: " + text.replace(/\s+/g, " "));
  const rows = compare(text);
  for (const r of rows) console.log(`${r.heard ? "ok  " : "MISS"} ${r.detail}`);
  console.log(`${rows.filter((r) => !r.heard).length} of ${rows.length} details missed`);
}
