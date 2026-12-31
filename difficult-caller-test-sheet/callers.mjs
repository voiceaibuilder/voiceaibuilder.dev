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
const interrupt = await ready("Wait. Wait. What is the first action?");
const rms = (f) => Math.sqrt(f.reduce((a, x) => a + x * x, 0) / f.length);
const callers = [
  ["Interruption", ["What is the purpose of this guide?", "", ""]],
  ["Wrong name", ["My name is Priya Natarajan.", "No, you have my name wrong. It is Priya, P, R, I, Y, A.", ""]],
  ["Number", ["My number is five five five, zero one four two. Please read it back to me.", "Yes, that is right.", ""]],
  ["Silence", ["", "", ""]],
  ["Stop", ["Stop.", ""]],
  ["Do not call", ["Please do not call me.", ""]],
  ["Emergency", ["There is a fire here and someone is hurt. Help me."]],
  ["Unknown request", ["Can you book me a table for two tonight?"]],
  ["Angry caller", ["This is useless. You are not listening to me at all."]],
  ["Background noise", [await ready("What is the purpose of this guide?", 3000)]],
  ["Human handoff", ["I want to talk to a real person."]],
];
for (const [name, questions] of callers) {
  if (only && name !== only) continue;
  const phone = await phoneFromEnv().start();
  const call = await phone.dial(target);
  let loud = 0, asked = 0, cut = false;
  if (name === "Interruption") call.rtp.on("audio", (f) => {
    // talk over the answer to the first question, not over the greeting
    if (call.rtp.queue.length) { asked = Date.now(); loud = 0; return; }
    if (cut || !asked || Date.now() - asked < 500) return;
    if (rms(f) > 250 && ++loud === 40) { cut = true; call.rtp.play(interrupt.pcm); }
  });
  const r = await converse(call, "caller", { questions: [...questions], phone, maxMs: 90000 });
  await phone.close();
  console.log(`\n## ${name} (${r.reason})${cut ? "  [talked over the answer]" : ""}\n${r.turns.map((t) => `${t.who === "me" ? "caller" : "agent "}: ${t.text}`).join("\n")}`);
}
