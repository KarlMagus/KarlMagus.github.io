export interface CapabilityPillar {
  id: string;
  num: string;
  title: string;
  summary: string;
  tools: string;
}

export const CAPABILITY_PILLARS: CapabilityPillar[] = [
  {
    id: 'ai-strategy-advisory',
    num: '01',
    title: 'AI Strategy & Business Advisory',
    summary:
      'Opportunity discovery, business process analysis, feasibility assessment, cost-benefit analysis, build vs. buy evaluation, and value-based prioritisation.',
    tools:
      'Operational Bottleneck Mapping, Build vs. Buy Evaluation, Feasibility & Cost-Benefit Analysis, Unit Economics, Graduated Rollout Planning',
  },
  {
    id: 'business-process-automation',
    num: '02',
    title: 'Business Process Automation',
    summary:
      'Workflow orchestration, process mapping, document intelligence, approval workflows, and operational optimisation across commercial teams.',
    tools:
      'Microsoft Power Automate, n8n, Make, Zapier, Teams Adaptive Cards, Document Intelligence, Automated Escalation & Audit Flows',
  },
  {
    id: 'ai-implementation-engineering',
    num: '03',
    title: 'AI Implementation & Engineering',
    summary:
      'Python-based AI applications, LLM integrations, AI agents, hybrid RAG, multimodal ingestion, structured outputs, and model evaluation harnesses.',
    tools:
      'Python, OpenAI API, Google Gemini, Anthropic Claude, Hybrid RAG, ChromaDB, FAISS, AutoGen, LangGraph, Pydantic, JSON Schema, Model Fine-Tuning (PEFT / LoRA)',
  },
  {
    id: 'enterprise-systems-integration',
    num: '04',
    title: 'Enterprise Systems & Integration',
    summary:
      'Microsoft ecosystem solutions, REST APIs, webhooks, application connectivity, data transformation, and ERP/CRM integration patterns.',
    tools:
      'Microsoft Power Apps (Canvas & Model-Driven), Microsoft Dataverse, Microsoft Copilot Studio, SharePoint Lists, Microsoft Entra ID, Azure MSAL OAuth 2.0, Webhooks, HL7 FHIR R4, Affinity CRM',
  },
  {
    id: 'data-intelligence-decision-support',
    num: '05',
    title: 'Data Intelligence & Decision Support',
    summary:
      'Automated reporting, SQL and Python data pipelines, business intelligence dashboards, and statistical monitoring for operational clarity.',
    tools:
      'Python, Pandas, ANSI SQL, Power BI, Apache Spark DAG Configs, Statistical Process Control (SPC), FLAML Forecasting, PostgreSQL, MySQL, AWS DynamoDB',
  },
  {
    id: 'solution-architecture-delivery',
    num: '06',
    title: 'Solution Architecture & Delivery',
    summary:
      'Independent implementation using AI-assisted software development, full-stack applications, cloud deployment, reliability engineering, and technical documentation.',
    tools:
      'FastAPI, Django (DRF & Channels), Flask, React, TypeScript, Tailwind CSS, AWS (S3, Rekognition), Azure, GCP, Docker, GitHub Actions CI/CD, AI-Assisted Development (Cursor, Claude Code, GitHub Copilot)',
  },
  {
    id: 'ai-enablement-adoption',
    num: '07',
    title: 'AI Enablement & Adoption',
    summary:
      'Corporate workshops, practical employee training, plain-language user guides, stakeholder alignment, cross-functional collaboration, and structured handover.',
    tools:
      'Executive & Staff AI Workshops, Live Champion Handovers, Plain-Language User Guides, Admin Checklists, Markdown Policy Maintenance Workflows',
  },
  {
    id: 'security-governance',
    num: '08',
    title: 'Security & Governance',
    summary:
      'Local data privacy controls, GDPR-aligned PII masking, role-based access control, validation gates, risk assessment, and human-in-the-loop oversight.',
    tools:
      'Local / On-Premise Serving (Ollama), Client-Side PII Vaults (CPR/BSN/NHS/SIRET/IBAN), Role-Based Access Control (RBAC), PostgreSQL Row-Level Security (RLS), SHA-256 Sign-Off Gates, Prompt-Injection & Grounding Guardrails',
  },
];
