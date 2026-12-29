// A back-to-back relay: takes a call from your own SIP edge on this computer and places the second leg
// with your account, passing audio both ways. The browser path uses it, so FreeSWITCH never has to
// cross your router.
//   RELAY_TO=<number-or-uri> SIP_SERVER=... SIP_USER=... SIP_PASSWORD=... STUN_SERVER=... node relay.mjs
import process from "node:process";
import { pathToFileURL } from "node:url";
import { Phone } from "./sip.mjs";
import { phoneFromEnv } from "./run.mjs";

// near: optional { server, user, password } when the edge on this computer wants the relay to sign in to it.
export async function startRelay({ to, far, port = 5070, near: edge, log = () => {} }) {
  const near = await new Phone(edge ? { ...edge, host: "127.0.0.1", port } : { user: "agent", host: "127.0.0.1", port }).start();
  if (edge) { const s = await near.register(); if (s !== 200) throw new Error(`edge registration failed: ${s}`); }
  near.on("call", async (inbound) => {
    inbound.ringing();
    log("call from the edge");
    const out = await far.dial(to, { ringMs: 30000 });
    inbound.on("end", () => out.hangup());
    await out.done;
    if (inbound.state === "ended") return void out.hangup();
    if (out.state !== "answered") { log(`far end: ${out.endReason}`); return inbound.reject(); }
    out.on("end", () => inbound.hangup());
    inbound.rtp.on("audio", (f) => out.state === "answered" && out.rtp.play(f));
    out.rtp.on("audio", (f) => inbound.state === "answered" && inbound.rtp.play(f));
    inbound.answer();
    log("bridged");
    inbound.on("end", () => log(`ended: sent ${out.rtp.stats.sent} packets, received ${out.rtp.stats.received}`));
  });
  return { near, close: async () => { await near.close(); await far.close(); } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const to = process.env.RELAY_TO;
  if (!to) throw new Error("set RELAY_TO to the number or SIP URI to call");
  const far = await phoneFromEnv().start();
  if (far.server) { const s = await far.register(); if (s !== 200) throw new Error(`registration failed: ${s}`); }
  const { EDGE_SERVER: server, EDGE_USER: user, EDGE_PASSWORD: password } = process.env;
  const relay = await startRelay({ to, far, near: server ? { server, user, password } : undefined, port: +(process.env.RELAY_PORT || 5070), log: console.log });
  for (const s of ["SIGINT", "SIGTERM"]) process.once(s, async () => { await relay.close(); process.exit(0); });
  console.log("relay ready: call 'agent' from the browser page");
}
