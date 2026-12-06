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

export interface WelcomePillar {
  title: string;
  detail: string;
}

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
  welcomeBadge: string;
  welcomeSummary: string;
  welcomePillars: [WelcomePillar, WelcomePillar, WelcomePillar];
  tourCtaLabel: string;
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
    welcomeBadge: 'Zero-Login Interactive Proof-of-Work · 60s Tour',
    welcomeSummary:
      'Built by Ishraq Ahmad. Instead of sending a static slide deck, this 60-second interactive walkthrough shows how to rank automation candidates across e-commerce teams, pair n8n routing with sub-millisecond Python safety gates, ground NL/DE/EN replies in verified policies, and audit a frozen 30-ticket run honestly.',
    welcomePillars: [
      {
        title: '1. Review Any Language',
        detail:
          'Review Dutch or German replies in English with parity-checked order IDs, EUR amounts, and verbatim policy quotes.',
      },
      {
        title: '2. Instant Safety Stops',
        detail:
          'Chemical-mixing questions and prompt-injection tricks stop in under 1 ms with $0 AI spend and escalate to a specialist.',
      },
      {
        title: '3. Honest Frozen Eval',
        detail:
          'Locked v2.1-frozen 30-ticket suite (9/9 safety escalated, $0.00025 LLM token cost/ticket) with observed injection misses logged for v2.2.',
      },
    ],
    tourCtaLabel: 'Start 60-Second Guided Tour',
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
    welcomeBadge: 'Zero-Login Interactive Walkthrough · 4 Scenes',
    welcomeSummary:
      'Built by Ishraq Ahmad. Step into the Property Manager seat across four daily events: unpaid rent with a heating claim, a 14-day Rent Board notice, a 22:41 burst pipe, and a hostile rent-waiver email. See how AI triages and drafts while hard Danish law and accounting code guard every binding call.',
    welcomePillars: [
      {
        title: '1. Danish Rent Law Guard',
        detail:
          'Blocks invalid 335.00 DKK late fees whenever a tenant raises an active repair dispute or statutory deadline.',
      },
      {
        title: '2. Human Sign-Off Lock',
        detail:
          'Urgent leaks move inside a 15-minute undo window; binding legal replies require SHA-256 human signature.',
      },
      {
        title: '3. Exact Krone Ledgers',
        detail:
          'Every contractor e-invoice splits 25% Danish VAT in integer ore with zero floating-point or AI arithmetic.',
      },
    ],
    tourCtaLabel: 'Start 4-Scene Guided Tour',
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
    welcomeBadge: 'Zero-Login Reference Accelerator · 4 Scenes',
    welcomeSummary:
      'Built by Ishraq Ahmad. Standalone chatbot tabs leave investment teams copy-pasting confidential files between cloud folders and Affinity-style CRM. In four interactive scenes, see how a governed pipeline turns EN/FR/IT decks, board packs, and DDQs into clean CRM updates and cited LP answers with zero PII leakage.',
    welcomePillars: [
      {
        title: '1. AI Where It Adds Edge',
        detail:
          'Turns FR/IT/EN pitch decks, board packs, and DDQs into Partner diligence briefs, KPI alerts, and cited LP answers.',
      },
      {
        title: '2. Local Regex PII Masking',
        detail:
          'Strips SIRET, P.IVA, IBANs, and labeled LP names locally via regex while pure code computes exact cash runway and ARR checks.',
      },
      {
        title: '3. Safe CRM Governance',
        detail:
          'Pauses CRM writes automatically on restated ARR conflicts, SFDR exclusions, or 503 model outages.',
      },
    ],
    tourCtaLabel: 'Start 4-Scene Guided Tour',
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
    welcomeBadge: 'Zero-Login Interactive Demo · 60s Walkthrough',
    welcomeSummary:
      'Built by Ishraq Ahmad. Between an ultrasound scan and surgery booking across European clinics, Denmark, the Netherlands, the UK, Sweden, and Norway each enforce distinct insurer rules. In 60 seconds, inspect how local PII masking, multilingual extraction, and auditable country billing rules clear bookings safely.',
    welcomePillars: [
      {
        title: '1. Delete Steps First',
        detail:
          'Cuts 4 manual coordinator-to-finance lookup and re-typing handoffs before touching an AI model.',
      },
      {
        title: '2. Regex ID Masking & Rules',
        detail:
          'Masks CPR, BSN, and NHS IDs locally via regex. Plain country code enforces CEAP, reflux, and split-billing rules (admin PoC).',
      },
      {
        title: '3. Safe Staff Control',
        detail:
          'Blood thinners, missing pre-auth codes, guest roles, or AI outages pause safely for clinic staff.',
      },
    ],
    tourCtaLabel: 'Start 60-Second Guided Tour',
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
    welcomeBadge: 'Zero-Login On-Premise AI Demo · 3 Cases',
    welcomeSummary:
      'Built by Ishraq Ahmad. Banking migration analysts author source-to-target rules in spreadsheets where cloud LLMs are barred from seeing production schemas. Step through three real migration patterns to compare untrained small-model failures against deterministic normalization + 8-bit LoRA Mistral-7B.',
    welcomePillars: [
      {
        title: '1. Base vs. Adapted SQL',
        detail:
          'Inspect side-by-side diffs across COALESCE fallbacks, 3-table sequential joins, and implicit foreign keys.',
      },
      {
        title: '2. Rule Normalizer',
        detail:
          'Expands analyst shorthand into canonical expressions deterministically before local 7B decoding.',
      },
      {
        title: '3. 8.5 GB On-Prem Budget',
        detail:
          'Runs on a single local GPU with $0 external API cost and 100% financial schema confidentiality.',
      },
    ],
    tourCtaLabel: 'Start 3-Case Guided Tour',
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
    welcomeBadge: 'Zero-Login Pipeline Compiler · 3 Steps',
    welcomeSummary:
      'Built by Ishraq Ahmad. Enterprise data teams lose weeks hand-maintaining multi-stage Apache Spark orchestration JSONs. Walk through how structured mapping rows or natural-language briefs compile into a 7-stage Spark DAG protected by 10 deterministic pre-flight validation checks.',
    welcomePillars: [
      {
        title: '1. 7-Stage Spark DAG',
        detail:
          'Generates ingestion, trim/cast standardization, join assembly, target SQL, reconciliation, and audit stages.',
      },
      {
        title: '2. 10 Pre-Flight Checks',
        detail:
          'Catches missing join keys, orphan table aliases, and cyclic dependencies before Spark cluster submission.',
      },
      {
        title: '3. Downloadable JSON',
        detail:
          'Exports deterministic pipeline configs or compiles plain-English analyst briefs via schema-locked extraction.',
      },
    ],
    tourCtaLabel: 'Start 3-Step Guided Tour',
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
      'Training coordinators hold hundreds of hours of recorded lectures with no scalable way to review attendance or classroom distraction patterns without manual scrubbing.',
    coldReaderBottleneck:
      'Manual proctor video scrubbing takes hours per cohort; meanwhile, automated engagement metrics are review heuristics rather than objective psychological measurements.',
    welcomeBadge: 'Zero-Login Computer Vision Demo · 3 Steps',
    welcomeSummary:
      'Built by Ishraq Ahmad. Training coordinators hold hundreds of hours of recorded sessions with no scalable way to review attendance or distraction patterns. Scrub a synthetic 30 FPS lecture stream to see how computer vision separates attendance matching, physical posture/drowsiness alerts, and configurable engagement heuristics (biometric emotion inference in EU classrooms is restricted under EU AI Act Art. 5(1)(f)).',
    welcomePillars: [
      {
        title: '1. Multi-Signal CV Overlay',
        detail:
          'Separates face-matched attendance, physical posture/drowsiness alerts, and phone distraction overlays.',
      },
      {
        title: '2. Transparent Heuristic',
        detail:
          'Computes a configurable engagement heuristic with explicit adjustable weights for human review.',
      },
      {
        title: '3. Frame JSON Export',
        detail:
          'Emits structured second-by-second telemetry payloads with privacy and jurisdictional review notes.',
      },
    ],
    tourCtaLabel: 'Start 3-Step Guided Tour',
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
    welcomeBadge: 'Zero-Login M365 Architecture Suite · 3 Steps',
    welcomeSummary:
      'Built by Ishraq Ahmad. Operations teams inside Microsoft 365 routinely hit slow Canvas App loads, 500-row delegation caps, silent flow failures, and repetitive HR/IT questions. Walk through four production-grade Power Platform patterns unified into one interactive workbench.',
    welcomePillars: [
      {
        title: '1. 9.0s -> 2.9s App Rescue',
        detail:
          'Replaces N+1 LookUp loops and non-delegable filters with Concurrent() preload and server-side indexing.',
      },
      {
        title: '2. 5-List & Try/Catch Flows',
        detail:
          'Separates SharePoint lists cleanly and routes Power Automate connector failures into structured error logs.',
      },
      {
        title: '3. Dataverse & Policy Bot',
        detail:
          'Models 1:N RBAC onboarding tasks and answers Teams policy questions strictly from cited handbook clauses.',
      },
    ],
    tourCtaLabel: 'Start 3-Step Guided Tour',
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
