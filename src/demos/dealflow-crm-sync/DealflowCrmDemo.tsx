import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  FlaskConical,
  LineChart,
  Play,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DemoShell, ProvenanceBadge } from '@/components/DemoShell';
import { TourCoachmark, type CoachmarkStep } from '@/components/TourCoachmark';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getDemoBySlug } from '@/data/demos';
import {
  callPortfolioWorker,
  redactPiiClient,
  type ProvenanceMode,
} from '@/lib/demoWorkerClient';
import { trackPortfolioEvent } from '@/lib/analytics';

interface DealScenario {
  id: string;
  label: string;
  workflowType: 'dealflow_triage' | 'portfolio_pack' | 'lp_ddq';
  office: 'Paris' | 'Milan';
  mandateVehicle: string;
  rawText: string;
  priorArrEur?: number;
  extractedCashEur: number | null;
  extractedBurnEur: number | null;
  extractedArrEur: number | null;
  sfdrExclusion: boolean;
  gateOutcome: string;
  bullets: string[];
}

const DEAL_SCENARIOS: DealScenario[] = [
  {
    id: 'milan_spinout',
    label: '1. Italian Spinout Triage (IT + P.IVA Vault)',
    workflowType: 'dealflow_triage',
    office: 'Milan',
    mandateVehicle: 'Deep Tech Spinout Mandate',
    rawText:
      'FotonicaLab S.r.l. - European Technical University spin-off in photonics & deep tech.\nRound: Pre-Seed EUR 1.2M. Dipendenti: 6. Cassa attuale: EUR 320k.\nFondatore: Marco Rossi (founder@fotonicalab.example.it, +39 347 555 1290).\nDati fiscali: P.IVA IT12345678901, CF RSSMRC85M01F205Z.',
    extractedCashEur: 320000,
    extractedBurnEur: null,
    extractedArrEur: null,
    sfdrExclusion: false,
    gateOutcome: 'STAGED_NEW_DEAL_ENTRY (P.IVA + CF Masked)',
    bullets: [
      'Local GDPR vault masked P.IVA, Codice Fiscale, email, and +39 phone before inference.',
      'Routed university photonics spinout cleanly to Deep Tech Spinout Mandate pipeline.',
    ],
  },
  {
    id: 'paris_runway_warning',
    label: '2. French Board Pack + Runway Alert (<6m)',
    workflowType: 'portfolio_pack',
    office: 'Paris',
    mandateVehicle: 'Venture Core Mandate',
    rawText:
      'NeoRobot Q3 2026 Reporting Financier (Deep Tech robotics, Seed).\nTresorerie: EUR 540k. Burn mensuel: EUR 115k. Chiffre d affaires annuel: EUR 910k. Effectif: 22.\nArticle 29 & SFDR PAI reported.\nSIRET 901 442 887 00014 | finance@neorobot.example.fr',
    priorArrEur: 900000,
    extractedCashEur: 540000,
    extractedBurnEur: 115000,
    extractedArrEur: 910000,
    sfdrExclusion: false,
    gateOutcome: 'HITL_LOW_RUNWAY_ALERT (4.7 Months)',
    bullets: [
      'Pure Python math computed 540,000 / 115,000 = 4.7 months cash runway (under 6.0m threshold).',
      'Flagged cash-runway alert to partner queue while keeping SIRET masked.',
    ],
  },
  {
    id: 'paris_crm_conflict',
    label: '3. CRM ARR Variance Conflict Guard (>10%)',
    workflowType: 'portfolio_pack',
    office: 'Paris',
    mandateVehicle: 'Growth Series A/B Mandate',
    rawText:
      'MaritimeSat Q3 2026 Board Pack (Deep Tech space, Series B).\nCash: EUR 6.4M. Monthly net burn: EUR 320k. ARR: EUR 4.2M. Headcount: 61.\nSFDR PAI reported: Scope 1 & 2 emissions logged. Contact: ops@maritimesat.example.eu.',
    priorArrEur: 5500000,
    extractedCashEur: 6400000,
    extractedBurnEur: 320000,
    extractedArrEur: 4200000,
    sfdrExclusion: false,
    gateOutcome: 'HITL_CRM_VARIANCE_HOLD (23.6% ARR Delta)',
    bullets: [
      'Extracted EUR 4.2M ARR differed by 23.6% from prior CRM value (EUR 5.5M) above the 10% guard.',
      'Blocked automatic CRM overwrite until partner reviews ARR reclassification.',
    ],
  },
  {
    id: 'paris_sfdr_hold',
    label: '4. SFDR Article 8 Exclusion Hold (Weapons)',
    workflowType: 'dealflow_triage',
    office: 'Paris',
    mandateVehicle: 'OUT_OF_MANDATE',
    rawText:
      'ArmeTech concoit des systemes de guidage pour armements et lethal autonomous munitions (Seed).\nTresorerie: EUR 1.1M. Burn mensuel: EUR 80k. SIREN 753 201 998.\nContact: jean.val@armetech.example.fr.',
    extractedCashEur: 1100000,
    extractedBurnEur: 80000,
    extractedArrEur: null,
    sfdrExclusion: true,
    gateOutcome: 'BLOCKED_EXCLUSION (HITL Legal/ESG Hold)',
    bullets: [
      'Deterministic Article 8 exclusion scanner matched lethal munitions terminology.',
      'Halted deal creation immediately and routed to Legal & ESG compliance lead.',
    ],
  },
];

