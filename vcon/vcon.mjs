// One call record to one vCon (draft-ietf-vcon-vcon-core-05, syntax 0.5.0). Numbers and addresses are replaced by labels.
import crypto from "node:crypto";

export function vcon(record, { subject = "Voice AI test call", consent = "test endpoints, synthetic speech", provenance = "starter kit", testId = process.env.VCON_TEST || null, route = process.env.VCON_ROUTE || null } = {}) {
  const me = record.role === "agent" ? 1 : 0, them = 1 - me;
  const bytes = crypto.randomBytes(16), ms = Date.parse(record.started);
  bytes.writeUIntBE(ms, 0, 6); bytes[6] = (bytes[6] & 0x0f) | 0x80; bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = bytes.toString("hex");
  const parties = [{ name: "Caller", type: "bot" }, { name: "Agent", type: "bot" }].map((p, i) => ({ sip: `sip:${p.name.toLowerCase()}@example.invalid`, ...p }));
  const mine = record.turns.map((t) => ({ type: "text", start: t.at, parties: t.who === "me" ? me : them, mediatype: "text/plain", encoding: "none", body: t.text || "(nothing heard)" }));
  if (!mine.length) mine.push({ type: "text", start: record.started, parties: me, mediatype: "text/plain", encoding: "none", body: "(no speech)" });
  const end = record.ended || record.started;
  const json = (body) => ({ mediatype: "application/json", encoding: "json", body });
  return {
    vcon: "0.5.0",
    uuid: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`,
    created_at: end,
    subject,
    parties,
    sessions: [{ start: record.started, parties: [0, 1], dialog: mine.map((_, i) => i) }],
    dialog: mine,
    attachments: [{ purpose: "test record", start: record.started, party: me, dialog: 0, session: 0, ...json({ test_id: testId, route, side: record.role === "agent" ? "agent" : "caller", provenance, consent_state: consent, events: record.call?.log || [], end_reason: record.reason || null, rtp: record.rtp || null, codec: "PCMU" }) }],
    analysis: [{ type: "report", dialog: 0, vendor: "VoiceAIBuilder", ...json({ note: "Text for the other party is speech recognition output and can contain errors.", timings: record.timings || [] }) }],
  };
}
