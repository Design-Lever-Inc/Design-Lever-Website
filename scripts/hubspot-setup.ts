/**
 * One-off (re-runnable) setup of HubSpot for the website's forms:
 *   - a "Design Lever website" group of contact properties (lead type, consent,
 *     source, and each form's own fields)
 *   - one HubSpot form per website form, so each has its own submissions list,
 *     emailing NOTIFY_EMAIL on every submission
 *   - writes the form ids to lib/hubspot-forms.json (commit that file)
 *
 * Run:  node --env-file=.env.local scripts/hubspot-setup.ts
 * Safe to re-run: existing properties and forms are kept and updated.
 */
import { writeFileSync } from "node:fs";
import { LEAD_FORMS, type LeadField, type LeadFormKey } from "../lib/leads.ts";

const TOKEN = process.env.HUBSPOT_TOKEN;
const NOTIFY_EMAIL = process.env.HUBSPOT_NOTIFY_EMAIL ?? "designleverinc@gmail.com";
if (!TOKEN) throw new Error("HUBSPOT_TOKEN is missing from .env.local");

const GROUP = "design_lever_website";

async function hs<T = unknown>(path: string, init: RequestInit = {}, okStatuses: number[] = []): Promise<{ status: number; body: T }> {
  const res = await fetch("https://api.hubapi.com" + path, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
  });
  const text = await res.text();
  const body = (text ? JSON.parse(text) : undefined) as T;
  if (!res.ok && !okStatuses.includes(res.status)) {
    throw new Error(`${init.method ?? "GET"} ${path} → ${res.status}: ${text.slice(0, 600)}`);
  }
  return { status: res.status, body };
}

// ---- contact properties ---------------------------------------------------

interface PropertyDef {
  name: string;
  label: string;
  type: "string" | "enumeration" | "date";
  fieldType: "text" | "textarea" | "select" | "checkbox" | "booleancheckbox" | "date";
  options?: readonly string[];
  description?: string;
}

const STANDARD = new Set(["fullname", "email", "firstname", "lastname", "company", "jobtitle", "message"]);

const option = (v: string, i: number) => ({ label: v, value: v, displayOrder: i, hidden: false });

const TRACKING: PropertyDef[] = [
  { name: "dl_lead_type", label: "Lead type", type: "enumeration", fieldType: "checkbox", options: ["Client", "Talent", "Research", "General"], description: "Set by the website forms. Someone can be more than one." },
  { name: "dl_marketing_consent", label: "Agreed to marketing email", type: "enumeration", fieldType: "booleancheckbox", description: "Ticked the updates box on a website form. Only email people where this is Yes." },
  { name: "dl_marketing_consent_date", label: "Marketing consent date", type: "date", fieldType: "date" },
  { name: "dl_last_form", label: "Last website form", type: "enumeration", fieldType: "select", options: Object.keys(LEAD_FORMS) },
  { name: "dl_last_page", label: "Last form page", type: "string", fieldType: "text" },
  { name: "dl_first_page", label: "First form page", type: "string", fieldType: "text" },
  { name: "dl_first_referrer", label: "First referrer", type: "string", fieldType: "text", description: "The site they came from before their first form." },
  { name: "dl_utm_source", label: "UTM source (first)", type: "string", fieldType: "text" },
  { name: "dl_utm_medium", label: "UTM medium (first)", type: "string", fieldType: "text" },
  { name: "dl_utm_campaign", label: "UTM campaign (first)", type: "string", fieldType: "text" },
];

function propertyFor(f: LeadField): PropertyDef {
  switch (f.kind) {
    case "select":
      return { name: f.name, label: f.label, type: "enumeration", fieldType: "select", options: f.options };
    case "multi":
      return { name: f.name, label: f.label, type: "enumeration", fieldType: "checkbox", options: f.options };
    case "textarea":
      return { name: f.name, label: f.label, type: "string", fieldType: "textarea" };
    default:
      return { name: f.name, label: f.label, type: "string", fieldType: "text" };
  }
}

async function ensureProperties() {
  await hs("/crm/v3/properties/contacts/groups", {
    method: "POST",
    body: JSON.stringify({ name: GROUP, label: "Design Lever website", displayOrder: -1 }),
  }, [409]);

  const fromForms = new Map<string, PropertyDef>();
  for (const def of Object.values(LEAD_FORMS)) {
    for (const f of def.fields) if (!STANDARD.has(f.name)) fromForms.set(f.name, propertyFor(f));
  }
  // "message" is a HubSpot default property in most accounts; create it if this one lacks it.
  const msg = await hs("/crm/v3/properties/contacts/message", {}, [404]);
  if (msg.status === 404) fromForms.set("message", { name: "message", label: "Message", type: "string", fieldType: "textarea" });

  for (const p of [...TRACKING, ...fromForms.values()]) {
    const body = {
      name: p.name,
      label: p.label,
      type: p.type,
      fieldType: p.fieldType,
      groupName: GROUP,
      formField: true,
      ...(p.description ? { description: p.description } : {}),
      ...(p.fieldType === "booleancheckbox"
        ? { options: [option("true", 0), option("false", 1)].map((o, i) => ({ ...o, label: i ? "No" : "Yes" })) }
        : p.options
          ? { options: p.options.map(option) }
          : {}),
    };
    const created = await hs(`/crm/v3/properties/contacts`, { method: "POST", body: JSON.stringify(body) }, [409]);
    if (created.status === 409) {
      const { name: _n, type: _t, ...update } = body;
      await hs(`/crm/v3/properties/contacts/${p.name}`, { method: "PATCH", body: JSON.stringify(update) });
      console.log(`  property ${p.name}: updated`);
    } else {
      console.log(`  property ${p.name}: created`);
    }
  }
}

