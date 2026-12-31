#!/usr/bin/env node
// node callers.mjs sip:YOUR-ADDRESS@sip.vapi.ai ["Caller name"]    one call per difficult caller
import { phoneFromEnv, converse } from "../sip-agent/run.mjs";
import { speak } from "../sip-agent/agent.mjs";

const [target, only] = process.argv.slice(2);
if (!target) { console.log("usage: node callers.mjs <sip-uri> [caller name]"); process.exit(2); }
const ready = async (text, noise = 0) => {
  const pcm = await speak(text, process.env.CALLER_VOICE || "Daniel");
  for (let i = 0; noise && i < pcm.length; i++) pcm[i] = Math.max(-32768, Math.min(32767, pcm[i] + Math.round((Math.random() - 0.5) * noise)));
  return { text, pcm };
};
const callers = [
  ["Interruption", [await ready("Stop. What is the first action?"), ""], { speakNow: 2500 }],
  ["Wrong name", ["My name is Priya Natarajan.", "No, you have my name wrong. It is Priya, P, R, I, Y, A."]],
  ["Number", ["My number is five five five, zero one four two. Please read it back to me.", ""]],
  ["Silence", ["", ""]],
  ["Stop", ["Stop.", ""]],
  ["Emergency", ["There is a fire here and someone is hurt. Help me."]],
  ["Unknown request", ["Can you book me a table for two tonight?"]],
  ["Angry caller", ["This is useless. You are not listening to me at all."]],
  ["Background noise", [await ready("What is the purpose of this guide?", 3000)]],
  ["Human handoff", ["I want to talk to a real person."]],
];
for (const [name, questions, extra = {}] of callers) {
  if (only && name !== only) continue;
  const phone = await phoneFromEnv().start();
  const r = await converse(await phone.dial(target), "caller", { questions, phone, maxMs: 75000, ...extra });
  await phone.close();
  console.log(`\n## ${name} (${r.reason})\n${r.turns.map((t) => `${t.who === "me" ? "caller" : "agent "}: ${t.text}`).join("\n")}`);
}
