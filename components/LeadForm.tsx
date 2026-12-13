"use client";

import { useRef, useState } from "react";
import { track } from "@/components/Analytics";
import { CONSENT_LABEL, type LeadFormKey, type LeadPayload } from "@/lib/leads";
import { SHOW_RESEARCH } from "@/lib/hidden-pages";

/** Sending for the website's lead forms: posts to /api/lead and reports back.
 *  `extras` renders the marketing-consent box, the hidden spam trap and any
 *  error, and goes just above each form's submit button. */

const FALLBACK_INBOX: Record<LeadFormKey, string> = {
  contact: "hello@designleverinc.com",
  practice: "hello@designleverinc.com",
  brief: "hello@designleverinc.com",
  bench: "hello@designleverinc.com",
  research: "research@designleverinc.com",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const loadedAt = typeof performance !== "undefined" ? () => performance.now() : () => 0;

export function useLeadForm(form: LeadFormKey, { dark = false }: { dark?: boolean } = {}) {
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ text: string; offerEmail: boolean } | null>(null);
  const trap = useRef<HTMLInputElement>(null);

  /** Resolves true once the submission is saved. */
  async function submit(fields: Record<string, string | string[]>): Promise<boolean> {
    if (sending) return false;
    const name = String(fields.fullname ?? "").trim();
    const email = String(fields.email ?? "").trim();
    if (!name || !EMAIL_RE.test(email)) {
      setError({ text: "Please add your name and a valid email address.", offerEmail: false });
      return false;
    }
    setError(null);
    setSending(true);
    const payload: LeadPayload = {
      form,
      fields,
      consent,
      page: window.location.pathname + window.location.search,
      referrer: document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : undefined,
      website: trap.current?.value || undefined,
      elapsed: Math.round(loadedAt()),
    };
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && out.ok) {
        track("contact_submitted", { form, page: window.location.pathname, consent });
        return true;
      }
      // 4xx: something the visitor can fix. 5xx: our side, so offer email instead.
      setError({ text: out.error || "We couldn't send that just now.", offerEmail: res.status >= 500 });
      return false;
    } catch {
      setError({ text: "We couldn't send that. Check your connection and try again.", offerEmail: true });
      return false;
    } finally {
      setSending(false);
    }
  }

  const ink = dark ? "rgba(253,251,240,.78)" : "rgba(68,6,59,.72)";
  const extras = (
    <>
      {/* Spam trap: hidden from people and screen readers, filled in by bots. */}
      <input
        ref={trap}
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-10000px", width: "1px", height: "1px", opacity: 0 }}
      />
      <label style={{ display: "flex", gap: "12px", alignItems: "flex-start", marginTop: "26px", cursor: "pointer", font: "400 13px/1.5 'Roboto Flex',sans-serif", color: ink }}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          style={{ marginTop: "3px", accentColor: "#44063B", flex: "none" }}
        />
        <span>{SHOW_RESEARCH ? CONSENT_LABEL : CONSENT_LABEL.replace("research, ", "")}</span>
      </label>
      <p style={{ font: "400 12px/1.5 'Roboto Flex',sans-serif", color: ink, opacity: 0.8, margin: "10px 0 0" }}>
        We use your details to reply to you. See our <a href="/privacy" style={{ color: "inherit" }}>privacy policy</a>.
      </p>
      {sending && (
        <p role="status" style={{ font: "400 12px 'Spline Sans Mono',monospace", color: ink, margin: "16px 0 0" }}>
          Sending…
        </p>
      )}
      {error && (
        <p role="alert" style={{ font: "400 14px/1.5 'Roboto Flex',sans-serif", color: "#C2410C", margin: "16px 0 0" }}>
          {error.text}
          {error.offerEmail && (
            <>
              {" "}Please email us at{" "}
              <a href={`mailto:${FALLBACK_INBOX[form]}`} style={{ color: "inherit" }}>
                {FALLBACK_INBOX[form]}
              </a>{" "}
              instead.
            </>
          )}
        </p>
      )}
    </>
  );

  return { submit, sending, extras, reset: () => setError(null) };
}
