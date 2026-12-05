export type ImplementationMaturity =
  | 'Production Deployment'
  | 'Client Implementation'
  | 'Proof of Concept';

export type DemoMechanism =
  | 'live-hosted-demo'
  | 'browser-compiler'
  | 'recorded-eval-and-rules'
  | 'synthetic-telemetry'
  | 'architecture-reconstruction';

export type ProjectCategory =
  | 'AI & Agents'
  | 'Workflow & Automation'
  | 'Microsoft & Power Platform'
  | 'Data & Pipelines'
  | 'Web Platforms & SaaS';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'AI & Agents',
  'Workflow & Automation',
  'Microsoft & Power Platform',
  'Data & Pipelines',
  'Web Platforms & SaaS',
];

export interface ProjectRecord {
  id: string;
  title: string;
  summary: string;
  shortDesc: string;
  cardHighlight?: string;
  categories: ProjectCategory[];
  searchTerms?: string[];
  domain: string;
  technologies: string[];
  maturity: ImplementationMaturity;
  websiteUrl?: string;
  demoUrl?: string;
  demoTitle?: string;
  demoDesc?: string;
  demoMechanism?: DemoMechanism;
  demoDisclosure?: string;
  starSummary?: {
    situation: string;
    task: string;
    action: string;
    result: string;
  };
  measuredOutcomes?: string[];
  technicalEvaluations?: string[];
  deliveredCapabilities: string[];
  relatedIds: string[];
  relatedCapabilityIds: string[];
  sections: Array<{
    title: string;
    contentHtml: string;
  }>;
}

