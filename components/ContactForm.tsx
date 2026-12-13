"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { useLeadForm } from "@/components/LeadForm";
import { CONTACT_TOPICS } from "@/lib/leads";

const LABEL: CSSProperties = { display: "block", font: "400 11px 'Spline Sans Mono',monospace", color: "rgba(68,6,59,.55)", letterSpacing: ".12em", textTransform: "uppercase", margin: "0 0 8px" };
const FIELD: CSSProperties = { width: "100%", boxSizing: "border-box", font: "400 16px 'Roboto Flex',sans-serif", color: "#44063B", background: "transparent", border: "1px solid rgba(68,6,59,.35)", padding: "15px 16px", outline: "none" };

const EMPTY = { name: "", email: "", topic: "", message: "" };

/** The "Write to us" form on /contact. */
export function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const requestedTopic = new URLSearchParams(window.location.search).get("topic");
    const topic = CONTACT_TOPICS.find((candidate) => candidate === requestedTopic);
    if (topic) setForm((current) => ({ ...current, topic }));
  }, []);
  const lead = useLeadForm("contact");
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await lead.submit({ fullname: form.name, email: form.email, dl_contact_topic: form.topic, message: form.message });
    if (ok) {
      setSent(true);
      setForm(EMPTY);
    }
  };

  if (sent) {
    return (
      <div role="status" style={{ background: "#FDFBF0", padding: "60px 40px", textAlign: "center" }}>
        <div style={{ font: "400 24px 'Faculty Glyphic',serif", color: "#44063B", marginBottom: "12px" }}>Received.</div>
        <p style={{ font: "400 16px/1.6 'Roboto Flex',sans-serif", color: "rgba(68,6,59,.66)", margin: "0" }}>We reply same-day, Lagos time.</p>
      </div>
    );
  }

  return (
    <form onSubmit={send} noValidate style={{ position: "relative", background: "#FDFBF0", padding: "40px", display: "flex", flexDirection: "column", gap: "22px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "22px" }}>
        <div>
          <label htmlFor="dl-cname" style={LABEL}>Name</label>
          <input id="dl-cname" type="text" autoComplete="name" value={form.name} onChange={set("name")} style={FIELD} />
        </div>
        <div>
          <label htmlFor="dl-cmail" style={LABEL}>Email</label>
          <input id="dl-cmail" type="email" autoComplete="email" value={form.email} onChange={set("email")} style={FIELD} />
        </div>
      </div>
      <div>
        <label htmlFor="dl-ctopic" style={LABEL}>Topic</label>
        <select id="dl-ctopic" value={form.topic} onChange={set("topic")} style={FIELD}>
          <option value="" disabled>Select a topic</option>
          {CONTACT_TOPICS.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="dl-cmsg" style={LABEL}>Message</label>
        <textarea id="dl-cmsg" rows={5} value={form.message} onChange={set("message")} style={FIELD}></textarea>
      </div>
      <div style={{ marginTop: "-26px" }}>{lead.extras}</div>
      <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
        <button type="submit" disabled={lead.sending} style={{ display: "inline-flex", alignItems: "center", gap: "10px", font: "400 12px 'Spline Sans Mono',monospace", color: "#44063B", background: "#FF7D44", padding: "16px 28px", border: "0", cursor: lead.sending ? "wait" : "pointer", letterSpacing: ".05em", textTransform: "uppercase" }}>
          {lead.sending ? "Sending…" : "Send"} <ArrowIcon direction="right" />
        </button>
      </div>
    </form>
  );
}
