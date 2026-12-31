#!/usr/bin/env node
// node run.mjs mock                    type to the agent, no network and no audio
// node run.mjs answer                  wait for calls and answer them
// node run.mjs call <number-or-uri>    call an agent and ask it the sample questions (ROLE=agent: the agent calls)
// node run.mjs answer-as-caller        answer a call and speak the QUESTIONS, for a second test endpoint
// QUESTIONS='one|two'  SPEAK_NOW_MS=1200 (talk over the greeting)  PAUSE_MS=900  TRACE=1  DELAY_MS  JITTER_MS  LOSS
import { flowBrain } from "./flows.mjs";
import fs from "node:fs";
import readline from "node:readline";
import { pathToFileURL } from "node:url";
import { Phone } from "./sip.mjs";
import { brain, speak, transcribe, listen, rms, GREETING } from "./agent.mjs";
import { vcon } from "./vcon.mjs";

export const QUESTIONS = ["What is the status of order A one zero four one?", "And what about order A one zero four two?", "Thank you, that is all."];

// Drives one side of a call. Resolves with what was said and heard.
const flow = process.env.FLOW ? flowBrain(process.env.FLOW) : null;

export function converse(call, role, { questions = QUESTIONS, handoffTo, phone, maxMs = 90000, maxTurns = 8, lookup, speakNow, ttsDelayMs = 0, onTurn } = {}) {
  const turns = [], state = { lookup }, asked = [...questions];
  let replies = 0;
  const record = { call, role, turns, started: new Date().toISOString(), timings: [], replyGapMs: [], bargeIns: 0 };
  let waitingSince = 0;
  call.rtp.on("audio", (f) => { if (waitingSince && rms(f) > 250) { record.replyGapMs.push(Math.round(performance.now() - waitingSince)); waitingSince = 0; } });
  const say = async (line) => {
    const text = typeof line === "string" ? line : line.text;
    if (ttsDelayMs) await new Promise((r) => setTimeout(r, ttsDelayMs));
    const pcm = line.pcm || await speak(line.spoken || text, line.voice || (role === "caller" ? process.env.CALLER_VOICE || "Daniel" : undefined)); turns.push({ who: "me", text, at: new Date().toISOString() }); call.rtp.play(pcm); };
  return new Promise((resolve) => {
    let busy = Promise.resolve(), closing = false;
    const later = (ms) => new Promise((r) => setTimeout(r, ms));
    const finish = () => { clearTimeout(limit); record.ended = new Date().toISOString(); record.reason = call.endReason; record.rtp = { ...call.rtp.stats }; keep(record); resolve(record); };
    const bye = async () => { closing = true; while (call.rtp.queue.length) await later(100); await later(600); await call.hangup(); };
    const limit = setTimeout(() => call.hangup(), maxMs);
    call.on("end", () => busy.then(finish));
    const begin = () => {
      listen(call, {
        silenceMs: role === "caller" ? 15000 : 8000,
        pauseMs: +(process.env.PAUSE_MS || 900), // how long a quiet ends the other side's turn
        onBargeIn: role === "agent" ? () => { record.bargeIns++; } : undefined, // only the agent yields
        level: state.level,
        onSilence: () => { if (!closing) busy = busy.then(() => handle("")); },
        onUtterance: (pcm) => { if (!closing) busy = busy.then(() => handle(pcm)); },
      });
      const greeting = flow ? flow.greeting : GREETING;
      if (role === "agent" && greeting) busy = busy.then(() => say({ text: greeting, voice: flow?.voice }));
      if (speakNow !== undefined) setTimeout(() => say(asked.shift()), speakNow); // talks over the greeting
    };
    const handle = async (pcm) => {
      if (call.state !== "answered") return;
      const t0 = performance.now();
      const heard = pcm ? await transcribe(pcm) : "";
      const t1 = performance.now();
      if (pcm) turns.push({ who: "them", text: heard, at: new Date().toISOString() });
      onTurn?.(heard);
      if (role === "caller") {
        const next = asked.shift();
        if (next !== undefined && next !== null) { if (next !== "") { await say(next); while (call.rtp.queue.length) await later(20); waitingSince = performance.now(); } record.timings.push({ sttMs: Math.round(t1 - t0), ttsMs: Math.round(performance.now() - t1) }); }
        else await bye();
        return;
      }
      // Loop protection: two agents could answer each other for ever.
      const tb = performance.now();
      const answer = ++replies >= maxTurns ? { say: "We have reached the turn limit. Goodbye.", end: true } : await (flow?.brain || brain)(heard, state);
      const t2 = performance.now();
      if (answer.say) await say({ text: answer.say, spoken: answer.spoken, voice: flow?.voice });
      record.timings.push({ sttMs: Math.round(t1 - t0), brainMs: Math.round(t2 - tb), ttsMs: Math.round(performance.now() - t2) });
      if (answer.handoff && handoffTo) await handoff(answer);
      else if (answer.end) await bye();
    };
    // Back-to-back handoff: a second outbound leg, then audio is passed between the two.
    const handoff = async () => {
      while (call.rtp.queue.length) await later(100);
      const t0 = performance.now(), out = await phone.dial(handoffTo, { ringMs: 15000 });
      await out.done;
      if (out.state !== "answered") { record.handoff = { result: out.endReason }; await say("Nobody is available. I am still here."); return; }
      record.handoff = { result: "bridged", ms: Math.round(performance.now() - t0), relayed: 0 };
      closing = true;
      call.rtp.on("audio", (f) => out.state === "answered" && out.rtp.play(f));
      out.rtp.on("audio", (f) => { record.handoff.relayed++; call.state === "answered" && call.rtp.play(f); });
      call.on("end", () => out.hangup()); out.on("end", () => call.hangup());
    };
    call.state === "answered" ? begin() : call.on("answer", begin);
  });
}

