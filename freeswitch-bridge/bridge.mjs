#!/usr/bin/env node
// A small FreeSWITCH SIP edge on this machine only: SIP over UDP, WS and WSS, two local users and one agent route.
// Passwords are generated at each start. Nothing is reachable from another computer unless you change BIND.
//   node bridge.mjs            start and leave running
import { spawn, execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export async function startBridge({ bind = process.env.BIND || "127.0.0.1", sipPort = 5090, wsPort = 5066, wssPort = 7443, agent = process.env.AGENT_ADDR || "127.0.0.1:5070", password = process.env.BRIDGE_PASSWORD || crypto.randomBytes(12).toString("hex"), verbose } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fs-bridge-"));
  for (const d of ["conf", "log", "db", "run", "certs"]) fs.mkdirSync(path.join(dir, d));
  const pem = path.join(dir, "certs", "wss.pem");
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=localhost", "-keyout", pem + ".key", "-out", pem + ".crt"], { stdio: "ignore" });
  fs.writeFileSync(pem, fs.readFileSync(pem + ".crt", "utf8") + fs.readFileSync(pem + ".key", "utf8"), { mode: 0o600 });
  const user = (id) => `<user id="${id}"><params><param name="password" value="${x(password)}"/></params><variables><variable name="user_context" value="lab"/></variables></user>`;
  const profile = (name, port, extra = "", inner = "") => `<profile name="${name}">${inner}<settings><param name="context" value="lab"/><param name="dialplan" value="XML"/><param name="sip-ip" value="${bind}"/><param name="rtp-ip" value="${bind}"/><param name="sip-port" value="${port}"/><param name="auth-calls" value="true"/><param name="inbound-codec-prefs" value="PCMU"/><param name="outbound-codec-prefs" value="PCMU"/><param name="rfc2833-pt" value="101"/><param name="apply-candidate-acl" value="any_v4.auto"/>${extra}</settings></profile>`;
  fs.writeFileSync(path.join(dir, "conf", "freeswitch.xml"), `<?xml version="1.0"?>
<document type="freeswitch/xml">
 <section name="configuration">
  <configuration name="switch.conf"><settings><param name="rtp-start-port" value="24000"/><param name="rtp-end-port" value="24200"/><param name="loglevel" value="info"/></settings></configuration>
  <configuration name="modules.conf"><modules>${["mod_logfile", "mod_sofia", "mod_dialplan_xml", "mod_commands", "mod_dptools", "mod_sndfile", "mod_native_file", "mod_tone_stream"].map((m) => `<load module="${m}"/>`).join("")}</modules></configuration>
  <configuration name="logfile.conf"><profiles><profile name="default"><settings><param name="logfile" value="${x(path.join(dir, "log", "freeswitch.log"))}"/></settings><mappings><map name="all" value="console,err,crit,alert,warning,notice,info"/></mappings></profile></profiles></configuration>
  <configuration name="sofia.conf"><global_settings/><profiles>${profile("lab", sipPort, `<param name="ws-binding" value="${bind}:${wsPort}"/><param name="wss-binding" value="${bind}:${wssPort}"/><param name="tls-cert-dir" value="${x(path.join(dir, "certs"))}"/>`)}</profiles></configuration>
 </section>
 <section name="dialplan">
  <context name="lab">
   <extension name="agent"><condition field="destination_number" expression="^agent$"><action application="set" data="hangup_after_bridge=true"/><action application="bridge" data="sofia/lab/sip:agent@${x(agent)}"/></condition></extension>
   <extension name="user"><condition field="destination_number" expression="^(100[01])$"><action application="bridge" data="user/$1@${bind}"/></condition></extension>
   
  </context>
  <context name="public"/>
 </section>
 <section name="directory">
  <domain name="${bind}"><params><param name="dial-string" value="{presence_id=\${dialed_user}@\${dialed_domain}}\${sofia_contact(lab/\${dialed_user}@\${dialed_domain})}"/></params>${user("1000")}${user("1001")}</domain>
 </section>
</document>
`, { mode: 0o600 });
  const p = spawn("freeswitch", ["-conf", path.join(dir, "conf"), "-log", path.join(dir, "log"), "-db", path.join(dir, "db"), "-run", path.join(dir, "run"), "-certs", path.join(dir, "certs"), "-mod", process.env.FS_MODULES || "/opt/homebrew/opt/freeswitch/lib/freeswitch/mod", "-nonat", "-nf", "-nc"], { stdio: verbose ? "inherit" : "ignore" });
  const log = () => { try { return fs.readFileSync(path.join(dir, "log", "freeswitch.log"), "utf8"); } catch { return ""; } };
  const stop = () => new Promise((r) => { const done = () => { fs.rmSync(dir, { recursive: true, force: true }); r(); }; if (p.exitCode !== null) return done(); p.once("exit", done); p.kill("SIGTERM"); setTimeout(() => p.kill("SIGKILL"), 8000); });
  for (let i = 0; i < 180; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (p.exitCode !== null) break;
    if (/FreeSWITCH version[^\n]*|FreeSWITCH Started/i.test(log()) && /FreeSWITCH Started|System Ready/i.test(log()) && /sofia.c[^\n]*(Started|Waiting for worker)|Started Profile lab/.test(log())) return { dir, password, bind, sipPort, wsPort, wssPort, log, stop, pid: p.pid };
  }
  const tail = log().split("\n").slice(-30).join("\n");
  await stop();
  throw new Error("FreeSWITCH did not start\n" + tail);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const b = await startBridge();
  console.log(`SIP ${b.bind}:${b.sipPort}  WS ws://${b.bind}:${b.wsPort}  WSS wss://${b.bind}:${b.wssPort}\nusers 1000 and 1001, password ${b.password}\nStop with Ctrl-C.`);
  process.on("SIGINT", async () => { await b.stop(); process.exit(0); });
}
