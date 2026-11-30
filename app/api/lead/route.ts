import { NextResponse } from "next/server";
import { hubspotConfigured, sendLead } from "@/lib/hubspot";
import { LEAD_FORMS, isLeadFormKey, type LeadPayload } from "@/lib/leads";
import { SITE_URL } from "@/lib/site";

/** Every website form posts here. The endpoint checks the submission, then saves
 *  it to HubSpot (contact, form submission, and a deal for client enquiries). */

const MAX_BODY = 20_000;
const MIN_FILL_MS = 2_500;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

const clean = (v: unknown, max: number) =>
  typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, max) : "";

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return fail(413, "That's too long to send. Please shorten your message.");

  let body: Partial<LeadPayload>;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "Something went wrong sending the form. Please try again.");
  }
  if (!isLeadFormKey(body.form) || typeof body.fields !== "object" || !body.fields) {
    return fail(400, "Something went wrong sending the form. Please try again.");
  }

  // Bots fill the hidden field or submit instantly. Pretend it worked so they don't adapt.
  if (body.website || (typeof body.elapsed === "number" && body.elapsed < MIN_FILL_MS)) {
    return NextResponse.json({ ok: true });
  }

  const def = LEAD_FORMS[body.form];
  const input = body.fields as Record<string, unknown>;
  const properties: Record<string, string> = {};
  let fullname = "";
  let email = "";

  for (const f of def.fields) {
    const v = input[f.name];
    let value: string;
    if (f.kind === "multi") {
      const picked = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
      value = picked.filter((x) => f.options?.includes(x)).join(";");
    } else {
      value = clean(v, f.kind === "textarea" ? 5000 : 300);
      if (f.kind === "select" && value && !f.options?.includes(value)) value = "";
      if (f.kind === "url" && value && !/^https?:\/\//i.test(value)) value = `https://${value}`;
    }
    if (f.required && !value) {
      return fail(422, f.kind === "email" ? "Please add your email address." : `Please fill in “${f.label}”.`);
    }
    if (f.name === "fullname") fullname = value;
    else if (f.name === "email") email = value.toLowerCase();
    else if (value) properties[f.name] = value;
  }
  if (!EMAIL_RE.test(email)) return fail(422, "Please check your email address.");

  if (!hubspotConfigured) {
    console.error("[lead] HUBSPOT_TOKEN is not set; submission not saved", body.form);
    return fail(503, "Our form isn't working right now.");
  }

  const [firstname, ...rest] = fullname.split(/\s+/);
  let pageUrl = SITE_URL;
  let utm: Record<string, string | undefined> = {};
  try {
    const u = new URL(clean(body.page, 1000) || "/", SITE_URL);
    pageUrl = SITE_URL + u.pathname;
    utm = {
      source: u.searchParams.get("utm_source")?.slice(0, 200),
      medium: u.searchParams.get("utm_medium")?.slice(0, 200),
      campaign: u.searchParams.get("utm_campaign")?.slice(0, 200),
    };
  } catch {
    // keep defaults
  }

  try {
    await sendLead({
      form: body.form,
      email,
      firstname,
      lastname: rest.join(" "),
      properties,
      consent: body.consent === true,
      pageUrl,
      pageTitle: def.title,
      referrer: clean(body.referrer, 500),
      utm,
    });
  } catch (e) {
    console.error("[lead] HubSpot error", body.form, e);
    return fail(502, "We couldn't send that just now.");
  }

  return NextResponse.json({ ok: true });
}