// Set VCON_DIR to keep a vCon of every call this process takes part in.
function keep(record) {
  if (!process.env.VCON_DIR) return;
  fs.mkdirSync(process.env.VCON_DIR, { recursive: true });
  const v = vcon(record);
  fs.writeFileSync(`${process.env.VCON_DIR}/${process.env.VCON_TEST || "call"}-${record.role}-${v.uuid.slice(-12)}.vcon.json`, JSON.stringify(v, null, 2));
}

export function phoneFromEnv(env = process.env, extra = {}) {
  return new Phone({ user: env.SIP_USER || "agent", password: env.SIP_PASSWORD, server: env.SIP_SERVER, port: +(env.SIP_PORT || 0), host: env.SIP_HOST, stunServer: env.STUN_SERVER, impair: { loss: +(env.LOSS || 0), jitterMs: +(env.JITTER_MS || 0), delayMs: +(env.DELAY_MS || 0) }, ...extra });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, target] = process.argv.slice(2);
  if (mode === "mock") {
    const state = {};
    console.log(`MOCK, not a call.\n${GREETING}`);
    for await (const line of readline.createInterface({ input: process.stdin })) { const a = await brain(line, state); console.log(a.say); if (a.end) break; }
  } else if (["answer", "answer-as-caller", "call"].includes(mode)) {
    const phone = await phoneFromEnv().start();
    if (phone.server) { const s = await phone.register(); if (s !== 200) throw new Error(`registration failed: ${s}`); }
    const opts = { ...(process.env.QUESTIONS !== undefined ? { questions: process.env.QUESTIONS.split("|") } : {}), ...(process.env.SPEAK_NOW_MS ? { speakNow: +process.env.SPEAK_NOW_MS } : {}) };
    console.log(mode !== "call" ? `waiting for calls on ${phone.server ? "your registered identity" : phone.aor}` : `calling ${target}`);
    const report = (r) => { console.log(r.turns.map((t) => `${t.who === "me" ? "said " : "heard"}: ${t.text}`).join("\n")); console.log(JSON.stringify({ reason: r.reason, rtp: r.rtp, bargeIns: r.bargeIns, timings: r.timings, ...(r.role === "caller" ? { replyGapMs: r.replyGapMs } : {}) })); if (process.env.TRACE) console.log(phone.trace.join("\n")); console.log(JSON.stringify(vcon(r))); };
    if (mode === "call") { const role = process.env.ROLE === "agent" ? "agent" : "caller", call = await phone.dial(target); for (const s of ["SIGINT", "SIGTERM"]) process.once(s, async () => { await call.hangup(); await phone.close(); process.exit(0); }); report(await converse(call, role, { phone, ...opts })); await phone.close(); }
    else for (const s of ["SIGINT", "SIGTERM"]) process.once(s, async () => { await phone.close(); process.exit(0); }); // sign off, or calls keep going to a stopped agent
    if (mode !== "call") phone.on("call", (call) => { call.ringing(); const done = converse(call, mode === "answer" ? "agent" : "caller", { handoffTo: process.env.HANDOFF_TO, phone, ...opts }); setTimeout(() => call.answer(), 1000); done.then(report); });
  } else console.log("usage: node run.mjs mock | answer | call <number-or-uri>");
}
