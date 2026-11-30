import "server-only";
import formIds from "./hubspot-forms.json";
import { HUBSPOT_PORTAL_ID, LEAD_FORMS, type LeadFormKey, type LeadType } from "./leads";

/** Server-side HubSpot calls for /api/lead. Authenticates with a Service Key
 *  (HUBSPOT_TOKEN), created in HubSpot under Development → Keys → Service keys. */

const API = "https://api.hubapi.com";
const FORMS_API = "https://api.hsforms.com";
const TOKEN = process.env.HUBSPOT_TOKEN;

export const hubspotConfigured = Boolean(TOKEN);

class HubSpotError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(base: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(base + path, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new HubSpotError(res.status, `HubSpot ${init.method ?? "GET"} ${path} → ${res.status}: ${body.slice(0, 500)}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const api = <T>(path: string, init?: RequestInit) => call<T>(API, path, init);

interface Contact {
  id: string;
  properties: Record<string, string | null>;
}

const TRACKED = ["dl_lead_type", "dl_marketing_consent", "dl_first_page"] as const;

async function findContact(email: string): Promise<Contact | null> {
  try {
    return await api<Contact>(
      `/crm/v3/objects/contacts/${encodeURIComponent(email)}?idProperty=email&properties=${TRACKED.join(",")}`,
    );
  } catch (e) {
    if (e instanceof HubSpotError && e.status === 404) return null;
    throw e;
  }
}

export interface Lead {
  form: LeadFormKey;
  email: string;
  firstname: string;
  lastname: string;
  /** Contact properties from the form fields (multi-select values joined with ";"). */
  properties: Record<string, string>;
  consent: boolean;
  pageUrl: string;
  pageTitle: string;
  referrer: string;
  utm: { source?: string; medium?: string; campaign?: string };
}

const today = () => new Date().toISOString().slice(0, 10);

/** Creates or updates the person in Contacts. Lead types accumulate (someone can
 *  be a client lead and a research participant), consent is only ever switched
 *  on here, and first-touch details are kept from the first submission. */
async function upsertContact(lead: Lead): Promise<string> {
  const existing = await findContact(lead.email);
  const prev = existing?.properties ?? {};
  const types = new Set((prev.dl_lead_type ?? "").split(";").filter(Boolean) as LeadType[]);
  types.add(LEAD_FORMS[lead.form].type);

  const props: Record<string, string> = {
    email: lead.email,
    firstname: lead.firstname,
    ...(lead.lastname ? { lastname: lead.lastname } : {}),
    ...lead.properties,
    dl_lead_type: [...types].join(";"),
    dl_last_form: lead.form,
    dl_last_page: lead.pageUrl,
  };
  if (lead.consent && prev.dl_marketing_consent !== "true") {
    props.dl_marketing_consent = "true";
    props.dl_marketing_consent_date = today();
  }
  if (!prev.dl_first_page) {
    props.dl_first_page = lead.pageUrl;
    if (lead.referrer) props.dl_first_referrer = lead.referrer;
    if (lead.utm.source) props.dl_utm_source = lead.utm.source;
    if (lead.utm.medium) props.dl_utm_medium = lead.utm.medium;
    if (lead.utm.campaign) props.dl_utm_campaign = lead.utm.campaign;
  }

  const out = await api<{ results: Contact[] }>("/crm/v3/objects/contacts/batch/upsert", {
    method: "POST",
    body: JSON.stringify({ inputs: [{ idProperty: "email", id: lead.email, properties: props }] }),
  });
  return out.results[0].id;
}

/** Records the submission against the website's form in HubSpot, so each form
 *  has its own submissions list and sends its notification email. */
async function submitForm(lead: Lead) {
  const guid = (formIds as Record<string, string>)[lead.form];
  if (!guid) throw new Error(`No HubSpot form id for "${lead.form}". Run scripts/hubspot-setup.ts.`);
  const values: Record<string, string> = {
    email: lead.email,
    firstname: lead.firstname,
    lastname: lead.lastname,
    ...lead.properties,
    // Only ever sent as "true": an unticked box on a later form isn't a withdrawal
    // and mustn't overwrite consent given earlier.
    ...(lead.consent ? { dl_marketing_consent: "true" } : {}),
  };
  await call(FORMS_API, `/submissions/v3/integration/secure/submit/${HUBSPOT_PORTAL_ID}/${guid}`, {
    method: "POST",
    body: JSON.stringify({
      submittedAt: Date.now(),
      fields: Object.entries(values)
        .filter(([, v]) => v !== "")
        .map(([name, value]) => ({ objectTypeId: "0-1", name, value })),
      context: { pageUri: lead.pageUrl, pageName: lead.pageTitle },
    }),
  });
}

let firstStage: Promise<{ pipeline: string; stage: string }> | null = null;
function dealStage() {
  firstStage ??= api<{ id: string; stages: { id: string; displayOrder: number }[] }>("/crm/v3/pipelines/deals/default")
    .then((p) => ({ pipeline: p.id, stage: [...p.stages].sort((a, b) => a.displayOrder - b.displayOrder)[0].id }))
    .catch((e) => {
      firstStage = null;
      throw e;
    });
  return firstStage;
}

const DEAL_NAME: Partial<Record<LeadFormKey, string>> = { practice: "Practice enquiry", brief: "Talent Hub brief" };

/** Client enquiries open a deal in the first stage of the sales pipeline. */
async function createDeal(lead: Lead, contactId: string) {
  const { pipeline, stage } = await dealStage();
  const who = lead.properties.company || `${lead.firstname} ${lead.lastname}`.trim();
  await api("/crm/v3/objects/deals", {
    method: "POST",
    body: JSON.stringify({
      properties: { dealname: `${who} · ${DEAL_NAME[lead.form] ?? "Website enquiry"}`, pipeline, dealstage: stage },
      // 3 = HubSpot's built-in deal → contact association.
      associations: [{ to: { id: contactId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 3 }] }],
    }),
  });
}

export async function sendLead(lead: Lead) {
  const contactId = await upsertContact(lead);
  await submitForm(lead);
  if (LEAD_FORMS[lead.form].deal) await createDeal(lead, contactId);
}