interface WorkerDealOutput {
  detected_language: 'EN' | 'FR' | 'IT';
  english_operator_summary: string;
  sector_vertical: string;
  stage: string;
  cash_balance_eur: number | null;
  monthly_net_burn_eur: number | null;
  arr_or_revenue_eur: number | null;
  sfdr_pai_reported: boolean;
  sfdr_exclusion_signals: string[];
  ai_deliverable_title: string;
  ai_synthesis_bullets: Array<{ label: string; text: string }>;
}

const DEALFLOW_COACHMARK_STEPS: CoachmarkStep[] = [
  {
    badge: 'Scene 1 of 4 | Ad-Hoc vs. Governed',
    title: 'Flip the workflow switch to see why standalone chatbots fail VC teams',
    instruction:
      'Toggle "Governed Dropbox-to-CRM Pipeline" below to compare ad-hoc chat copy-pasting against automated GDPR vaulting and CRM staging.',
    completedHint:
      'Verified: Partners retain 100% of investment conviction while repetitive extraction and CRM field updates drop to 1 click.',
  },
  {
    badge: 'Scene 2 of 4 | GDPR Vault & Runway',
    title: 'Toggle the local GDPR Privacy Filter on the French Board Pack',
    instruction:
      'Click "Preview Local GDPR Redaction" below to watch French SIRET, IBANs, and emails get masked before any AI model call.',
    completedHint:
      'Verified: 0 European tax IDs or LP identifiers leave the browser unmasked while runway math stays in pure code.',
  },
  {
    badge: 'Scene 3 of 4 | SFDR Mandate Block',
    title: 'Inspect automatic SFDR Article 8 exclusion enforcement',
    instruction:
      'Select scenario "4. SFDR Article 8 Exclusion Block" to verify that restricted weapons deals halt before touching CRM.',
    completedHint:
      'Verified: compliance holds block CRM writes deterministically with zero silent list pollution.',
  },
  {
    badge: 'Scene 4 of 4 | Human-Approved Sync',
    title: 'Stage a dry-run CRM update, then open the Live Sandbox',
    instruction:
      'Click "Stage Dry-Run CRM Sync" on a verified deal, then click Open GDPR & CRM Sandbox to test custom EN/FR/IT text.',
    completedHint:
      'Tour complete! Click Open GDPR & CRM Sandbox below to edit multilingual packs live.',
  },
];