export const PORTFOLIO_PROJECTS: ProjectRecord[] = [
  {
    id: 'mapping-to-sql-gemma',
    title: 'Automated SQL Generation Tool',
    summary:
      'Converts analyst Excel mapping sheets into ready-to-run ANSI SQL locally on a single GPU without exposing private banking schemas to external APIs.',
    shortDesc:
      'Replaces days of manual query writing during banking data migrations by letting analysts upload Excel mapping sheets to generate structured ANSI SQL locally with full on-premise privacy.',
    cardHighlight: 'On-premise single-GPU deployment (8.5 GB peak VRAM)',
    categories: ['AI & Agents', 'Data & Pipelines', 'Workflow & Automation'],
    searchTerms: ['banking', 'data migration', 'excel to sql', 'mistral', 'lora', 'on-premise', 'privacy'],
    domain: 'Banking Data Migrations, On-Premise AI & Schema Normalization',
    technologies: [
      'Mistral-7B-Instruct-v0.3',
      'PEFT / 8-bit LoRA',
      'bitsandbytes',
      'PyTorch',
      'Hugging Face SFTTrainer',
      'FastAPI',
      'ANSI SQL',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-sql-finetuning.html',
    demoTitle: 'From Business Mapping to SQL',
    demoDesc:
      'Compare base vs. adapted model SQL outputs, inspect the 700-step convergence curve, estimate LoRA VRAM requirements, and test live client-side rule normalization.',
    demoMechanism: 'recorded-eval-and-rules',
    demoDisclosure:
      'Tab 1 displays recorded benchmark SQL outputs, Tab 2 renders recorded 700-step training loss telemetry and a deterministic VRAM estimator, and Tab 3 runs live client-side rule normalization.',
    starSummary: {
      situation:
        'Banking data migration teams spent days manually coding multi-table SQL queries from complex Excel mapping sheets while strict privacy policies barred sending proprietary schemas to cloud APIs.',
      task:
        'Deliver a self-serve on-premise tool turning analyst spreadsheets into schema-valid ANSI SQL inside JSON on a single 8.5 GB VRAM GPU.',
      action:
        'Benchmarked base Gemma 2B on 50 samples, adapted Mistral-7B-Instruct-v0.3 across 900 JSONL pairs with 8-bit LoRA (r=8, alpha=16), added deterministic pre-inference rule normalization and foreign-key resolution, and built a FastAPI upload portal.',
      result:
        'Reduced cross-entropy training loss from 1.049 to 0.184 (min 0.173 at step 500), replaced slow manual translation with a local browser workflow, and handed over weights and runbooks.',
    },
    technicalEvaluations: [
      'Training cross-entropy loss dropped from 1.049 (step 10) to 0.184 (step 700), reaching 0.173 at step 500 across 900 JSONL pairs.',
      'Quantized 8-bit LoRA (r=8, alpha=16) executes cleanly inside an 8.5 GB peak VRAM envelope with zero external API calls.',
    ],
    deliveredCapabilities: [
      'Self-serve FastAPI upload UI converting Excel/CSV mapping sheets into ANSI SQL and JSON manifests locally.',
      'Pre-inference deterministic normalizer expanding informal analyst shorthand and resolving implicit foreign-key joins.',
      'Enforces dialect-safe INNER, LEFT, and OUTER joins alongside COALESCE null-fallback rules.',
      'Complete weights, codebase, and operational handover walkthrough delivered to the client engineering team.',
    ],
    relatedIds: ['enterprise-json-query-enhancer', 'docuchat-enterprise-agentic-rag'],
    relatedCapabilityIds: ['data-intelligence-decision-support', 'ai-implementation-engineering', 'security-governance'],
    sections: [
      {
        title: 'Business Context & On-Premise Constraint',
        contentHtml: `
          <p>During banking data warehouse migrations, business analysts document source-to-target rules in Excel and CSV workbooks, leaving engineers with days of repetitive SQL authoring. Because strict financial governance forbade external cloud LLM calls, the solution had to run completely inside private single-GPU infrastructure (8.5 GB VRAM).</p>
        `,
      },
      {
        title: 'Deterministic Normalization Before Model Inference',
        contentHtml: `
          <p>Benchmarking base Gemma 2B on 50 initial examples showed fragility on multi-table joins and fallback expressions. Pairing targeted 8-bit LoRA fine-tuning of Mistral-7B-Instruct-v0.3 (900 JSONL pairs) with a deterministic Python pre-processing layer resolved those failure modes:</p>
          <ul>
            <li><strong>Shorthand Standardization:</strong> Expands informal analyst rules into canonical SQL predicates prior to model decoding.</li>
            <li><strong>Implicit Join Resolution:</strong> Reads foreign-key relationships from the schema catalog so omitted join conditions are bound deterministically.</li>
            <li><strong>Zero-Cloud Serving:</strong> Runs locally via FastAPI with <code>$0</code> recurring external token cost.</li>
          </ul>
        `,
      },
      {
        title: 'Delivery & Handover',
        contentHtml: `
          <p>Delivered as a documented local web portal with trained LoRA adapters, setup runbooks, and a live operator walkthrough. You can inspect the recorded outputs and rule normalizer in <a href="/demo-sql-finetuning.html">From Business Mapping to SQL</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'enterprise-json-query-enhancer',
    title: 'Automated Data Pipeline Builder',
    summary:
      'Compiles analyst mapping spreadsheets into 7-stage Apache Spark DAG configs and safely patches newly requested tables into live ETL workflows.',
    shortDesc:
      'Compresses weeks of manual Spark ETL JSON configuration into seconds and protects existing production flows with an Incremental Schema Enhancer and 10 pre-flight validation checks.',
    cardHighlight: '6 to 8 day sprint · 10 automated pre-flight checks',
    categories: ['Data & Pipelines', 'Workflow & Automation', 'AI & Agents'],
    searchTerms: ['etl', 'spark', 'dag', 'data pipeline', 'schema', 'excel', 'gemini', 'flask'],
    domain: 'Enterprise Data Engineering & Automated ETL Configuration',
    technologies: [
      'Google Gemini 2.0 / 2.5 Flash',
      'Python',
      'Flask REST API',
      'Pandas',
      'Apache Spark DAG JSON',
      'AST & JSON Schema Validation',
      'ANSI SQL',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-etl-generator.html',
    demoTitle: 'From Mapping Documents to Data Pipelines',
    demoDesc:
      'Compile synthetic mapping spreadsheets into 7-stage Spark SQL and downloadable DAG JSON manifests, or test Incremental Patch mode directly in your browser.',
    demoMechanism: 'browser-compiler',
    demoDisclosure:
      'Runs a deterministic client-side pipeline compiler in your browser over sample mapping tables without connecting to an external Spark cluster.',
    starSummary: {
      situation:
        'Enterprise migration teams spent 2 to 4 weeks hand-writing multi-stage Spark DAG JSON files and risked regression failures whenever analysts added new source tables mid-project.',
      task:
        'Deliver a self-serve compiler generating valid 7-stage Spark DAG manifests from spreadsheets and safely delta-patching schema updates.',
      action:
        'Built a Python/Flask service combining Gemini Flash extraction with Pandas parsing, deterministic 7-stage DAG assembly, Incremental Schema patching, and 10 pre-flight structural checks within a 6 to 8 day sprint.',
      result:
        'Eliminated manual Spark JSON authoring, caught broken column references pre-cluster, and handed over the repository and setup runbook via live walkthrough.',
    },
    deliveredCapabilities: [
      'Compiles Excel/CSV mapping sheets into standardized 7-stage Spark DAG JSON manifests in seconds.',
      'Incremental Schema Enhancer patches newly added tables or columns into existing DAG configs without modifying verified upstream flows.',
      '10 automated pre-flight validation checks verify DAG acyclicity, flow ordering, column bindings, and SQL syntax before cluster runs.',
      'Partition scoping (Stage 1), parallel extraction (Stages 2 to 5), unified SQL joins with COALESCE handling (Stage 6), and target load (Stage 7).',
    ],
    relatedIds: ['mapping-to-sql-gemma', 'eu-dealflow-crm-sync-engine'],
    relatedCapabilityIds: ['data-intelligence-decision-support', 'solution-architecture-delivery'],
    sections: [
      {
        title: 'Operational Bottleneck & Rapid Delivery Scope',
        contentHtml: `
          <p>After automating individual SQL queries, data engineering teams needed full multi-stage Apache Spark orchestration manifests and a low-risk way to append newly requested source tables without rewriting tested production JSON by hand. Built over a focused 6 to 8 day sprint, this compiler generates cluster-ready manifests directly from mapping workbooks.</p>
        `,
      },
      {
        title: 'Architecture & Safety Gates',
        contentHtml: `
          <ul>
            <li><strong>Deterministic 7-Stage Pipeline Structure:</strong> Separates execution date partition scoping, parallel dataframe extracts, multi-table null-safe joins, and target warehouse persistence.</li>
            <li><strong>Incremental Delta Patching:</strong> Inspects existing DAG JSON manifests and appends only validated delta stages so working upstream jobs remain untouched.</li>
            <li><strong>10 Pre-Flight Checks:</strong> Flags missing flow dependencies, alias collisions, or invalid schema references prior to expensive cluster execution.</li>
          </ul>
          <p>Explore both Full Pipeline and Incremental Patch compilation in <a href="/demo-etl-generator.html">From Mapping Documents to Data Pipelines</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'ai-classroom-monitor',
    title: 'Classroom Attendance & Engagement Monitor',
    summary:
      'Automates recorded lecture review with student face matching, phone and sleeping distraction alerts, annotated video overlays, and a 0 to 100 attentiveness scorecard.',
    shortDesc:
      'Replaces hours of manual lecture video scrubbing by matching enrolled students, spotting distractions, rendering color-coded H.264 overlays, and streaming audited sessions via S3 pre-signed URLs.',
    cardHighlight: '0 to 100 objective attentiveness & distraction telemetry',
    categories: ['AI & Agents', 'Data & Pipelines', 'Web Platforms & SaaS'],
    searchTerms: ['computer vision', 'video analytics', 'classroom', 'attendance', 'aws rekognition', 'opencv', 'django'],
    domain: 'Computer Vision, Cloud Media Processing & Behavioral Analytics',
    technologies: [
      'AWS Rekognition Video',
      'OpenCV',
      'MoviePy',
      'Django 5',
      'AWS DynamoDB',
      'AWS S3 (Pre-Signed URLs)',
      'SQLite',
      'Preact / Vite',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-classroom-cv.html',
    demoTitle: 'From Classroom Video to Behavioural Insights',
    demoDesc:
      'Scrub an interactive 45-second timeline, jump to distraction events, inspect the attentiveness scoring formula, and export frame telemetry JSON.',
    demoMechanism: 'synthetic-telemetry',
    demoDisclosure:
      'Uses synthetic classroom time-series telemetry and the implemented attentiveness scoring formula in your browser; zero real student footage or AWS calls occur.',
    starSummary: {
      situation:
        'Training administrators had hundreds of hours of recorded classes and no scalable, objective way to audit student attendance or engagement without manual proctor review.',
      task:
        'Create a two-step web portal where staff enroll reference photos once, upload lecture recordings, and review annotated video alongside structured scores.',
      action:
        'Built a Django 5 and Preact/Vite platform integrating AWS Rekognition Video (75% confidence face match), OpenCV/MoviePy video overlay rendering, weighted attentiveness scoring, and DynamoDB/S3 signed streaming.',
      result:
        'Replaced manual lecture scrubbing with automated face matching, timestamped phone/sleeping alerts, and HTTP Range playback across S3-hosted annotated videos.',
    },
    deliveredCapabilities: [
      'Matches enrolled student faces against AWS Rekognition Face Collections at a 75% confidence threshold with IoU deduplication for unrecognized visitors.',
      'Computes objective 0 to 100 attentiveness scores (60% facial emotion + 40% forward gaze minus phone distraction penalties).',
      'Multi-frame sleeping alert logic (eye closure >= 80% paired with sustained |Roll| >= 45 deg or |Pitch| >= 35 deg).',
      'Renders H.264 overlay video stored on AWS S3 and streamed via 1-hour pre-signed URLs with DynamoDB frame telemetry.',
    ],
    relatedIds: ['ai-healthcare-scribe', 'ai-quiz-generation-saas'],
    relatedCapabilityIds: ['ai-implementation-engineering', 'solution-architecture-delivery'],
    sections: [
      {
        title: 'Workflow Simplification for Training Administrators',
        contentHtml: `
          <p>Manual lecture review creates a multi-hour bottleneck per cohort. The portal reduces administration to one-time reference photo enrollment followed by video upload, returning annotated playback and a structured session audit log.</p>
        `,
      },
      {
        title: 'Scoring Model & Cloud Video Pipeline',
        contentHtml: `
          <ul>
            <li><strong>Study vs. Distraction Grouping:</strong> Distinguishes laptops and notebooks (study cues) from mobile phones and earbuds (distraction penalties).</li>
            <li><strong>Visual Overlay Rendering:</strong> Server-side OpenCV and MoviePy pipelines composite color-coded bounding boxes cleanly into H.264 streams.</li>
            <li><strong>Secure Media Delivery:</strong> Stores sensitive recordings privately on AWS S3, serving playback strictly via expiring 1-hour pre-signed URLs.</li>
          </ul>
          <p>Interact with the frame telemetry and scoring model in <a href="/demo-classroom-cv.html">From Classroom Video to Behavioural Insights</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'ai-healthcare-scribe',
    title: 'AI-Powered Clinical Reception & Care Coordination',
    summary:
      'Automates 24/7 patient phone scheduling over SIP telephony, WhatsApp confirmations via n8n, and instant lab-to-doctor alerts across three role-restricted portals.',
    shortDesc:
      'Connects a 24/7 conversational AI phone receptionist to HL7 FHIR R4 scheduling APIs, automated n8n WhatsApp workflows, and separate Doctor, Diagnostic Lab, and Operations portals.',
    cardHighlight: '24/7 SIP scheduling, n8n WhatsApp flows & HL7 FHIR R4',
    categories: ['AI & Agents', 'Workflow & Automation', 'Web Platforms & SaaS'],
    searchTerms: ['healthcare', 'clinic', 'voice ai', 'telephony', 'whatsapp', 'n8n', 'fhir', 'doctor portal'],
    domain: 'Healthcare Operations, Voice Scheduling & Clinical Interoperability',
    technologies: [
      'FastAPI',
      'Python',
      'ElevenLabs Conversational AI',
      'SIP Telephony',
      'n8n',
      'WhatsApp API',
      'HL7 FHIR R4',
      'React / Next.js',
      'PostgreSQL (RLS)',
      'AWS S3',
      'Docker',
    ],
    maturity: 'Client Implementation',
    starSummary: {
      situation:
        'Specialty clinics lost bookings to unanswered reception phone lines while staff spent hours manually dispatching WhatsApp reminders and doctors chased diagnostic PDFs across email threads.',
      task:
        'Streamline patient scheduling, automated clinic messaging, and diagnostic report handoffs while isolating sensitive clinical records by staff role.',
      action:
        'Integrated ElevenLabs SIP voice scheduling with FastAPI slot locks and multi-factor caller checks, wired n8n WhatsApp/alert pipelines, and built three Next.js portals backed by HL7 FHIR R4 models and PostgreSQL Row-Level Security.',
      result:
        'Unified inbound call handling, automated WhatsApp confirmations, emergency symptom handoffs, and restricted diagnostic lab uploads inside one auditable platform.',
    },
    deliveredCapabilities: [
      '24/7 AI voice scheduling over SIP telephony with temporary slot locking and phone + name + DOB caller verification.',
      'Keyword and intent safety checks transfer acute emergency symptoms immediately to human clinic staff.',
      'n8n webhook workflows automate WhatsApp booking confirmations, payment links, post-call summaries, and doctor alerts on lab upload.',
      'Three role-scoped Next.js portals (Doctor, Diagnostic Lab, Ops Console) enforcing PostgreSQL RLS and HL7 FHIR R4 interoperability.',
    ],
    relatedIds: ['multi-country-clinical-intake-clearance', 'power-apps-leave-expense-portal'],
    relatedCapabilityIds: ['business-process-automation', 'enterprise-systems-integration', 'security-governance'],
    sections: [
      {
        title: 'Resolving Three Connected Clinic Bottlenecks',
        contentHtml: `
          <p>Reception bottlenecks directly affect patient retention and physician utilization. This system coordinates patients, doctors, and external diagnostic labs without forcing manual follow-up between each step:</p>
          <ul>
            <li><strong>Patients:</strong> Call 24/7, verify identity via phone, name, and date of birth, confirm live doctor slots, and receive WhatsApp confirmation and payment links automatically.</li>
            <li><strong>Doctors:</strong> Access daily schedules, call transcripts, and uploaded lab biomarkers in one Doctor Portal view, issuing lab orders in one click.</li>
            <li><strong>Diagnostic Labs:</strong> Log into a strictly scoped upload portal showing only patient ID, test name, and ordering physician (hiding private clinical notes) to upload PDFs that immediately alert the doctor.</li>
          </ul>
        `,
      },
      {
        title: 'Interoperability & Data Privacy',
        contentHtml: `
          <p>Canonical data entities follow <strong>HL7 FHIR R4</strong> (<code>Patient</code>, <code>Practitioner</code>, <code>Slot</code>, <code>Appointment</code>, <code>ServiceRequest</code>, <code>DiagnosticReport</code>) behind adapter interfaces compatible with standalone clinics or existing hospital HIS APIs, enforced with PostgreSQL Row-Level Security and short-lived S3 signed URLs.</p>
        `,
      },
    ],
  },
  {
    id: 'ai-quiz-generation-saas',
    title: 'Quizentia: AI Assessment & Quiz Platform',
    summary:
      'Production EdTech SaaS turning PDFs, diagrams, YouTube videos, and web articles into editable practice quizzes across four question formats.',
    shortDesc:
      'Live SaaS application at quizentia.com compressing hours of manual assessment authoring into seconds across five content ingestion pipelines, interactive practice, and PDF/JSON/TXT exports.',
    cardHighlight: 'Live production web application at quizentia.com',
    categories: ['Web Platforms & SaaS', 'AI & Agents'],
    searchTerms: ['quizentia', 'edtech', 'saas', 'pdf', 'ocr', 'youtube', 'assessments', 'fastapi', 'react'],
    domain: 'Multimodal Content Ingestion, EdTech SaaS & Self-Serve Workflows',
    technologies: [
      'FastAPI',
      'React 19 / TypeScript',
      'OpenAI GPT-4o & Vision',
      'PyMuPDF',
      'EasyOCR / PyTesseract',
      'Playwright / Trafilatura',
      'Zustand',
      'MySQL 8.0',
      'Docker',
    ],
    maturity: 'Production Deployment',
    websiteUrl: 'https://quizentia.com',
    starSummary: {
      situation:
        'Educators, corporate trainers, and students spent hours manually drafting quiz questions and answer keys from scattered PDF textbooks, diagrams, lecture videos, and web pages.',
      task:
        'Design and launch a live multi-format assessment platform supporting source parsing, inline editing, interactive practice, exports, and account metering.',
      action:
        'Built five FastAPI ingestion pipelines paired with Pydantic-validated GPT-4o and Vision generation, JWT HTTP-only refresh auth, MySQL 8.0 weekly tier quotas, and a React 19 editor.',
      result:
        'Shipped live to production at https://quizentia.com with five supported source types, four interactive exportable question formats, and automated tier usage tracking.',
    },
    deliveredCapabilities: [
      'Five ingestion pipelines: multi-page PDFs (PyMuPDF), up to 5 diagrams/photos (Vision + EasyOCR), YouTube video transcripts, web articles (Playwright/Trafilatura), and raw text.',
      'Generates four editable question formats (MCQ, True/False, Fill in the Blanks, Matching Pairs) validated against Pydantic schemas.',
      'Interactive Practice Mode with instant grading, inline question editing, and jsPDF/JSON/TXT export.',
      'Production SaaS metering with JWT refresh cookie rotation, SlowAPI rate limits, free/paid weekly quotas in MySQL 8.0, and GeoLite2 telemetry.',
    ],
    relatedIds: ['enterprise-pms-innovation-analytics', 'docuchat-enterprise-agentic-rag'],
    relatedCapabilityIds: ['solution-architecture-delivery', 'ai-implementation-engineering'],
    sections: [
      {
        title: 'End-to-End Authoring & Live Product',
        contentHtml: `
          <p>Live at <a href="https://quizentia.com" target="_blank" rel="noopener noreferrer">quizentia.com</a>, Quizentia consolidates document parsing, visual diagram interpretation, question generation, editing, and self-testing into a single workflow for educators and training teams.</p>
        `,
      },
      {
        title: 'Multimodal Pipelines & Production Controls',
        contentHtml: `
          <ul>
            <li><strong>Structured Ingestion:</strong> Repairs PDF hyphenation breaks, extracts text from slides and handwritten diagrams via Vision + OCR, and normalizes video or article transcripts within token limits.</li>
            <li><strong>Commercial Tier Readiness:</strong> Enforces weekly quota allowances in Dockerized MySQL 8.0 alongside HTTP-only refresh token rotation and SlowAPI rate guards.</li>
          </ul>
        `,
      },
    ],
  },
  {
    id: 'enterprise-pms-innovation-analytics',
    title: 'Compelion: Enterprise Strategy & Project Platform',
    summary:
      'Live multi-tenant management platform connecting executive strategic briefs to department execution, Statistical Process Control metrics, risk escalation, and bilingual insights.',
    shortDesc:
      'Live enterprise platform at compelion.com featuring Microsoft Azure MSAL SSO, a 6-level org hierarchy, 5 Gemini planning workflows, SPC analytics, and an English/Arabic CMS.',
    cardHighlight: 'Live multi-tenant enterprise platform at compelion.com',
    categories: ['Web Platforms & SaaS', 'Data & Pipelines', 'AI & Agents', 'Workflow & Automation'],
    searchTerms: ['compelion', 'pmo', 'azure msal', 'sso', 'spc', 'analytics', 'rbac', 'bilingual cms', 'strategy'],
    domain: 'Enterprise Project Governance, Process Analytics & Microsoft SSO',
    technologies: [
      'Django 4.2 / DRF',
      'React 18 / Redux Toolkit',
      'PostgreSQL',
      'Azure MSAL OAuth 2.0',
      'Google Gemini API',
      'FLAML AutoML',
      'Django Channels',
      'Excalidraw',
      'Stripe API',
    ],
    maturity: 'Production Deployment',
    websiteUrl: 'https://compelion.com',
    starSummary: {
      situation:
        'Enterprise leadership and PMO teams struggled to connect high-level strategic plans to departmental task execution, Statistical Process Control metrics, and blocker escalation across spreadsheets.',
      task:
        'Architect and ship a governed multi-tenant strategy and operations platform with Azure SSO, AI planning assistance, real-time collaboration, and bilingual executive publishing.',
      action:
        'Built the Django REST + PostgreSQL backend and React 18 frontend modeling a 6-level organizational hierarchy, 3 RBAC tiers, Azure MSAL SSO, 5 Gemini workflows, SPC and FLAML analytics, WebSocket/Excalidraw rooms, and an English/Arabic CMS.',
      result:
        'Launched live in production at https://compelion.com with Swagger/OpenAPI docs, Stripe billing, and unified visibility from executive strategy to departmental execution.',
    },
    deliveredCapabilities: [
      '6-level nested organizational model (Organizations, Divisions, Departments, Strategic Themes, Teams, Roles) governed by 3 RBAC tiers.',
      'Microsoft Azure MSAL OAuth 2.0 and Google SSO integration alongside Stripe subscription management.',
      '5 structured Gemini workflows (Problem Statement, Idea Generator, Task Breakdown, Scorecard, Executive Report) turning briefs into trackable execution.',
      'Statistical Process Control (SPC) charts, Cost-Benefit Analysis (CBA), FLAML forecasts, automated risk matrix escalations, live Excalidraw collaboration, and EN/AR publishing.',
    ],
    relatedIds: ['autonomous-social-content-engine', 'power-apps-leave-expense-portal'],
    relatedCapabilityIds: ['ai-strategy-advisory', 'enterprise-systems-integration', 'data-intelligence-decision-support'],
    sections: [
      {
        title: 'Multi-Tenant Governance & Microsoft Identity',
        contentHtml: `
          <p>Live at <a href="https://compelion.com" target="_blank" rel="noopener noreferrer">compelion.com</a>, Compelion unifies executive planning and operational delivery under enterprise governance, supporting Microsoft Azure MSAL SSO, Google OAuth 2.0, and role-scoped access across six organizational levels.</p>
        `,
      },
      {
        title: 'Decision Support, AI Breakdown & Collaboration',
        contentHtml: `
          <ul>
            <li><strong>Structured AI Planning:</strong> Five dedicated Gemini workflows decompose strategic briefs into department milestones, tasks, and risk-monitored scorecards.</li>
            <li><strong>Quantitative Process Control:</strong> Built-in SPC charts, Cost-Benefit Analysis, and FLAML forecasting surface delivery variance before deadlines slip.</li>
            <li><strong>Collaborative Workspaces & Bilingual CMS:</strong> Pairs WebSocket chat and embedded Excalidraw whiteboards with an English/Arabic insights publishing system.</li>
          </ul>
        `,
      },
    ],
  },
  {
    id: 'autonomous-social-content-engine',
    title: 'Executive LinkedIn & Podcast Automation Engine',
    summary:
      'Eliminates over 10 hours per week of manual executive publishing by automating web research, a 5-day bilingual queue, dual-speaker audio, and LinkedIn API engagement.',
    shortDesc:
      'Replaces fragmented research and publishing tools with one Django operations console scheduling a 5-day English/Arabic queue of posts, chart-backed articles, TTS podcasts, and comment workflows.',
    cardHighlight: 'Measured workflow target: saves 10+ hours/week',
    categories: ['Workflow & Automation', 'AI & Agents'],
    searchTerms: ['linkedin', 'automation', 'podcast', 'bilingual', 'newsletter', 'django-q2', 'oauth'],
    domain: 'Executive Publishing Operations, Multi-Agent Research & OAuth Integration',
    technologies: [
      'Django 3.2',
      'OpenAI Responses API',
      'PyAutoGen',
      'ChromaDB',
      'Django-Q2',
      'LinkedIn OAuth 2.0',
      'OpenAI TTS / PyDub',
      'Gmail API',
    ],
    maturity: 'Client Implementation',
    starSummary: {
      situation:
        'An executive consulting team spent over 10 hours weekly researching topics, writing English and Arabic posts and deep articles, recording audio, sending newsletters, and managing LinkedIn comments.',
      task:
        'Consolidate research, bilingual drafting, audio/newsletter production, and official LinkedIn API scheduling behind one human-reviewed operations dashboard.',
      action:
        'Built a Django console with OpenAI search + ChromaDB + PyAutoGen research, a midnight Django-Q2 5-day lookahead queue, dual-speaker PyDub podcasts, Gmail newsletters, and LinkedIn OAuth comment chains.',
      result:
        'Shifted operators from blank-page writing to approving pre-built 5-day bilingual queues on a single database-backed scheduler requiring no extra Redis infrastructure.',
    },
    measuredOutcomes: ['Eliminated 10+ hours per week of manual executive research, formatting, and multi-channel publishing work.'],
    deliveredCapabilities: [
      'Daily midnight Django-Q2 scheduler pre-populates a rolling 5-day English and Arabic content queue for human approval.',
      'Research pipeline pairs OpenAI web search, BeautifulSoup scraping, ChromaDB context, and ApexCharts/Mermaid visuals.',
      'Generates alternating two-speaker English/Arabic podcasts (OpenAI TTS + PyDub) and Gmail subscriber newsletters with signed unsubscribe links.',
      'Official LinkedIn OAuth 2.0 integration monitors 60-day token health and runs duplicate-guarded 3-step comment chains linking back to compelion.com insights.',
    ],
    relatedIds: ['enterprise-pms-innovation-analytics', 'multilingual-customer-support-copilot'],
    relatedCapabilityIds: ['business-process-automation', 'ai-implementation-engineering'],
    sections: [
      {
        title: 'Editorial Consolidation & Lookahead Queue',
        contentHtml: `
          <p>Coordinating separate writing, design, podcast, and social scheduling tools consumed entire workdays. By pre-generating today plus four upcoming weekdays every midnight via database-backed <strong>Django-Q2</strong>, stakeholders open a pre-populated queue ready for final review without running a separate Redis broker.</p>
        `,
      },
      {
        title: 'Official API Compliance & Token Hygiene',
        contentHtml: `
          <p>Publishes strictly through official LinkedIn OAuth 2.0 APIs across personal and company pages, alerts admins prior to 60-day OAuth token expiration, cross-links related <a href="https://compelion.com" target="_blank" rel="noopener noreferrer">compelion.com</a> articles, and applies answered-ID deduplication across follow-up comment replies.</p>
        `,
      },
    ],
  },
  {
    id: 'docuchat-enterprise-agentic-rag',
    title: 'Private Contract & Policy Intelligence System',
    summary:
      'On-premise multi-document Q&A workspace enabling legal and HR teams to cross-examine 200+ page contracts and policy manuals with exact page citations.',
    shortDesc:
      'Answers complex compliance and clause-comparison questions across 200+ page PDFs completely locally using Ollama and ChromaDB, enforcing filename and page citations on every answer.',
    cardHighlight: '100% local execution · Verified filename & page citations',
    categories: ['AI & Agents', 'Data & Pipelines'],
    searchTerms: ['contract analysis', 'policy manual', 'legal', 'hr', 'rag', 'local llm', 'ollama', 'citations', 'on-premise'],
    domain: 'Private Document Intelligence, Legal/HR Compliance & Cited Local RAG',
    technologies: [
      'Ollama (Llama 3.1, Mistral)',
      'ChromaDB',
      'Sentence Transformers (all-MiniLM-L6-v2)',
      'PyPDF2',
      'Pydantic',
      'FastAPI',
      'Django',
      'Streamlit',
    ],
    maturity: 'Client Implementation',
    starSummary: {
      situation:
        'Legal, HR, and administration teams spent hours searching across 200+ page vendor contracts and policy manuals while strict confidentiality rules prohibited uploading agreements to cloud chatbots.',
      task:
        'Deliver a strictly local multi-document Q&A workspace supporting multi-PDF clause comparison with verifiable document and page attribution.',
      action:
        'Built an overlapping PyPDF2 chunker preserving section headings and page numbers in ChromaDB, paired with local Ollama inference, Pydantic citation contracts, and dual FastAPI/Streamlit and Django deployments.',
      result:
        'Enabled second-level clause lookup across 200+ page manuals with zero external cloud exposure, enforced filename/page citations, and persistent audit bookmarks.',
    },
    deliveredCapabilities: [
      'Executes 100% on local infrastructure via Ollama (Llama 3.1, Mistral), ChromaDB, and all-MiniLM-L6-v2 embeddings with zero external document uploads.',
      'Supports multi-document selection so teams compare SLA obligations and policy clauses across multiple PDFs in one query.',
      'Pydantic output schema guarantees exact source document filenames and page numbers accompany every generated statement.',
      'Delivered in both lightweight FastAPI + Streamlit and multi-user Django editions with saved clause bookmarks.',
    ],
    relatedIds: ['mapping-to-sql-gemma', 'multilingual-customer-support-copilot'],
    relatedCapabilityIds: ['security-governance', 'ai-implementation-engineering', 'ai-strategy-advisory'],
    sections: [
      {
        title: 'Privacy & Auditability Requirements',
        contentHtml: `
          <p>Legal and HR reviewers cannot verify unattributed summaries or upload sensitive vendor agreements to public LLM endpoints. Preserving exact section headings and page numbers on every chunk inside local <code>ChromaDB</code> collections ensures reviewers jump straight to the underlying clause in seconds.</p>
        `,
      },
      {
        title: 'Dual Deployment Options',
        contentHtml: `
          <ul>
            <li><strong>Single-Team Mode (FastAPI + Streamlit):</strong> Lightweight setup for immediate PDF indexing and side-by-side contract review.</li>
            <li><strong>Enterprise Multi-User Mode (Django):</strong> Adds user authentication, persistent conversation history, and saved bookmarks for recurring audits.</li>
          </ul>
        `,
      },
    ],
  },
  {
    id: 'power-apps-leave-expense-portal',
    title: 'Leave & Expense Approval Portal',
    summary:
      'Internal Power Apps and Power Automate system for ~400 staff that replaced email threads and Excel reconciliation, cutting approval turnaround from days to ~1 day.',
    shortDesc:
      'Governs staff leave and expense workflows inside Microsoft 365 using 5 delegation-safe indexed SharePoint Lists, Teams Adaptive Card approvals with 48-hour escalations, Entra ID security, and Power BI.',
    cardHighlight: '~400 staff · Turnaround cut from days to ~1 day',
    categories: ['Microsoft & Power Platform', 'Workflow & Automation'],
    searchTerms: ['power apps', 'power automate', 'sharepoint', 'power bi', 'teams', 'approvals', 'entra id', 'expense'],
    domain: 'Microsoft Power Platform, SharePoint Scalability & Approval Automation',
    technologies: [
      'Microsoft Power Apps (Canvas)',
      'Power Fx',
      'Microsoft Power Automate',
      'SharePoint Lists',
      'Power BI',
      'Microsoft Teams Adaptive Cards',
      'Microsoft Entra ID',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-power-platform.html#sharepoint',
    demoTitle: 'From Manual Workflows to Automated Operations',
    demoDesc:
      'Inspect the 5 delegation-safe SharePoint Lists, step through normal approvals vs. 48-hour escalations, and test Try/Catch admin error alerts.',
    demoMechanism: 'architecture-reconstruction',
    demoDisclosure:
      'Architectural reconstruction using sample records to replicate the delivered 5-list SharePoint schema, Power Automate approvals, and Try/Catch scopes without exposing confidential client Microsoft 365 tenant data.',
    starSummary: {
      situation:
        'Roughly 400 staff submitted leave and expense requests across scattered emails and shared Excel sheets, causing lost approvals and hours of manual HR reconciliation.',
      task:
        'Build a self-serve portal inside Microsoft 365 enforcing duplicate checks, manager approvals, strict item-level privacy, and turnaround visibility.',
      action:
        'Modeled 5 normalized SharePoint Lists indexed early past 5,000 items, built a role-based Canvas App, automated Teams Adaptive Card approvals with 48-hour escalation under Service Account Connection References, and embedded Power BI.',
      result:
        'Reduced average approval turnaround from days to ~1 day across ~400 staff, removed manual HR reconciliation, and handed over admin checklists and champion training.',
    },
    measuredOutcomes: [
      'Reduced manager approval turnaround from several days to roughly 1 day across ~400 Microsoft 365 users.',
      'Eliminated manual HR Excel reconciliation via automated audit logging and Teams-embedded Power BI reporting.',
    ],
    deliveredCapabilities: [
      '5 relational SharePoint Lists (Requests, Employees, Departments, Request Types, Audit/Log) with Status, Employee, and Created indexed ahead of 5,000 items.',
      'Actionable Microsoft Teams Adaptive Cards and Outlook emails with automated 48-hour reminders and next-level escalation.',
      'Try/Catch Power Automate error scopes under Service Account Connection References prevent broken flows during staff turnover.',
      'Entra ID security groups paired with item-level permissions keep requests private to the requester, manager, and HR.',
    ],
    relatedIds: ['canvas-app-performance-rescue', 'dataverse-hr-onboarding-tracker', 'copilot-studio-hr-it-policy-bot'],
    relatedCapabilityIds: ['enterprise-systems-integration', 'business-process-automation', 'ai-enablement-adoption'],
    sections: [
      {
        title: 'Data-First Design Past SharePoint Thresholds',
        contentHtml: `
          <p>Before designing Canvas App screens, the underlying data layer was modeled across five normalized SharePoint Lists with Lookup and Choice columns, indexing <code>Status</code>, <code>Employee</code>, and <code>Created</code> up front so queries stay delegation-safe past SharePoint's 5,000-item threshold.</p>
        `,
      },
      {
        title: 'Governance, Resilience & Adoption Handover',
        contentHtml: `
          <p>Shipped via <code>Dev -&gt; Test -&gt; Prod</code> Managed Solutions alongside plain-language guides, admin checklists, and champion training. Step through the schema and Try/Catch recovery flow in Tab 2 of <a href="/demo-power-platform.html#sharepoint">From Manual Workflows to Automated Operations</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'dataverse-hr-onboarding-tracker',
    title: 'Employee Onboarding Tracker',
    summary:
      'Model-Driven Power App on Microsoft Dataverse that automatically assigns Day-1 HR, IT, and hiring-manager tasks and tracks completion without chase emails.',
    shortDesc:
      'Replaces fragmented spreadsheets across HR, IT, and hiring managers with a 4-table 1:N Dataverse application that seeds template tasks, alerts owners in Teams, sends overdue digests, and auto-closes completed cases.',
    cardHighlight: '4 relational Dataverse tables & automated Day-1 task seeding',
    categories: ['Microsoft & Power Platform', 'Workflow & Automation'],
    searchTerms: ['dataverse', 'model-driven app', 'hr onboarding', 'it provisioning', 'power automate', 'business rules'],
    domain: 'HR & IT Onboarding Automation on Microsoft Dataverse',
    technologies: [
      'Microsoft Dataverse',
      'Model-Driven Power Apps',
      'Dataverse Business Rules',
      'Microsoft Power Automate',
      'Microsoft Teams',
      'Business Unit Security Roles',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-power-platform.html#dataverse',
    demoTitle: 'From Manual Workflows to Automated Operations',
    demoDesc:
      'Inspect the 4-table 1:N Dataverse schema (Employee, Onboarding Case, Task, Task Template) and task automation lifecycle in Tab 3.',
    demoMechanism: 'architecture-reconstruction',
    demoDisclosure:
      'Architectural reconstruction using sample onboarding entities to demonstrate the 4-table Dataverse model and Power Automate lifecycle while keeping confidential client tenant structures private.',
    starSummary: {
      situation:
        'HR, IT, and hiring managers managed new-hire checklists independently across emails and trackers, leading to missed Day-1 laptop setups and constant status chasing.',
      task:
        'Create one structured system assigning role-specific onboarding tasks automatically with clear overdue visibility and Business Unit privacy.',
      action:
        'Designed a 4-table 1:N Dataverse schema (Employee, Onboarding Case, Task, Task Template) with Business Rules, role-scoped views, Business Unit security roles, and Power Automate task expansion/digest/auto-close flows.',
      result:
        'Gave HR, IT, and managers a single source of truth for every hire and shipped cleanly via Dev/Test/Prod Managed Solutions.',
    },
    deliveredCapabilities: [
      '4-table 1:N Dataverse data model connecting Employee, Onboarding Case, Task, and reusable Task Template records.',
      'Dataverse Business Rules enforce conditional fields and start-date SLA offsets directly at the data layer.',
      'Power Automate seeds Day-1 HR/IT/manager tasks on case creation, posts Teams notifications, sends Outlook overdue digests, and auto-closes finished cases.',
      'Business Unit security roles isolate confidential HR records across standard staff, managers, and HR admins.',
    ],
    relatedIds: ['power-apps-leave-expense-portal', 'copilot-studio-hr-it-policy-bot'],
    relatedCapabilityIds: ['enterprise-systems-integration', 'business-process-automation'],
    sections: [
      {
        title: 'Why Dataverse & Model-Driven Over Spreadsheets',
        contentHtml: `
          <p>Parent-child hire tracking requires strict relational integrity and distinct department queues. Using Dataverse 1:N tables lets HR track overall case readiness while IT sees only hardware and account provisioning tasks due before Day 1.</p>
          <p>Inspect the schema in Tab 3 of <a href="/demo-power-platform.html#dataverse">From Manual Workflows to Automated Operations</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'canvas-app-performance-rescue',
    title: 'Operations App Speed & Scale Rescue',
    summary:
      'Refactored a slow, abandoned inventory Canvas App to eliminate silent delegation caps and N+1 queries, cutting screen load time from ~9 seconds to ~3 seconds.',
    shortDesc:
      'Audited and rescued an inherited Microsoft Power Apps Canvas application by pushing indexed Filter() queries to SharePoint and caching lookups via ClearCollect(), cutting load time by ~67%.',
    cardHighlight: 'Load time cut ~9s to ~3s · 0 delegation warnings',
    categories: ['Microsoft & Power Platform', 'Data & Pipelines'],
    searchTerms: ['power fx', 'delegation', 'canvas app', 'performance optimization', 'clearcollect', 'sharepoint'],
    domain: 'Enterprise App Optimization, Delegation Safety & User Adoption Recovery',
    technologies: [
      'Microsoft Power Apps (Canvas)',
      'Power Fx',
      'SharePoint Delegation & Indexing',
      'Concurrent() / ClearCollect()',
      'Managed Solutions ALM',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-power-platform.html#rescue',
    demoTitle: 'From Manual Workflows to Automated Operations',
    demoDesc:
      'Toggle Before vs. After Power Fx code in Tab 1 to inspect the exact query and caching changes that cut load time from ~9s to ~3s.',
    demoMechanism: 'architecture-reconstruction',
    demoDisclosure:
      'Representative before/after Power Fx refactoring reconstruction using sample table names to protect the client Microsoft 365 environment.',
    starSummary: {
      situation:
        'An inherited operations Canvas App took ~9 seconds to load, missed older inventory items behind silent 500-row delegation caps, and drove staff back to manual spreadsheets.',
      task:
        'Identify and fix performance and data-truncation bottlenecks without unnecessary full-app rewrites so daily staff adoption recovered.',
      action:
        'Rewrote non-delegable Search(AddColumns(...)) calls into indexed server-side Filter() first inside With(), replaced per-row N+1 LookUp() calls with Concurrent(ClearCollect(...)), and streamlined home-screen controls.',
      result:
        'Cut initial load time from ~9s to ~3s (~67% faster), eliminated all delegation warnings, and restored reliable daily staff usage.',
    },
    measuredOutcomes: [
      'Reduced initial screen load time by ~67% (from ~9 seconds down to ~3 seconds) and cleared all delegation warnings.',
      'Resolved silent 500/2,000-row truncation so older inventory records appear consistently.',
    ],
    deliveredCapabilities: [
      'Server-side Filter() on indexed SharePoint columns wrapped inside With() prior to local Search().',
      'One-time Concurrent(ClearCollect(...)) startup caching eliminating per-row gallery network LookUp() bursts.',
      'Deferred secondary admin tables and added explicit loading spinners and error states.',
    ],
    relatedIds: ['power-apps-leave-expense-portal', 'copilot-studio-hr-it-policy-bot'],
    relatedCapabilityIds: ['enterprise-systems-integration', 'ai-strategy-advisory'],
    sections: [
      {
        title: 'Root-Cause Diagnosis Before Rebuilding',
        contentHtml: `
          <p>Rather than pitching a costly full rewrite, targeted formula inspection showed SharePoint itself was fast while client memory was stalled by <code>Search(AddColumns(...))</code> and per-row <code>LookUp()</code> calls inside gallery templates.</p>
          <p>Compare the exact Before vs. After Power Fx refactor in Tab 1 of <a href="/demo-power-platform.html#rescue">From Manual Workflows to Automated Operations</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'copilot-studio-hr-it-policy-bot',
    title: 'HR & IT Service Desk Policy Bot',
    summary:
      'Microsoft Teams agent grounded strictly in approved SharePoint policy libraries that refuses unverified answers and opens service-desk tickets via Power Automate.',
    shortDesc:
      'Deployed inside Microsoft Copilot Studio with 15 to 20 structured staff topics, strict SharePoint knowledge grounding, explicit refusal guardrails, and automated Power Automate service-desk ticket handoff.',
    cardHighlight: 'Grounded Teams Q&A with ticket fallback',
    categories: ['Microsoft & Power Platform', 'AI & Agents', 'Workflow & Automation'],
    searchTerms: ['copilot studio', 'teams chatbot', 'hr', 'it helpdesk', 'sharepoint', 'power automate', 'guardrails'],
    domain: 'Governed Microsoft Teams Self-Service & Helpdesk Escalation',
    technologies: [
      'Microsoft Copilot Studio',
      'Microsoft Teams',
      'SharePoint Knowledge Sources',
      'Microsoft Power Automate',
      'Microsoft Entra ID',
    ],
    maturity: 'Client Implementation',
    demoUrl: '/demo-power-platform.html#dataverse',
    demoTitle: 'From Manual Workflows to Automated Operations',
    demoDesc:
      'Test approved SharePoint policy responses vs. refusal guardrails and automated service-desk ticket handoff in Tab 3.',
    demoMechanism: 'architecture-reconstruction',
    demoDisclosure:
      'Interactive sample conversation flow reconstructing the SharePoint grounding, refusal guardrail, and Power Automate ticket fallback while keeping internal client policy documents confidential.',
    starSummary: {
      situation:
        'HR and IT teams fielded repetitive Teams messages asking questions already answered in SharePoint PDFs, while compliance banned ungrounded generative answers.',
      task:
        'Publish an in-Teams policy assistant strictly bound to approved SharePoint documents with seamless ticket escalation for uncovered edge cases.',
      action:
        'Built 15 to 20 Copilot Studio topics grounded strictly in approved SharePoint libraries, disabled open-web fallback, connected a Power Automate ticket creation flow, and reviewed unanswered query logs post-launch.',
      result:
        'Delivered fast 24/7 in-Teams policy answers without fabricated rules and captured unanswered gaps for systematic policy updates.',
    },
    deliveredCapabilities: [
      '15 to 20 high-frequency topics (leave rules, expense receipts, hardware requests, access resets) inside Microsoft Teams.',
      'Explicit refusal behavior prevents policy fabrication outside approved SharePoint sources.',
      'Power Automate fallback logs a service-desk ticket under Service Account credentials containing user identity and chat transcript.',
      'Post-launch optimization cadence turning unanswered query logs into SharePoint SOP updates.',
    ],
    relatedIds: ['dataverse-hr-onboarding-tracker', 'docuchat-enterprise-agentic-rag'],
    relatedCapabilityIds: ['ai-enablement-adoption', 'enterprise-systems-integration', 'security-governance'],
    sections: [
      {
        title: 'Strict Grounding & Human Fallback',
        contentHtml: `
          <p>When an employee asks about an uncovered policy exception, the bot explicitly states that approved SharePoint documentation does not cover the rule and triggers a Power Automate flow to log a pre-filled helpdesk ticket instead of guessing.</p>
          <p>Try both grounded answers and the refusal-to-ticket fallback in Tab 3 of <a href="/demo-power-platform.html#dataverse">From Manual Workflows to Automated Operations</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'multilingual-customer-support-copilot',
    title: 'Cross-Lingual (NL/DE/EN) Customer Support Copilot',
    summary:
      'Pairs a 6-candidate workflow ROI opportunity map with n8n webhooks, sub-millisecond Python safety gates, hybrid NL/DE/EN policy RAG, and a 30-ticket evaluation suite.',
    shortDesc:
      'Combines commercial workflow prioritization, n8n webhook routing, deterministic Python prompt-injection and chemical/allergen safety checks, and grounded NL/DE/EN policy drafting with key-user KB ownership.',
    cardHighlight: '9/9 safety escalations across 30 unseen tickets',
    categories: ['AI & Agents', 'Workflow & Automation'],
    searchTerms: ['dutch', 'german', 'english', 'customer support', 'n8n', 'rag', 'opportunity map', 'safety gates', 'gemini'],
    domain: 'Multilingual Operations, Workflow ROI Prioritisation & Safety Guardrails',
    technologies: [
      'Python',
      'n8n',
      'Google Gemini',
      'Hybrid RAG',
      'SQLite',
      'React',
      'TypeScript',
    ],
    maturity: 'Proof of Concept',
    demoUrl: 'https://karlmagus.github.io/samako-support-copilot/?mode=portfolio',
    demoTitle: 'Cross-Lingual (NL/DE/EN) Customer Support Copilot',
    demoDesc:
      'Explore the 6-candidate ROI Opportunity Map, run multilingual safety/grounding tests with optional redacted live extraction, and review client handover controls.',
    demoMechanism: 'live-hosted-demo',
    demoDisclosure:
      'Externally hosted interactive proof of concept (?mode=portfolio) pairing pre-verified preset runs with optional live Gemini extraction behind a Cloudflare Worker PII-redaction proxy.',
    starSummary: {
      situation:
        'Multilingual e-commerce support teams handling Dutch, German, and English inboxes faced refund, cancellation, and chemical/allergen edge cases where generic chatbots risked hallucinated promises.',
      task:
        'Prioritise high-ROI support workflows first, pair low-code routing with deterministic safety gates, and let support leads maintain policies without engineering help.',
      action:
        'Built a 6-candidate ROI Opportunity Map, sub-1 ms Python injection and claim-safety gates, hybrid NL/DE/EN Markdown RAG with 5-point citation verification, n8n webhooks, and a locked 30-ticket evaluation suite.',
      result:
        'Verified 9/9 safety escalations across 30 unseen tickets at $0.00025/ticket while enabling support managers to update Markdown policies with zero Python edits.',
    },
    technicalEvaluations: [
      '9/9 safety escalations verified across 30 unseen NL/DE/EN evaluation tickets at $0.00025 estimated inference cost per ticket.',
      'Sub-millisecond Python safety layer intercepts embedded prompt injections and unsafe chemical/allergen advice before draft release.',
    ],
    deliveredCapabilities: [
      '6-candidate ROI Opportunity Map ranking automation candidates by weekly hours saved and operational risk.',
      'n8n webhook orchestration paired with deterministic Python safety checks and 5-point knowledge-base citation verification.',
      'Key-user enablement design allowing support leads to maintain NL/DE/EN Markdown policies and regression tests independently.',
    ],
    relatedIds: ['eu-dealflow-crm-sync-engine', 'autonomous-social-content-engine'],
    relatedCapabilityIds: ['ai-strategy-advisory', 'business-process-automation', 'security-governance'],
    sections: [
      {
        title: 'Opportunity Discovery & Architectural Split',
        contentHtml: `
          <p>Before automating replies blindly, a structured 6-candidate ROI Opportunity Map isolated high-frequency NL/DE/EN ticket drafting from high-risk autonomous refunds. Webhook dispatch stays configurable inside <strong>n8n</strong>, while non-negotiable safety and citation checks execute deterministically in <strong>Python</strong>.</p>
          <p>Open the hosted workbench in <a href="https://karlmagus.github.io/samako-support-copilot/?mode=portfolio" target="_blank" rel="noopener noreferrer">Explore Demo</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'nordic-property-ops-statutory-gate',
    title: 'Nordic Property Ops & Statutory Gate',
    summary:
      'Event-driven property operations state machine separating Danish LLM intake parsing from pure Python rent-law calendars, integer-ore SAF-T vouchers, and SHA-256 human sign-off.',
    shortDesc:
      'Prevents statutory deadline errors and unauthorized ledger writes by isolating AI strictly to unstructured message extraction while deterministic Python enforces Danish Lejeloven calendars, 335.00 DKK caps, and balanced VAT accounting.',
    cardHighlight: '6/6 live evals · 0 unapproved ledger writes',
    categories: ['AI & Agents', 'Data & Pipelines', 'Workflow & Automation'],
    searchTerms: ['property operations', 'danish', 'accounting', 'saf-t', 'sha-256', 'statutory', 'pydantic', 'gemini'],
    domain: 'Statutory Compliance, Deterministic Accounting & Human Sign-Off Systems',
    technologies: [
      'Python',
      'Pydantic',
      'Google Gemini',
      'SAF-T Accounting',
      'SHA-256',
      'React',
      'TypeScript',
    ],
    maturity: 'Proof of Concept',
    demoUrl: 'https://karlmagus.github.io/matrikel-ops-poc/?mode=portfolio',
    demoTitle: 'Nordic Property Ops & Statutory Gate',
    demoDesc:
      'Inspect Danish statutory date calculation, dispute-freeze triggers, integer-ore double-entry vouchers, and live redacted extraction in neutral portfolio mode.',
    demoMechanism: 'live-hosted-demo',
    demoDisclosure:
      'Externally hosted interactive proof of concept (?mode=portfolio) using synthetic Nordic tenancy cases and optional live Gemini parsing after local PII masking.',
    starSummary: {
      situation:
        'Residential property operators face invalid statutory notices and accounting drift whenever probabilistic AI calculates rent-law dates or writes general-ledger entries.',
      task:
        'Prove an auditable AI workflow where language understanding never controls statutory deadlines, legal dispute holds, or financial ledger commits.',
      action:
        'Separated schema-locked Gemini intake parsing from a deterministic Danish banking-day / Lejeloven sec. 182 calendar, dispute-freeze state machine, integer-ore 25% VAT SAF-T voucher engine, and SHA-256 sign-off gate.',
      result:
        'Passed 6/6 live paced Gemini evaluations with 0 PII leaks and 0 unapproved binding writes.',
    },
    technicalEvaluations: [
      '6/6 live paced Gemini evaluations passed with 0 PII leaks and 0 unapproved binding ledger writes.',
    ],
    deliveredCapabilities: [
      'Deterministic Danish banking calendar enforcing 3rd hverdag deadlines, Grundlovsdag exclusions, and the 335.00 DKK reminder cap in Python.',
      'Automatic compliance freeze halts collection notices immediately whenever a tenant dispute signal appears.',
      'Integer-ore 25% VAT double-entry SAF-T voucher builder gated behind explicit SHA-256 human approval.',
    ],
    relatedIds: ['eu-dealflow-crm-sync-engine', 'multi-country-clinical-intake-clearance'],
    relatedCapabilityIds: ['security-governance', 'ai-implementation-engineering', 'data-intelligence-decision-support'],
    sections: [
      {
        title: 'Boundary Between AI Perception & Binding Rules',
        contentHtml: `
          <p>Messy Danish and English tenant emails require language understanding, whereas rent-law notices and VAT double-entry vouchers require exact arithmetic and audit trails. Keeping LLMs strictly on structured intake and locking calendars and accounting in Python eliminates silent hallucination risk.</p>
          <p>Run the interactive state machine via <a href="https://karlmagus.github.io/matrikel-ops-poc/?mode=portfolio" target="_blank" rel="noopener noreferrer">Explore Demo</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'eu-dealflow-crm-sync-engine',
    title: 'DealBridge: EU Deal-Flow & CRM Sync Engine',
    summary:
      'Connects English, French, and Italian board packs and DDQs to CRM updates via local GDPR identifier redaction, Python runway math, and n8n human-approved sync.',
    shortDesc:
      'Masks SIRET, P.IVA, IBANs, and LP identifiers locally prior to multilingual KPI extraction, checks cash runway and CRM ownership conflicts in Python, and stages approved updates via n8n.',
    cardHighlight: '18/18 multilingual pass · 0 PII leaks',
    categories: ['AI & Agents', 'Workflow & Automation', 'Data & Pipelines'],
    searchTerms: ['dealbridge', 'crm', 'affinity', 'gdpr', 'pii redaction', 'french', 'italian', 'n8n', 'venture'],
    domain: 'Multilingual Deal-Flow, GDPR PII Redaction & CRM Integration',
    technologies: [
      'Python',
      'n8n',
      'Google Gemini',
      'GDPR PII Vault',
      'REST APIs',
      'React',
      'TypeScript',
    ],
    maturity: 'Proof of Concept',
    demoUrl: 'https://karlmagus.github.io/360cap-bridge/?mode=portfolio',
    demoTitle: 'DealBridge: EU Deal-Flow & CRM Sync Engine',
    demoDesc:
      'Test local GDPR redaction on EN/FR/IT deal notes, inspect deterministic cash-runway checks, and trace Dry-Run -> Human Sign-Off -> n8n CRM dispatch.',
    demoMechanism: 'live-hosted-demo',
    demoDisclosure:
      'Externally hosted interactive proof of concept (?mode=portfolio) running local client-side PII redaction before optional Gemini extraction on synthetic EU deal packs.',
    starSummary: {
      situation:
        'Cross-border European investment teams review EN/FR/IT board packs containing sensitive SIRET/P.IVA tax numbers, IBANs, and LP names where manual CRM entry lags and blind automation causes owner conflicts.',
      task:
        'Accelerate multilingual deal-pack extraction while protecting EU PII and preventing unapproved CRM overwrites.',
      action:
        'Built a local regex/entity PII vault masking identifiers prior to cloud inference, paired with schema-locked EN/FR/IT extraction, deterministic Python runway/conflict checks, and n8n human-approved CRM sync.',
      result:
        'Achieved 18/18 multilingual benchmark accuracy with 0 PII leaks and 0 unapproved CRM writes.',
    },
    technicalEvaluations: [
      '18/18 EN/FR/IT multilingual extraction and conflict-gating cases passed with 0 PII leaks and 0 unapproved CRM mutations.',
    ],
    deliveredCapabilities: [
      'Local GDPR vault masks SIRET, P.IVA, IBANs, emails, and LP names before external inference and re-hydrates outputs post-check.',
      'Pure-Python financial runway verification and CRM ownership conflict detection prior to partner review.',
      '1-click Dry-Run -> Human Sign-Off -> n8n webhook dispatch pattern for clean CRM integration.',
    ],
    relatedIds: ['nordic-property-ops-statutory-gate', 'multilingual-customer-support-copilot'],
    relatedCapabilityIds: ['enterprise-systems-integration', 'security-governance', 'business-process-automation'],
    sections: [
      {
        title: 'GDPR-Safe Multilingual Normalization',
        contentHtml: `
          <p>Standardizes heterogeneous English, French, and Italian founder updates into one uniform CRM schema without allowing raw European tax IDs or LP names to cross cloud boundaries. Test the live sandbox at <a href="https://karlmagus.github.io/360cap-bridge/?mode=portfolio" target="_blank" rel="noopener noreferrer">Explore Demo</a>.</p>
        `,
      },
    ],
  },
  {
    id: 'multi-country-clinical-intake-clearance',
    title: 'Multi-Country Clinical Intake & Insurance Clearance',
    summary:
      'Automates pre-surgery insurer clearance across NL, DK, UK, SE, and NO using local CPR/BSN/NHS masking, auditable payer criteria, anticoagulant holds, and 503-safe queuing.',
    shortDesc:
      'Masks European national patient IDs locally before multilingual referral extraction, evaluates auditable per-country Duplex/CEAP insurer criteria, and enforces clinician review holds.',
    cardHighlight: '25/25 cross-country pass · 503 outage safe',
    categories: ['AI & Agents', 'Workflow & Automation'],
    searchTerms: ['clinical intake', 'insurance', 'europe', 'gdpr', 'cpr', 'bsn', 'nhs', 'rbac', 'fastapi'],
    domain: 'Cross-Border Clinical Intake, Privacy Masking & Payer Governance',
    technologies: [
      'Python',
      'FastAPI',
      'Google Gemini',
      'GDPR PII Masking',
      'RBAC',
      'React',
      'TypeScript',
    ],
    maturity: 'Proof of Concept',
    demoUrl: 'https://karlmagus.github.io/nhg-veinclear/?mode=portfolio',
    demoTitle: 'Multi-Country Clinical Intake & Insurance Clearance',
    demoDesc:
      'Inspect 5-country NL/DK/UK/SE/NO insurer rules, local patient-ID masking, mandatory clinician holds, and 503 outage resilience in neutral portfolio mode.',
    demoMechanism: 'live-hosted-demo',
    demoDisclosure:
      'Externally hosted interactive proof of concept (?mode=portfolio) using synthetic clinical referral cases and local national-ID masking prior to optional inference.',
    starSummary: {
      situation:
        'Cross-border European clinics process referrals across five national health and insurance regimes where leaking patient national IDs or misapplying Duplex/CEAP rules causes compliance risk and claim denials.',
      task:
        'Demonstrate safe intake automation combining local patient-ID redaction, transparent country payer logic, clinical escalations, and outage safety.',
      action:
        'Implemented client-side CPR/BSN/NHS masking, multilingual extraction, a deterministic 5-country NL/DK/UK/SE/NO payer engine, anticoagulant/contradiction holds, RBAC sign-off, and 503 deterministic queuing.',
      result:
        'Passed all 25 cross-country evaluation cases with 0 unmasked ID leaks and 0 unapproved clearances during simulated AI outages.',
    },
    technicalEvaluations: [
      '25/25 cross-country NL/DK/UK/SE/NO payer rule and safety-hold cases passed with 0 PII leaks and safe queueing under simulated 503 outages.',
    ],
    deliveredCapabilities: [
      'Masks Danish CPR, Dutch BSN, UK NHS, and Nordic personal identifiers locally prior to any model call.',
      'Evaluates auditable per-country CEAP and Duplex criteria deterministically rather than hiding thresholds in prompts.',
      'Triggers mandatory clinician holds on anticoagulant flags, pregnancy, or contradictory clinical notes.',
    ],
    relatedIds: ['ai-healthcare-scribe', 'nordic-property-ops-statutory-gate'],
    relatedCapabilityIds: ['security-governance', 'enterprise-systems-integration', 'ai-implementation-engineering'],
    sections: [
      {
        title: 'Safety Holds & Outage Resilience',
        contentHtml: `
          <p>Making payer thresholds explicit in auditable rules lets coordinators and compliance officers verify every recommendation. Simulated <code>503</code> AI outages automatically fall back to safe human queues without stalling clinic operations. Try it at <a href="https://karlmagus.github.io/nhg-veinclear/?mode=portfolio" target="_blank" rel="noopener noreferrer">Explore Demo</a>.</p>
        `,
      },
    ],
  },
];

export function getProjectById(id: string): ProjectRecord | undefined {
  return PORTFOLIO_PROJECTS.find((p) => p.id === id);
}

export function getCategoryCounts(): Array<{ category: ProjectCategory; count: number }> {
  return PROJECT_CATEGORIES.map((category) => ({
    category,
    count: PORTFOLIO_PROJECTS.filter((p) => p.categories.includes(category)).length,
  }));
}

export function getDemoIdFromUrl(demoUrl?: string): string | undefined {
  if (!demoUrl) return undefined;
  if (demoUrl.includes('demo-sql-finetuning')) return 'demo_sql_finetuning';
  if (demoUrl.includes('demo-etl-generator')) return 'demo_etl_generator';
  if (demoUrl.includes('demo-classroom-cv')) return 'demo_classroom_cv';
  if (demoUrl.includes('demo-power-platform')) return 'demo_power_platform';
  if (demoUrl.includes('samako-support-copilot')) return 'demo_multilingual_support';
  if (demoUrl.includes('matrikel-ops-poc')) return 'demo_nordic_property';
  if (demoUrl.includes('360cap-bridge')) return 'demo_dealbridge_crm';
  if (demoUrl.includes('nhg-veinclear')) return 'demo_clinical_intake';
  return undefined;
}