// ---- forms ----------------------------------------------------------------

async function notifyUserId(): Promise<string | null> {
  try {
    const { body } = await hs<{ results: { email: string; userId: number }[] }>(
      `/crm/v3/owners?email=${encodeURIComponent(NOTIFY_EMAIL)}&limit=10`,
    );
    const owner = body.results.find((o) => o.email.toLowerCase() === NOTIFY_EMAIL.toLowerCase());
    return owner ? String(owner.userId) : null;
  } catch (e) {
    console.warn(`  couldn't look up ${NOTIFY_EMAIL} (${(e as Error).message.slice(0, 120)})`);
    return null;
  }
}

const base = { objectTypeId: "0-1", hidden: false, dependentFields: [] as never[] };

function formFields(key: LeadFormKey) {
  const out: Record<string, unknown>[] = [];
  for (const f of LEAD_FORMS[key].fields) {
    const required = Boolean(f.required);
    if (f.name === "fullname") {
      out.push({ ...base, name: "firstname", label: "First name", fieldType: "single_line_text", required });
      out.push({ ...base, name: "lastname", label: "Last name", fieldType: "single_line_text", required: false });
    } else if (f.kind === "email") {
      out.push({ ...base, name: "email", label: f.label, fieldType: "email", required: true, validation: { blockedEmailDomains: [], useDefaultBlockList: false } });
    } else if (f.kind === "select" || f.kind === "multi") {
      out.push({
        ...base, name: f.name, label: f.label, required, defaultValues: [],
        fieldType: f.kind === "select" ? "dropdown" : "multiple_checkboxes",
        options: (f.options ?? []).map((v, i) => ({ label: v, value: v, displayOrder: i })),
      });
    } else {
      out.push({ ...base, name: f.name, label: f.label, required, fieldType: f.kind === "textarea" ? "multi_line_text" : "single_line_text" });
    }
  }
  out.push({ ...base, name: "dl_marketing_consent", label: "Agreed to marketing email", fieldType: "single_checkbox", required: false });
  // HubSpot forms hold at most 3 fields per group.
  const groups = [];
  for (let i = 0; i < out.length; i += 3) groups.push({ groupType: "default_group", richTextType: "text", fields: out.slice(i, i + 3) });
  return groups;
}

function formBody(key: LeadFormKey, notify: string[]) {
  const now = new Date().toISOString();
  return {
    name: LEAD_FORMS[key].title,
    formType: "hubspot",
    archived: false,
    createdAt: now,
    updatedAt: now,
    fieldGroups: formFields(key),
    configuration: {
      language: "en",
      cloneable: true,
      editable: true,
      archivable: true,
      recaptchaEnabled: false,
      notifyContactOwner: false,
      notifyRecipients: notify,
      createNewContactForNewEmail: false,
      prePopulateKnownValues: false,
      allowLinkToResetKnownValues: false,
      lifecycleStages: [],
      postSubmitAction: { type: "thank_you", value: "Thanks, we've received it." },
    },
    displayOptions: {
      renderRawHtml: false,
      theme: "default_style",
      submitButtonText: "Submit",
      style: {
        fontFamily: "arial, helvetica, sans-serif", backgroundWidth: "100%",
        labelTextColor: "#33475b", labelTextSize: "14px", helpTextColor: "#7C98B6", helpTextSize: "11px",
        legalConsentTextColor: "#33475b", legalConsentTextSize: "14px",
        submitColor: "#44063B", submitAlignment: "left", submitFontColor: "#ffffff", submitSize: "12px",
      },
    },
    legalConsentOptions: { type: "none" },
  };
}

async function existingForms(): Promise<Map<string, string>> {
  const byName = new Map<string, string>();
  let after: string | undefined;
  do {
    const { body } = await hs<{ results: { id: string; name: string; archived: boolean }[]; paging?: { next?: { after: string } } }>(
      `/marketing/v3/forms?limit=100${after ? `&after=${after}` : ""}`,
    );
    for (const f of body.results) if (!f.archived) byName.set(f.name, f.id);
    after = body.paging?.next?.after;
  } while (after);
  return byName;
}

async function ensureForms() {
  const userId = await notifyUserId();
  if (userId) console.log(`  notifications → ${NOTIFY_EMAIL} (user ${userId})`);
  else console.warn(`  ⚠ ${NOTIFY_EMAIL} isn't a user in this HubSpot account; set notifications on each form by hand.`);
  const notify = userId ? [userId] : [];

  const existing = await existingForms();
  const ids: Partial<Record<LeadFormKey, string>> = {};
  for (const key of Object.keys(LEAD_FORMS) as LeadFormKey[]) {
    const body = formBody(key, notify);
    const id = existing.get(body.name);
    if (id) {
      const { createdAt: _c, ...update } = body;
      await hs(`/marketing/v3/forms/${id}`, { method: "PATCH", body: JSON.stringify(update) });
      ids[key] = id;
      console.log(`  form "${body.name}": updated (${id})`);
    } else {
      const { body: created } = await hs<{ id: string }>("/marketing/v3/forms", { method: "POST", body: JSON.stringify(body) });
      ids[key] = created.id;
      console.log(`  form "${body.name}": created (${created.id})`);
    }
  }
  writeFileSync(new URL("../lib/hubspot-forms.json", import.meta.url), JSON.stringify(ids, null, 2) + "\n");
  console.log("  wrote lib/hubspot-forms.json");
}

console.log("Contact properties");
await ensureProperties();
console.log("Forms");
await ensureForms();
console.log("Done.");