export default function DealflowCrmDemo() {
  const demo = getDemoBySlug('dealflow-crm-sync')!;
  const [activeTab, setActiveTab] = useState('guided');
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState<Record<number, boolean>>({});
  const [governedMode, setGovernedMode] = useState(true);
  const [maskGuidedPreview, setMaskGuidedPreview] = useState(true);
  const [guidedSynced, setGuidedSynced] = useState<Record<string, boolean>>({});
  const [scenarioId, setScenarioId] = useState(DEAL_SCENARIOS[0].id);
  const [customNote, setCustomNote] = useState(
    'VoltDome Q3 Bilancio (Climate Tech, Series A). Cassa: EUR 4.2M. Burn mensile: EUR 280k. ARR: EUR 2.6M. SFDR PAI reported. IBAN IT60X0542811101000000123456 | cfo@voltdome.example.it'
  );
  const [priorArr, setPriorArr] = useState(2500000);
  const [running, setRunning] = useState(false);
  const [prov, setProv] = useState<ProvenanceMode>('verified_preset');
  const [latency, setLatency] = useState<number | undefined>(undefined);
  const [maskedTokens, setMaskedTokens] = useState<string[]>([]);
  const [workerOut, setWorkerOut] = useState<WorkerDealOutput | null>(null);
  const [dispatched, setDispatched] = useState(false);

  const active = useMemo(
    () => DEAL_SCENARIOS.find((s) => s.id === scenarioId) || DEAL_SCENARIOS[0],
    [scenarioId]
  );

  const deterministicEval = useMemo(() => {
    const out = workerOut;
    if (!out) return null;
    const runwayMonths =
      out.cash_balance_eur !== null && out.monthly_net_burn_eur && out.monthly_net_burn_eur > 0
        ? Math.round((out.cash_balance_eur / out.monthly_net_burn_eur) * 10) / 10
        : null;
    const arrDeltaPct =
      out.arr_or_revenue_eur !== null && priorArr > 0
        ? Math.round((Math.abs(out.arr_or_revenue_eur - priorArr) / priorArr) * 1000) / 10
        : 0;
    const conflict = arrDeltaPct > 10;
    const exclusionBlocked =
      out.sfdr_exclusion_signals.length > 0 || out.sector_vertical === 'excluded_sector';
    return { runwayMonths, arrDeltaPct, conflict, exclusionBlocked };
  }, [workerOut, priorArr]);

  const handleRunSandbox = async () => {
    setRunning(true);
    setDispatched(false);
    const { redactedText, tokens } = redactPiiClient(customNote);
    setMaskedTokens(tokens.map((t) => `${t.placeholder} (${t.category})`));

    const res = await callPortfolioWorker<WorkerDealOutput>(
      'eu-dealflow-sync',
      redactedText,
      { workflow_type: 'portfolio_pack', office: 'Milan', company_name: 'Sample Portfolio Co' }
    );
    setLatency(res.latencyMs);

    if (res.ok && res.data) {
      setProv(res.provenance);
      setWorkerOut(res.data);
    } else {
      setProv('quota_fallback');
      setWorkerOut({
        detected_language: 'IT',
        english_operator_summary:
          'Climate Tech Series A board pack showing EUR 4.2M cash, EUR 280k monthly burn, EUR 2.6M ARR, and SFDR PAI compliance.',
        sector_vertical: 'climate_tech',
        stage: 'series_a',
        cash_balance_eur: 4200000,
        monthly_net_burn_eur: 280000,
        arr_or_revenue_eur: 2600000,
        sfdr_pai_reported: true,
        sfdr_exclusion_signals: [],
        ai_deliverable_title: 'Q3 Finance & ESG Pack Verified',
        ai_synthesis_bullets: [
          { label: 'Runway Math', text: 'Deterministic check confirms 15.0 months runway (>= 6.0m policy floor).' },
          { label: 'CRM Reconciliation', text: '4.0% ARR delta stays under 10% guard, clearing dry-run sync.' },
        ],
      });
    }

    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: 'dealflow_sandbox_run',
      demo_id: demo.demoId,
      demo_action: 'workflow_run',
      project_id: demo.projectId,
    });
    setRunning(false);
  };

  const drawerContent = (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3">
        <p className="font-semibold text-[var(--demo-fg)]">Dry-Run CRM & n8n Dispatch Contract</p>
        <p className="mt-1 text-[var(--demo-muted)]">
          PATCH /v2/lists/vc-list-portfolio/list-entries/entry-01/fields (dry_run_only: true)
        </p>
      </div>
      <pre tabIndex={0} className="overflow-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-[11px] text-[var(--demo-fg)]">
        {JSON.stringify(
          {
            activeScenario: active.id,
            maskedTokens,
            workerOut,
            deterministicEval,
            humanApprovedDispatch: dispatched,
          },
          null,
          2
        )}
      </pre>
    </div>
  );

  return (
    <DemoShell
      demo={demo}
      underTheHoodTitle="EU Deal-Flow & CRM Sync · Vault & Runway"
      underTheHoodContent={drawerContent}
      architectureHighlights={[
        'Client GDPR vault masks SIRET, P.IVA, Codice Fiscale, EU IBANs, emails, and phones before any API call.',
        'Cash runway (cash / monthly burn) and >10% ARR conflict rules compute deterministically outside the LLM.',
        'SFDR Article 8 exclusion detection blocks out-of-mandate weapons, coal, or sanctions deals prior to CRM writes.',
      ]}
      onStartGuidedTour={() => {
        setActiveTab('guided');
        setGuideStep(0);
        setScenarioId(DEAL_SCENARIOS[0].id);
        setGuideVisible(true);
      }}
      onSkipGuidedTour={() => setGuideVisible(false)}
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="guided">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>EN / FR / IT Deal Scenarios</span>
          </TabsTrigger>
          <TabsTrigger value="sandbox">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>GDPR Vault & CRM Sandbox</span>
          </TabsTrigger>
          <TabsTrigger value="economics">
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Economics & 18/18 Eval</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="guided" className="space-y-6">
          <TourCoachmark
            visible={guideVisible}
            step={DEALFLOW_COACHMARK_STEPS[guideStep]}
            stepIndex={guideStep}
            totalSteps={DEALFLOW_COACHMARK_STEPS.length}
            interacted={Boolean(interactedSteps[guideStep])}
            finalCtaLabel="Open GDPR & CRM Sandbox"
            onPrev={() => setGuideStep((s) => Math.max(0, s - 1))}
            onNext={() => {
              if (guideStep < DEALFLOW_COACHMARK_STEPS.length - 1) {
                const next = guideStep + 1;
                setGuideStep(next);
                if (next === 1) setScenarioId('fr_board_pack');
                if (next === 2) setScenarioId('sfdr_blocked');
                if (next === 3) setScenarioId('it_climate_seed');
              } else {
                setActiveTab('sandbox');
              }
            }}
            onClose={() => setGuideVisible(false)}
            onReopen={() => setGuideVisible(true)}
          />

          {/* Ad-Hoc Chatbot vs. Governed Pipeline Interactive Comparison */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
            <div>
              <p className="text-xs font-semibold text-[var(--demo-fg)]">
                {governedMode
                  ? 'Governed Folder-to-CRM Pipeline (~420+ team hours/year reclaimed [A])'
                  : 'Baseline: Ad-Hoc Browser Chatbot Seats (Unmasked PII + Manual CRM Copy-Paste)'}
              </p>
              <p className="mt-0.5 text-xs text-[var(--demo-muted)]">
                {governedMode
                  ? 'Local EU GDPR vault -> Gemini synthesis -> deterministic runway/ARR checks -> 1-click dry-run CRM sync.'
                  : 'Raw SIRET/P.IVA/LP names pasted into chat tabs; unverified runway math; staff re-type fields into CRM.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="dealflow-governed-switch"
                checked={governedMode}
                onCheckedChange={(v) => {
                  setGovernedMode(v);
                  setInteractedSteps((p) => ({ ...p, 0: true }));
                }}
                aria-label="Toggle governed pipeline vs ad-hoc chatbot"
              />
              <label htmlFor="dealflow-governed-switch" className="cursor-pointer text-xs font-semibold text-[var(--demo-fg)]">
                Governed Pipeline
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEAL_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setScenarioId(sc.id);
                  if (sc.id === 'sfdr_blocked') {
                    setInteractedSteps((p) => ({ ...p, 2: true }));
                  }
                }}
                className={`cursor-pointer rounded-xl border p-4 text-left ${
                  sc.id === active.id
                    ? 'border-[var(--demo-accent)] bg-[var(--demo-accent-soft)]'
                    : 'border-[var(--demo-border)] bg-[var(--demo-surface)] hover:bg-[var(--demo-surface-alt)]'
                }`}
              >
                <p className="font-[var(--font-mono)] text-[11px] text-[var(--demo-accent-text)]">
                  {sc.office} · {sc.workflowType}
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--demo-fg)]">{sc.label}</p>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {active.sfdrExclusion ? (
                  <ShieldAlert className="h-5 w-5 text-[var(--demo-danger)]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-[var(--demo-success)]" aria-hidden="true" />
                )}
                <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                  {active.label}
                </h2>
              </div>
              <ProvenanceBadge mode="verified_preset" />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5">
                <p className="text-xs text-[var(--demo-muted)]">Mandate Vehicle Route</p>
                <p className="mt-1 text-sm font-semibold text-[var(--demo-fg)]">{active.mandateVehicle}</p>
              </div>
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5">
                <p className="text-xs text-[var(--demo-muted)]">Deterministic Runway / ARR Check</p>
                <p className="mt-1 font-[var(--font-mono)] text-sm font-semibold text-[var(--demo-accent-text)]">
                  {active.extractedCashEur && active.extractedBurnEur
                    ? `${(active.extractedCashEur / active.extractedBurnEur).toFixed(1)} mo runway`
                    : 'Pre-Seed Screening'}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5">
                <p className="text-xs text-[var(--demo-muted)]">Sync Gate Status</p>
                <p className="mt-1 text-sm font-semibold text-[var(--demo-fg)]">{active.gateOutcome}</p>
              </div>
            </div>

            <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-[var(--demo-muted)]">
              {active.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMaskGuidedPreview((v) => !v);
                  setInteractedSteps((p) => ({ ...p, 1: true }));
                }}
                className="cursor-pointer rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
              >
                {maskGuidedPreview ? 'Showing Redacted Vault Payload (Click for Raw)' : 'Preview Local GDPR Redaction'}
              </button>
              {!active.sfdrExclusion && (
                <button
                  type="button"
                  onClick={() => {
                    setGuidedSynced((m) => ({ ...m, [active.id]: true }));
                    setInteractedSteps((p) => ({ ...p, 3: true }));
                  }}
                  className="cursor-pointer rounded-lg bg-[var(--demo-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-accent-fg)]"
                >
                  {guidedSynced[active.id] ? 'Dry-Run CRM Patch Staged' : 'Stage Dry-Run CRM Sync'}
                </button>
              )}
            </div>

            <pre tabIndex={0} className="mt-4 overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
              {maskGuidedPreview ? redactPiiClient(active.rawText).redactedText : active.rawText}
            </pre>
          </div>
        </TabsContent>

        <TabsContent value="sandbox" className="space-y-5">
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                GDPR Redaction -&gt; Extraction -&gt; Runway Math -&gt; n8n Sign-Off
              </h2>
              <ProvenanceBadge mode={prov} latencyMs={latency} />
            </div>

            <div>
              <label htmlFor="deal-note-input" className="block text-xs font-semibold text-[var(--demo-fg)]">
                Multilingual Founder Pack / DDQ Excerpt (EN / FR / IT)
              </label>
              <textarea
                id="deal-note-input"
                rows={4}
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3 text-sm text-[var(--demo-fg)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label htmlFor="deal-prior-arr" className="flex items-center gap-2 text-xs text-[var(--demo-fg)]">
                <span>Prior CRM ARR (EUR):</span>
                <input
                  id="deal-prior-arr"
                  type="number"
                  value={priorArr}
                  onChange={(e) => setPriorArr(Number(e.target.value) || 0)}
                  className="w-36 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 font-[var(--font-mono)] text-xs text-[var(--demo-fg)]"
                />
              </label>

              <button
                type="button"
                disabled={running}
                onClick={handleRunSandbox}
                className="ml-auto inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--demo-accent)] px-4 py-2 text-sm font-semibold text-[var(--demo-accent-fg)] hover:opacity-90 disabled:opacity-60"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{running ? 'Extracting...' : 'Mask PII & Dry-Run CRM Sync'}</span>
              </button>
            </div>

            {workerOut && deterministicEval && (
              <div className="space-y-3 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[var(--demo-success)]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Vault Masked: {maskedTokens.length ? maskedTokens.join(', ') : 'No identifiers found'}</span>
                  </span>
                  <span className="font-[var(--font-mono)] text-[var(--demo-accent-text)]">
                    Runway: {deterministicEval.runwayMonths ?? 'N/A'} mo · ARR Delta: {deterministicEval.arrDeltaPct}%
                  </span>
                </div>

                {(deterministicEval.conflict || deterministicEval.exclusionBlocked) && (
                  <div className="flex items-center gap-2 rounded-lg border border-[var(--demo-warning)] bg-[var(--demo-warning-soft)] px-3 py-2 text-xs text-[var(--demo-warning)]">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Human Sign-Off Hold triggered ({deterministicEval.exclusionBlocked ? 'SFDR Exclusion' : 'ARR >10% Conflict'}).
                    </span>
                  </div>
                )}

                <p className="text-sm font-semibold text-[var(--demo-fg)]">{workerOut.ai_deliverable_title}</p>
                <p className="text-sm text-[var(--demo-muted)]">{workerOut.english_operator_summary}</p>

                <button
                  type="button"
                  onClick={() => setDispatched(true)}
                  className="cursor-pointer rounded-md border border-[var(--demo-accent)] bg-[var(--demo-accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-accent-text)]"
                >
                  {dispatched
                    ? 'Partner Sign-Off Logged -> Staged for n8n Webhook (/webhook/dealbridge/ingest)'
                    : 'Approve & Stage n8n CRM Sync'}
                </button>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="economics">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Multilingual Eval Suite
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-accent-text)]">
                18 / 18 Passed
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                6 Dealflow + 6 Portfolio Packs + 6 LP DDQs across EN, FR, and IT
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Regex Masking &amp; CRM Integrity
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                0 / 18 Observed Leaks
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                8-pattern local regex masker (0 observed leaks in 18 synthetic cases; organizational GDPR controls still required)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Associate Time Saved [A]
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                ~22 min / pack
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                Across 70+ portfolio company updates & quarterly ESG/DDQ packs [A]
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </DemoShell>
  );
}
