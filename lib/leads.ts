/** The website's lead forms and how each one maps onto HubSpot.
 *
 *  Shared by the browser (field names), the /api/lead endpoint (validation and
 *  mapping) and scripts/hubspot-setup.ts (which creates the matching contact
 *  properties and HubSpot forms). Keep it free of imports so all three can load it.
 *
 *  Each HubSpot form gets its own submissions list; every person also lands once
 *  in Contacts, tagged with dl_lead_type. Client forms also open a deal. */

export const HUBSPOT_PORTAL_ID = "149893202";

export type LeadFormKey = "contact" | "practice" | "brief" | "bench" | "research";
export type LeadType = "Client" | "Talent" | "Research" | "General";

export type FieldKind = "text" | "textarea" | "email" | "url" | "select" | "multi";

export interface LeadField {
  /** Key the website sends, and the HubSpot contact property it is stored in. */
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  /** Allowed values for select / multi fields (must match the website exactly). */
  options?: readonly string[];
}

export interface LeadFormDef {
  /** Name of the form in HubSpot (Marketing → Forms). */
  title: string;
  type: LeadType;
  /** Client forms also create a deal in the sales pipeline. */
  deal: boolean;
  fields: readonly LeadField[];
}

const NAME: LeadField = { name: "fullname", label: "Full name", kind: "text", required: true };
const EMAIL: LeadField = { name: "email", label: "Email", kind: "email", required: true };

export const CONTACT_TOPICS = ["Partnerships", "Research", "General enquiry", "Community", "Careers", "Something else"] as const;
export const PRACTICE_ROLES = ["Founder / CEO", "Product / Eng leader", "Head of Design", "Operations / People", "Other"] as const;
export const TEAM_SIZES = ["1", "2–5", "6–15", "16+"] as const;
export const CADENCES = ["1 day/wk", "2 days/wk", "Advisory", "Interim"] as const;
export const TIMELINES = ["Immediately", "This quarter", "Just exploring"] as const;
export const BENCH_YEARS = ["8–10", "11–14", "15+"] as const;
export const FOCUS_AREAS = ["Design ops", "Org design", "Product", "Craft", "0→1 teams", "Research"] as const;
export const RESEARCH_INTERESTS = [
  "Take the practitioner survey",
  "Be notified when a report publishes",
  "Nominate a company for an interview",
  "Share anonymised design data",
  "Co-author or peer-review a paper",
  "Support / fund the research",
] as const;

export const LEAD_FORMS: Record<LeadFormKey, LeadFormDef> = {
  contact: {
    title: "Website · Contact",
    type: "General",
    deal: false,
    fields: [
      NAME,
      EMAIL,
      { name: "dl_contact_topic", label: "Topic", kind: "select", options: CONTACT_TOPICS },
      { name: "message", label: "Message", kind: "textarea", required: true },
    ],
  },
  practice: {
    title: "Website · Practice enquiry",
    type: "Client",
    deal: true,
    fields: [
      NAME,
      { ...EMAIL, label: "Work email" },
      { name: "company", label: "Company", kind: "text", required: true },
      { name: "dl_practice_role", label: "Role", kind: "select", options: PRACTICE_ROLES },
      { name: "dl_design_team_size", label: "Designers on the team", kind: "select", options: TEAM_SIZES },
      { name: "dl_design_challenge", label: "Biggest design challenge", kind: "textarea" },
    ],
  },
  brief: {
    title: "Website · Hire a leader (Talent Hub brief)",
    type: "Client",
    deal: true,
    fields: [
      { name: "company", label: "Company", kind: "text", required: true },
      NAME,
      { ...EMAIL, label: "Work email" },
      { name: "dl_brief_need", label: "What do you need led?", kind: "textarea" },
      { name: "dl_brief_cadence", label: "Cadence", kind: "select", options: CADENCES },
      { name: "dl_brief_timeline", label: "When", kind: "select", options: TIMELINES },
    ],
  },
  bench: {
    title: "Website · Join the Bench",
    type: "Talent",
    deal: false,
    fields: [
      NAME,
      EMAIL,
      { name: "jobtitle", label: "Current / most recent title", kind: "text" },
      { name: "dl_bench_years", label: "Years leading design", kind: "select", options: BENCH_YEARS },
      { name: "dl_bench_focus", label: "Focus areas", kind: "multi", options: FOCUS_AREAS },
      { name: "dl_portfolio_url", label: "Portfolio / LinkedIn", kind: "url" },
      { name: "dl_bench_availability", label: "Availability", kind: "select", options: CADENCES },
    ],
  },
  research: {
    title: "Website · Research",
    type: "Research",
    deal: false,
    fields: [
      { name: "dl_research_interest", label: "I'd like to…", kind: "select", options: RESEARCH_INTERESTS },
      NAME,
      EMAIL,
      { name: "message", label: "Anything to add?", kind: "textarea" },
    ],
  },
};

export const isLeadFormKey = (v: unknown): v is LeadFormKey =>
  typeof v === "string" && Object.prototype.hasOwnProperty.call(LEAD_FORMS, v);

/** What the browser posts to /api/lead. */
export interface LeadPayload {
  form: LeadFormKey;
  fields: Record<string, string | string[]>;
  consent: boolean;
  page: string;
  referrer?: string;
  /** Spam checks: a hidden field people never fill, and ms since the page loaded. */
  website?: string;
  elapsed?: number;
}

export const CONSENT_LABEL = "Send me occasional Design Lever updates: research, events and new programmes. Unsubscribe any time.";
