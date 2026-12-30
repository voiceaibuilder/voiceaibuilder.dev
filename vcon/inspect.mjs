#!/usr/bin/env node
// node inspect.mjs sample.json    Who was on the call, what happened and what software made of it.
// It prints no addresses, numbers or recording links, so the output is easier to share than the file.
import fs from "node:fs";
import { pathToFileURL } from "node:url";

export function inspect(v) {
  if (!v?.vcon || !Array.isArray(v.parties) || !Array.isArray(v.dialog)) throw new Error("not a vCon: it needs vcon, parties and dialog");
  const lines = [`version ${v.vcon}`, `parties ${v.parties.length}: ${v.parties.map((p, i) => `${i} ${p.name || "(no name)"}`).join(", ")}`];
  for (const d of v.dialog) lines.push(`dialog ${d.type}${d.duration ? `, ${d.duration} seconds` : ""}${d.url ? ", audio at a link" : ""}`);
  for (const a of v.analysis || []) {
    lines.push(`analysis ${a.type}`);
    if (a.type === "transcript" && Array.isArray(a.body)) for (const t of a.body) lines.push(`  speaker ${t.speaker}: ${t.text}`);
  }
  return lines;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) { console.log("usage: node inspect.mjs <file.json>"); process.exit(2); }
  try { console.log(inspect(JSON.parse(fs.readFileSync(file, "utf8"))).join("\n")); } catch (e) { console.error(e.message); process.exit(1); }
}
