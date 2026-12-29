// Answers your FWD number and passes the call to your Vapi agent's SIP address, audio both ways.
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Phone } from "../sip-agent/sip.mjs";
const env = fileURLToPath(new URL(".env", import.meta.url));
if (fs.existsSync(env)) process.loadEnvFile(env);
const { SIP_SERVER: server, SIP_USER: user, SIP_PASSWORD: password, VAPI_SIP, STUN_SERVER: stunServer = "stun.l.google.com:19302" } = process.env;
for (const k of ["SIP_SERVER", "SIP_USER", "SIP_PASSWORD", "VAPI_SIP"]) if (!process.env[k]) { console.error(`set ${k} in vapi-bridge/.env`); process.exit(1); }

const front = await new Phone({ user, password, server, stunServer }).start();
const status = await front.register(90);
if (status !== 200) { console.error(`FWD sign-in failed: ${status}`); process.exit(1); }
// The Vapi address may ask the caller to sign in even with no password set; a placeholder is accepted.
const out = await new Phone({ user: "caller", password: process.env.VAPI_SIP_PASSWORD || "placeholder", stunServer }).start();
front.on("call", async (inbound) => {
  inbound.ringing();
  console.log("call received");
  const agent = await out.dial(VAPI_SIP, { ringMs: 30000 });
  inbound.on("end", () => agent.hangup());
  await agent.done;
  if (agent.state !== "answered") { console.log(`Vapi: ${agent.endReason}`); return inbound.reject(); }
  agent.on("end", () => inbound.hangup());
  inbound.rtp.on("audio", (f) => agent.state === "answered" && agent.rtp.play(f));
  agent.rtp.on("audio", (f) => inbound.state === "answered" && inbound.rtp.play(f));
  inbound.answer();
  console.log("bridged to Vapi");
});
for (const s of ["SIGINT", "SIGTERM"]) process.once(s, async () => { await front.close(); await out.close(); process.exit(0); });
console.log("ready: call your FWD number");
