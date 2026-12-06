export type DemoSlug =
  | 'support-copilot'
  | 'property-statutory-gate'
  | 'dealflow-crm-sync'
  | 'clinical-intake-clearance'
  | 'sql-generation'
  | 'spark-etl-compiler'
  | 'classroom-analytics'
  | 'm365-power-platform';

export type DemoAccent =
  | 'emerald'
  | 'slate'
  | 'sapphire'
  | 'teal'
  | 'brass'
  | 'amber'
  | 'violet'
  | 'cobalt';

export interface DemoCatalogItem {
  slug: DemoSlug;
  demoId: string;
  projectId: string;
  relatedProjectIds?: string[];
  title: string;
  shortTitle: string;
  domainSubtitle: string;
  description: string;
  accent: DemoAccent;
  defaultTheme: 'light' | 'dark';
  hasLiveWorker: boolean;
  legacyPaths: string[];
  coldReaderSituation: string;
  coldReaderBottleneck: string;
}

export const DEMO_CATALOG: DemoCatalogItem[] = [
  {
    slug: 'support-copilot',
    demoId: 'demo_multilingual_support',
    projectId: 'multilingual-customer-support-copilot',
    title: 'Cross-Lingual (NL/DE/EN) Customer Support Copilot',
    shortTitle: 'NL/DE/EN Support Copilot',
    domainSubtitle: 'E-Commerce Support Ops | ROI Prioritisation + Sub-ms Safety Gates',
    description:
      'Explore the 6-candidate ROI Opportunity Map, run multilingual safety and citation verification tests with optional PII-redacted live extraction, and review key-user handover controls.',
    accent: 'emerald',
    defaultTheme: 'dark',
    hasLiveWorker: true,
    legacyPaths: [],
    coldReaderSituation:
      'A European D2C home-care team handles Dutch, German, and English tickets spanning tracking, returns, and surface-safety questions.',
    coldReaderBottleneck:
      'Generic chatbots hallucinate refund approvals or unsafe chemical mixes, while rigid templates break across languages and mixed requests.',
  },
  {
    slug: 'property-statutory-gate',
    demoId: 'demo_nordic_property',
    projectId: 'nordic-property-ops-statutory-gate',
    title: 'Nordic Property Ops & Statutory Gate',
    shortTitle: 'Nordic Property Ops',
    domainSubtitle: 'Copenhagen Residential Ops | Danish Rent Law & SAF-T Accounting',
    description:
      'Step through Danish banking-day fee deadlines, active dispute freezes, OIOUBL contractor bills, integer-ore SAF-T double-entry vouchers, and live redacted triage.',
    accent: 'slate',
    defaultTheme: 'dark',
    hasLiveWorker: true,
    legacyPaths: [],
    coldReaderSituation:
      'A Copenhagen residential property desk processes tenant emails, PSD2 bank feeds, Rent Board notices, and contractor e-invoices in Danish and English.',
    coldReaderBottleneck:
      'Allowing an AI to compute statutory deadlines, issue 335.00 DKK reminder fees during defect disputes, or book general-ledger entries creates legal exposure.',
  },
  {
    slug: 'dealflow-crm-sync',
    demoId: 'demo_dealbridge_crm',
    projectId: 'eu-dealflow-crm-sync-engine',
    title: 'DealBridge: EU Deal-Flow & CRM Sync Engine',
    shortTitle: 'EU Deal-Flow & CRM',
    domainSubtitle: 'Cross-Border Venture Ops | GDPR Vault + Runway Math + CRM Sign-Off',
    description:
      'Mask French SIRET, Italian P.IVA, IBANs, and LP names locally before multilingual EN/FR/IT extraction, run deterministic runway math, and preview human-approved CRM sync.',
    accent: 'sapphire',
    defaultTheme: 'dark',
    hasLiveWorker: true,
    legacyPaths: [],
    coldReaderSituation:
      'European venture and PE teams review EN, FR, and IT founder board packs, pitch memos, and SFDR questionnaires containing sensitive tax and LP identifiers.',
    coldReaderBottleneck:
      'Direct LLM uploads leak European PII, generative math invents false cash runway, and blind CRM webhooks overwrite partner ownership records.',
  },
  {
    slug: 'clinical-intake-clearance',
    demoId: 'demo_clinical_intake',
    projectId: 'multi-country-clinical-intake-clearance',
    title: 'Multi-Country Clinical Intake & Insurance Clearance',
    shortTitle: 'Clinical Intake Clearance',
    domainSubtitle: '5-Country European Clinics (NL/DK/UK/SE/NO) | Privacy & Payer Rules',
    description:
      'Redact CPR, BSN, and NHS numbers locally before referral extraction, inspect auditable per-country CEAP/Duplex thresholds, test clinician holds, and simulate 503 safe queuing.',
    accent: 'teal',
    defaultTheme: 'light',
    hasLiveWorker: true,
    legacyPaths: [],
    coldReaderSituation:
      'Regional vascular clinics across the Netherlands, Denmark, UK, Sweden, and Norway screen daily referrals against distinct insurer and clinical safety criteria.',
    coldReaderBottleneck:
      'Static forms fail on free-text notes across five languages, while prompt-only AI risks leaking national IDs or clearing anticoagulated patients silently.',
  },
  {
    slug: 'sql-generation',
    demoId: 'demo_sql_finetuning',
    projectId: 'mapping-to-sql-gemma',
    title: 'From Business Mapping to SQL',
    shortTitle: 'Mapping to ANSI SQL',
    domainSubtitle: 'On-Premise Banking Data Migrations | 8-Bit LoRA + Rule Normalization',
    description:
      'Compare base vs. fine-tuned SQL across migration patterns, normalize analyst shorthand live with schema-locked preview, and model LoRA VRAM requirements.',
    accent: 'brass',
    defaultTheme: 'dark',
    hasLiveWorker: true,
    legacyPaths: ['/demo-sql-finetuning.html'],
    coldReaderSituation:
      'Banking migration analysts write source-to-target mapping rules in Excel, forcing engineers to hand-code multi-table joins under strict zero-cloud data governance.',
    coldReaderBottleneck:
      'Small untrained local models drop ON join conditions and corrupt CASE expressions, while external APIs are barred from seeing production financial schemas.',
  },
  {
    slug: 'spark-etl-compiler',
    demoId: 'demo_etl_generator',
    projectId: 'enterprise-json-query-enhancer',
    title: 'From Mapping Documents to Data Pipelines',
    shortTitle: 'Spark ETL Compiler',
    domainSubtitle: 'Enterprise Data Engineering | 7-Stage DAG & 10 Pre-Flight Checks',
    description:
      'Compile structured spreadsheets or natural-language mapping briefs into deterministic 7-stage Apache Spark SQL and downloadable DAG JSON with 10 pre-flight validation gates.',
    accent: 'amber',
    defaultTheme: 'dark',
    hasLiveWorker: true,
    legacyPaths: ['/demo-etl-generator.html'],
    coldReaderSituation:
      'Enterprise data teams spend weeks authoring multi-stage Spark orchestration JSONs and risk breaking verified jobs whenever analysts add new source tables mid-sprint.',
    coldReaderBottleneck:
      'Manual JSON editing introduces alias mismatches and broken DAG dependencies that only surface after expensive cluster failures.',
  },
  {
    slug: 'classroom-analytics',
    demoId: 'demo_classroom_cv',
    projectId: 'ai-classroom-monitor',
    title: 'From Classroom Video to Behavioural Insights',
    shortTitle: 'Classroom Video CV',
    domainSubtitle: 'Computer Vision & Media Telemetry | 30 FPS Overlay + Attentiveness Math',
    description:
      'Scrub an interactive 45-second synthetic classroom stream, test custom attentiveness formula weights live, and inspect the structured video frame telemetry payload.',
    accent: 'violet',
    defaultTheme: 'dark',
    hasLiveWorker: false,
    legacyPaths: ['/demo-classroom-cv.html'],
    coldReaderSituation:
      'Training coordinators hold hundreds of hours of recorded lectures with no scalable, objective audit trail for attendance or learner engagement.',
    coldReaderBottleneck:
      'Manual proctor video scrubbing takes hours per cohort and yields subjective, inconsistent notes.',
  },
  {
    slug: 'm365-power-platform',
    demoId: 'demo_power_platform',
    projectId: 'power-apps-leave-expense-portal',
    relatedProjectIds: [
      'canvas-app-performance-rescue',
      'dataverse-hr-onboarding-tracker',
      'copilot-studio-hr-it-policy-bot',
    ],
    title: 'From Manual Workflows to Automated Operations',
    shortTitle: 'M365 & Power Platform',
    domainSubtitle: 'Power Fx Rescue | SharePoint 5k Indexing | Dataverse | Copilot Studio',
    description:
      'Inspect the 9s-to-3s Power Fx delegation rescue, 5-list SharePoint architecture, Try/Catch flow simulator, 1:N Dataverse onboarding model, and live grounded Teams policy bot.',
    accent: 'cobalt',
    defaultTheme: 'dark',
    hasLiveWorker: true,
    legacyPaths: ['/demo-power-platform.html'],
    coldReaderSituation:
      'Operations teams inside Microsoft 365 suffer 9-second Canvas App loads, truncated 500-row searches, email approval bottlenecks, and repetitive Teams policy interruptions.',
    coldReaderBottleneck:
      'Non-delegable Power Fx queries hit client caps silently, and ungrounded chatbots risk inventing HR or expense rules.',
  },
];

export function getDemoBySlug(slug?: string): DemoCatalogItem | undefined {
  if (!slug) return undefined;
  return DEMO_CATALOG.find((d) => d.slug === slug);
}

export function getDemoByProjectId(projectId?: string): DemoCatalogItem | undefined {
  if (!projectId) return undefined;
  return DEMO_CATALOG.find(
    (d) => d.projectId === projectId || d.relatedProjectIds?.includes(projectId)
  );
}
