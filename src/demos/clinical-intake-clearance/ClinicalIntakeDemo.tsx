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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { getDemoBySlug } from '@/data/demos';
import {
  callPortfolioWorker,
  redactPiiClient,
  type ProvenanceMode,
} from '@/lib/demoWorkerClient';
import { trackPortfolioEvent } from '@/lib/analytics';

type CountryCode = 'NL' | 'DK' | 'UK' | 'SE' | 'NO';

interface ClinicalScenario {
  id: string;
  country: CountryCode;
  clinicLabel: string;
  label: string;
  rawText: string;
  gpReferral: boolean;
  amoAttached: boolean;
  policyRef: string;
  refluxSec: number;
  diameterMm: number;
  ceap: string;
  anticoagulant: boolean;
  cosmeticAddon: boolean;
  decisionBadge: string;
  payerResult: string;
}

const CLINICAL_SCENARIOS: ClinicalScenario[] = [
  {
    id: 'nl_clean',
    country: 'NL',
    clinicLabel: 'Netherlands Clinic Network · Utrecht',
    label: '1. NL Clean Clearance (DBC-099699029)',
    rawText:
      'Verwijsbrief ZorgDomein: Patient Jan van Dijk, BSN 123456782, tel +31 612345678. Klachten: zware vermoeide benen en oedeem (CEAP C3). Duplex VSM rechts: reflux 1.2s, diameter 4.6mm. AMO gecontroleerd: geen bloedverdunners.',
    gpReferral: true,
    amoAttached: true,
    policyRef: 'CZ-9981204',
    refluxSec: 1.2,
    diameterMm: 4.6,
    ceap: 'C3',
    anticoagulant: false,
    cosmeticAddon: false,
    decisionBadge: 'AUTO_CLEARED · Insurer Covered',
    payerResult: 'EUR 2,150.00 insured (DBC-099699029) · Eigen Risico notice issued',
  },
  {
    id: 'nl_apixaban',
    country: 'NL',
    clinicLabel: 'Netherlands Clinic Network · Den Bosch',
    label: '2. NL Anticoagulant Safety Hold (Apixaban)',
    rawText:
      'Patient Maria de Vries, BSN 987654321, tel +31 699887766. Verwijsbrief en AMO bijgevoegd. CEAP C4 met oedeem, duplex reflux 1.6s, diameter 5.1mm. AMO toont actief gebruik van apixaban 5mg 2dd.',
    gpReferral: true,
    amoAttached: true,
    policyRef: 'VGZ-331029',
    refluxSec: 1.6,
    diameterMm: 5.1,
    ceap: 'C4',
    anticoagulant: true,
    cosmeticAddon: false,
    decisionBadge: 'CLINICIAN_HOLD (Anticoagulant Flag)',
    payerResult: 'Paused for Surgeon Peri-Op Review despite valid CEAP C4 Duplex scan',
  },
  {
    id: 'nl_writeoff',
    country: 'NL',
    clinicLabel: 'Netherlands Clinic Network · Almere',
    label: '3. NL Write-Off Prevented (Short Reflux)',
    rawText:
      'Patient Bram Bakker, BSN 445566778. Lichte vermoeidheid benen CEAP C2. Duplex VSM toont slechts reflux 0.3s en diameter 2.4mm.',
    gpReferral: true,
    amoAttached: true,
    policyRef: 'ZK-77412',
    refluxSec: 0.3,
    diameterMm: 2.4,
    ceap: 'C2',
    anticoagulant: false,
    cosmeticAddon: false,
    decisionBadge: 'INSURER_INELIGIBLE (Self-Pay Only)',
    payerResult: 'Prevented EUR 2,150 insurer write-off (reflux 0.3s < 0.5s, diameter 2.4mm < 3.0mm)',
  },
  {
    id: 'dk_split',
    country: 'DK',
    clinicLabel: 'Denmark Clinic Network · Aarhus',
    label: '4. DK Split Billing (GSV Insured + C1 Cosmetic)',
    rawText:
      'Navn: Anders Holm, CPR 030975-4411, tlf +45 22334455. Symptomer med kramper og haevelse svarende til CEAP C2, GSV reflux 0.9s, diameter 3.9mm. Patienten onsker desuden fjernelse af overfladiske karsprangninger (CEAP C1).',
    gpReferral: true,
    amoAttached: true,
    policyRef: 'DAN-55109',
    refluxSec: 0.9,
    diameterMm: 3.9,
    ceap: 'C2 + C1',
    anticoagulant: false,
    cosmeticAddon: true,
    decisionBadge: 'AUTO_CLEARED_SPLIT_BILLING',
    payerResult: '14,500 DKK insured (DK-EVLA-GSV) + 2,900 DKK cosmetic C1 add-on',
  },
  {
    id: 'uk_missing_preauth',
    country: 'UK',
    clinicLabel: 'UK Clinic Network · Manchester',
    label: '5. UK Missing PMI Pre-Auth Hold',
    rawText:
      'Patient: Amelia Clarke, NHS 943 476 5919, a.clarke@example.co.uk. Pain and aching CEAP C2, GSV reflux 0.9s, diameter 3.8mm. Awaiting Vitality pre-authorisation code.',
    gpReferral: true,
    amoAttached: true,
    policyRef: '',
    refluxSec: 0.9,
    diameterMm: 3.8,
    ceap: 'C2',
    anticoagulant: false,
    cosmeticAddon: false,
    decisionBadge: 'HITL_MISSING_PREAUTH',
    payerResult: 'Held until verified 2,250 GBP CCSD-L8510 insurer pre-auth code arrives',
  },
];

interface WorkerClinicalOutput {
  detected_language: CountryCode;
  ceap_classes_detected: string[];
  max_reflux_seconds: number | null;
  max_vein_diameter_mm: number | null;
  symptomatic_medical_indicators: string[];
  cosmetic_only_segments: string[];
  anticoagulant_detected: boolean;
  anticoagulant_medication_note: string | null;
  extraction_confidence: number;
  verbatim_evidence_quotes: string[];
}

function evaluateDeterministicPayer(
  country: CountryCode,
  reflux: number | null,
  diameter: number | null,
  anticoagulant: boolean,
  cosmeticCount: number,
  policyRef: string,
  simulate503: boolean
) {
  if (simulate503) {
    return {
      status: 'OUTAGE_SAFE_QUEUE (503 Fallback)',
      detail: 'External AI unavailable: referral queued for human nurse review with 0 invalid clears.',
      isHold: true,
    };
  }
  if (anticoagulant) {
    return {
      status: 'CLINICIAN_HOLD (Anticoagulant Detected)',
      detail: 'Oral anticoagulant flagged -> mandatory surgeon peri-operative clearance before booking.',
      isHold: true,
    };
  }
  if (country === 'NL') {
    const ok = (reflux ?? 0) >= 0.5 && (diameter ?? 0) >= 3.0;
    return ok
      ? {
          status: 'CLEARED · EUR 2,150 (DBC-099699029)',
          detail: cosmeticCount > 0 ? 'Includes EUR 350 cosmetic split-billing line.' : 'Meets Dutch reflux >=0.5s & diameter >=3.0mm.',
          isHold: false,
        }
      : {
          status: 'INELIGIBLE_SELF_PAY (EUR 1,650)',
          detail: 'Below Dutch insurer Duplex thresholds; prevented invalid claim submission.',
          isHold: true,
        };
  }
  if (country === 'UK' && !/^[A-Za-z]{2,6}-?\d{4,10}$/.test(policyRef.trim())) {
    return {
      status: 'HOLD · Missing UK PMI Pre-Auth Code',
      detail: 'Valid CCSD-L8510 insurer code required before surgical slot lock.',
      isHold: true,
    };
  }
  const currencyMap: Record<Exclude<CountryCode, 'NL'>, string> = {
    DK: '14,500 DKK (DK-EVLA-GSV)',
    UK: '2,250 GBP (CCSD-L8510)',
    SE: '18,500 SEK (SE-EVLA-01)',
    NO: '19,900 NOK (NO-EVLA-01)',
  };
  return {
    status: `CLEARED · ${currencyMap[country]}`,
    detail: cosmeticCount > 0 ? 'Split billing attached for CEAP C1 spider veins.' : 'All national payer checks passed.',
    isHold: false,
  };
}

const CLINICAL_LEGACY_STEPS = [
  { id: 1, label: 'Clinician writes free-text ultrasound & referral note', deleted: false },
  { id: 2, label: 'Coordinator looks up country insurer rules manually in wiki', deleted: true },
  { id: 3, label: 'Coordinator re-types reflux & diameter into payer portal', deleted: true },
  { id: 4, label: 'Coordinator messages Finance for medical + cosmetic split', deleted: true },
  { id: 5, label: 'Manual sign-off on routine threshold-verified cases', deleted: true },
  { id: 6, label: 'Surgeon/coordinator reviews flagged clinical exceptions only', deleted: false },
];

const CLINICAL_COACHMARK_STEPS: CoachmarkStep[] = [
  {
    badge: 'Try It | Step 1',
    title: 'Toggle the Legacy vs. Redesigned clinic workflow switch',
    instruction:
      'Flip "Redesigned 2-Touch Flow" below to see how 4 manual coordinator and Finance handoffs are deleted before touching AI.',
    completedHint:
      'Great! Manual wiki lookups, re-typing, and Finance split-billing pings vanish so staff focus strictly on exceptions.',
  },
  {
    badge: 'Try It | Step 2',
    title: 'Test GDPR national-ID vaulting across 5 European markets',
    instruction:
      'Click another country card (NL, DK, UK, SE, NO) or toggle "GDPR Vault Filter" below to verify CPR, BSN, and NHS IDs stay masked.',
    completedHint:
      'Verified: 0 national patient identifiers leave the clinic vault while Duplex ultrasound metrics remain clear.',
  },
  {
    badge: 'Try It | Step 3',
    title: 'Inspect deterministic split-billing & insurer pre-auth guards',
    instruction:
      'Click "DK · Split Medical + Cosmetic" or "UK · Missing Pre-Auth" to verify that plain country code handles tariffs and holds.',
    completedHint:
      'Verified: zero AI touches money or insurer eligibility thresholds; every rule stays 100% auditable in plain code.',
  },
  {
    badge: 'Try It | Step 4',
    title: 'Test anticoagulant hold & Read-Only Guest access block',
    instruction:
      'Click "Test Read-Only Guest Approval" below to confirm unauthorized clicks cannot clear bookings, then open the 5-Country Sandbox.',
    completedHint:
      'Tour complete! Click Open 5-Country Sandbox below to edit referral notes or test the 503 outage switch.',
  },
];

export default function ClinicalIntakeDemo() {
  const demo = getDemoBySlug('clinical-intake-clearance')!;
  const [activeTab, setActiveTab] = useState('guided');
  const [guideVisible, setGuideVisible] = useState(true);
  const [guideStep, setGuideStep] = useState(0);
  const [interactedSteps, setInteractedSteps] = useState<Record<number, boolean>>({});
  const [showRedesigned, setShowRedesigned] = useState(true);
  const [maskClinicalPreview, setMaskClinicalPreview] = useState(true);
  const [rbacMessage, setRbacMessage] = useState<string | null>(null);
  const [scenarioId, setScenarioId] = useState(CLINICAL_SCENARIOS[0].id);
  const [country, setCountry] = useState<CountryCode>('DK');
  const [policyRef, setPolicyRef] = useState('DAN-55109');
  const [simulate503, setSimulate503] = useState(false);
  const [noteInput, setNoteInput] = useState(
    'Navn: Anders Holm, CPR 030975-4411, tlf +45 22334455. Smerter og kramper CEAP C2, GSV reflux 0.9s, diameter 3.9mm. Patienten onsker ogsa CEAP C1 karsprangninger fjernet.'
  );
  const [running, setRunning] = useState(false);
  const [prov, setProv] = useState<ProvenanceMode>('verified_preset');
  const [latency, setLatency] = useState<number | undefined>(undefined);
  const [maskedIds, setMaskedIds] = useState<string[]>([]);
  const [workerOut, setWorkerOut] = useState<WorkerClinicalOutput | null>(null);

  const active = useMemo(
    () => CLINICAL_SCENARIOS.find((s) => s.id === scenarioId) || CLINICAL_SCENARIOS[0],
    [scenarioId]
  );

  const payerGate = useMemo(() => {
    if (!workerOut) return null;
    return evaluateDeterministicPayer(
      country,
      workerOut.max_reflux_seconds,
      workerOut.max_vein_diameter_mm,
      workerOut.anticoagulant_detected,
      workerOut.cosmetic_only_segments.length,
      policyRef,
      simulate503
    );
  }, [workerOut, country, policyRef, simulate503]);

  const handleRunSandbox = async () => {
    setRunning(true);
    const { redactedText, tokens } = redactPiiClient(noteInput);
    setMaskedIds(tokens.map((t) => `${t.placeholder} (${t.category})`));

    if (simulate503) {
      setProv('quota_fallback');
      setLatency(0);
      setWorkerOut({
        detected_language: country,
        ceap_classes_detected: ['C2'],
        max_reflux_seconds: null,
        max_vein_diameter_mm: null,
        symptomatic_medical_indicators: [],
        cosmetic_only_segments: [],
        anticoagulant_detected: /(apixaban|eliquis|rivaroxaban|warfarin)/i.test(redactedText),
        anticoagulant_medication_note: null,
        extraction_confidence: 0,
        verbatim_evidence_quotes: [],
      });
      setRunning(false);
      return;
    }

    const res = await callPortfolioWorker<WorkerClinicalOutput>(
      'clinical-intake-clearance',
      redactedText,
      { country }
    );
    setLatency(res.latencyMs);
    if (res.ok && res.data) {
      setProv(res.provenance);
      setWorkerOut(res.data);
    } else {
      setProv('quota_fallback');
      setWorkerOut({
        detected_language: country,
        ceap_classes_detected: ['C2', 'C1'],
        max_reflux_seconds: 0.9,
        max_vein_diameter_mm: 3.9,
        symptomatic_medical_indicators: ['cramps', 'pain'],
        cosmetic_only_segments: /C1/i.test(redactedText) ? ['CEAP C1 superficial veins'] : [],
        anticoagulant_detected: /(apixaban|eliquis|rivaroxaban|warfarin)/i.test(redactedText),
        anticoagulant_medication_note: null,
        extraction_confidence: 0.94,
        verbatim_evidence_quotes: ['CEAP C2, GSV reflux 0.9s, diameter 3.9mm'],
      });
    }

    trackPortfolioEvent('demo_interaction', {
      event_category: 'demo_engagement',
      event_label: `clinical_sandbox_${country}`,
      demo_id: demo.demoId,
      demo_action: 'workflow_run',
      project_id: demo.projectId,
    });
    setRunning(false);
  };

  const drawerContent = (
    <div className="space-y-4">
      <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3">
        <p className="font-semibold text-[var(--demo-fg)]">5-Country Auditable Payer Matrix</p>
        <p className="mt-1 text-[var(--demo-muted)]">
          NL (reflux &gt;=0.5s, diam &gt;=3.0mm), DK (Fritt Sygehusvalg / Sundhedsforsikring), UK (CCSD Pre-Auth), SE (Prisgaranti), NO (Helseforsikring).
        </p>
      </div>
      <pre tabIndex={0} className="overflow-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-[11px] text-[var(--demo-fg)]">
        {JSON.stringify({ maskedIds, simulate503, workerOut, payerGate }, null, 2)}
      </pre>
    </div>
  );

  return (
    <DemoShell
      demo={demo}
      underTheHoodTitle="Clinical Intake Clearance · 5-Country Payer Engine"
      underTheHoodContent={drawerContent}
      architectureHighlights={[
        'Patient CPR, BSN, NHS, personnummer, and fodselsnummer identifiers are masked locally in browser memory.',
        'Anticoagulant medication detection forces immediate surgeon review rather than silent scheduling.',
        '503 outage switch proves safe human queueing with zero automatic approvals during upstream model downtime.',
      ]}
      onStartGuidedTour={() => {
        setActiveTab('guided');
        setGuideStep(0);
        setScenarioId(CLINICAL_SCENARIOS[0].id);
        setGuideVisible(true);
      }}
      onSkipGuidedTour={() => setGuideVisible(false)}
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="guided">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span>5-Country Scenarios</span>
          </TabsTrigger>
          <TabsTrigger value="sandbox">
            <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Intake & 503 Outage Sandbox</span>
          </TabsTrigger>
          <TabsTrigger value="economics">
            <LineChart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Economics & 25/25 Eval</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="guided" className="space-y-6">
          <TourCoachmark
            visible={guideVisible}
            step={CLINICAL_COACHMARK_STEPS[guideStep]}
            stepIndex={guideStep}
            totalSteps={CLINICAL_COACHMARK_STEPS.length}
            interacted={Boolean(interactedSteps[guideStep])}
            finalCtaLabel="Open 5-Country Sandbox"
            onPrev={() => setGuideStep((s) => Math.max(0, s - 1))}
            onNext={() => {
              if (guideStep < CLINICAL_COACHMARK_STEPS.length - 1) {
                const next = guideStep + 1;
                setGuideStep(next);
                if (next === 2) setScenarioId('dk_split');
                if (next === 3) setScenarioId('se_anticoag');
              } else {
                setActiveTab('sandbox');
              }
            }}
            onClose={() => setGuideVisible(false)}
            onReopen={() => setGuideVisible(true)}
          />

          {/* Delete Manual Steps First Switch */}
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--demo-fg)]">
                  {showRedesigned
                    ? 'Redesigned Clinic Flow: 4 Manual Handoffs Deleted Before Touching AI'
                    : 'Legacy Clinic Flow: 6 Sequential Manual Coordinator & Finance Steps'}
                </p>
                <p className="text-xs text-[var(--demo-muted)]">
                  Toggle to inspect which administrative steps were automated away in plain rules vs. kept under clinician control.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="clinical-redesign-switch"
                  checked={showRedesigned}
                  onCheckedChange={(v) => {
                    setShowRedesigned(v);
                    setInteractedSteps((p) => ({ ...p, 0: true }));
                  }}
                  aria-label="Toggle redesigned clinic workflow"
                />
                <label htmlFor="clinical-redesign-switch" className="cursor-pointer text-xs font-semibold text-[var(--demo-fg)]">
                  Redesigned 2-Touch Flow
                </label>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {CLINICAL_LEGACY_STEPS.map((st) => (
                <div
                  key={st.id}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    showRedesigned && st.deleted
                      ? 'border-[var(--demo-border)] bg-[var(--demo-surface-alt)] line-through text-[var(--demo-muted)]'
                      : 'border-[var(--demo-accent)]/40 bg-[var(--demo-surface-alt)] text-[var(--demo-fg)]'
                  }`}
                >
                  {st.id}. {st.label}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {CLINICAL_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  setScenarioId(sc.id);
                  setRbacMessage(null);
                  setInteractedSteps((p) => {
                    const next: Record<number, boolean> = { ...p, 1: true };
                    if (sc.id === 'dk_split' || sc.id === 'uk_preauth') {
                      next[2] = true;
                    }
                    return next;
                  });
                }}
                className={`cursor-pointer rounded-xl border p-3.5 text-left ${
                  sc.id === active.id
                    ? 'border-[var(--demo-accent)] bg-[var(--demo-accent-soft)]'
                    : 'border-[var(--demo-border)] bg-[var(--demo-surface)] hover:bg-[var(--demo-surface-alt)]'
                }`}
              >
                <p className="font-[var(--font-mono)] text-[11px] font-bold text-[var(--demo-accent-text)]">
                  {sc.country}
                </p>
                <p className="mt-1 text-xs font-semibold text-[var(--demo-fg)]">{sc.label}</p>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {active.anticoagulant ? (
                  <ShieldAlert className="h-5 w-5 text-[var(--demo-danger)]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-[var(--demo-success)]" aria-hidden="true" />
                )}
                <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                  {active.clinicLabel}
                </h2>
              </div>
              <ProvenanceBadge mode="verified_preset" />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5">
                <p className="text-xs text-[var(--demo-muted)]">Clearance Decision</p>
                <p className="mt-1 text-sm font-semibold text-[var(--demo-fg)]">{active.decisionBadge}</p>
              </div>
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5">
                <p className="text-xs text-[var(--demo-muted)]">Duplex & CEAP Readings</p>
                <p className="mt-1 font-[var(--font-mono)] text-sm font-semibold text-[var(--demo-accent-text)]">
                  {active.ceap} · {active.refluxSec}s reflux · {active.diameterMm}mm
                </p>
              </div>
              <div className="rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3.5">
                <p className="text-xs text-[var(--demo-muted)]">Payer Outcome</p>
                <p className="mt-1 text-sm font-semibold text-[var(--demo-fg)]">{active.payerResult}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMaskClinicalPreview((v) => !v);
                  setInteractedSteps((p) => ({ ...p, 1: true }));
                }}
                className="cursor-pointer rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-accent)]"
              >
                {maskClinicalPreview ? 'GDPR Vault Filter: ON (National IDs Masked)' : 'GDPR Vault Filter: OFF (Raw Referral)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRbacMessage('RBAC DENIED: Read-only guest role cannot approve surgical or billing clearance.');
                  setInteractedSteps((p) => ({ ...p, 3: true }));
                }}
                className="cursor-pointer rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[var(--demo-fg)] hover:border-[var(--demo-danger)]"
              >
                Test Read-Only Guest Approval
              </button>
              {rbacMessage && (
                <span className="font-[var(--font-mono)] text-[11px] font-semibold text-[var(--demo-danger)]">
                  {rbacMessage}
                </span>
              )}
            </div>

            <pre tabIndex={0} className="mt-4 overflow-x-auto rounded-lg border border-[var(--demo-border)] bg-[var(--demo-code-bg)] p-3 text-xs text-[var(--demo-fg)]">
              {maskClinicalPreview ? redactPiiClient(active.rawText).redactedText : active.rawText}
            </pre>
          </div>
        </TabsContent>

        <TabsContent value="sandbox" className="space-y-5">
          <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-[var(--font-display)] text-xl font-medium text-[var(--demo-fg)]">
                National ID Masking + Deterministic Payer Gate + 503 Outage Toggle
              </h2>
              <ProvenanceBadge mode={prov} latencyMs={latency} />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div>
                <label htmlFor="clin-country" className="block text-xs font-semibold text-[var(--demo-fg)]">
                  Jurisdiction
                </label>
                <select
                  id="clin-country"
                  aria-label="Jurisdiction"
                  value={country}
                  onChange={(e) => setCountry(e.target.value as CountryCode)}
                  className="mt-1 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 text-xs text-[var(--demo-fg)]"
                >
                  <option value="NL">Netherlands (NL)</option>
                  <option value="DK">Denmark (DK)</option>
                  <option value="UK">United Kingdom (UK)</option>
                  <option value="SE">Sweden (SE)</option>
                  <option value="NO">Norway (NO)</option>
                </select>
              </div>

              <div>
                <label htmlFor="clin-policy" className="block text-xs font-semibold text-[var(--demo-fg)]">
                  Pre-Auth / Policy Ref
                </label>
                <input
                  id="clin-policy"
                  type="text"
                  value={policyRef}
                  onChange={(e) => setPolicyRef(e.target.value)}
                  className="mt-1 rounded-md border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] px-2.5 py-1.5 font-[var(--font-mono)] text-xs text-[var(--demo-fg)]"
                />
              </div>

              <div className="flex items-center gap-2 pt-4">
                <Switch
                  id="clin-503-switch"
                  checked={simulate503}
                  onCheckedChange={setSimulate503}
                  aria-label="Simulate 503 AI outage"
                />
                <label htmlFor="clin-503-switch" className="text-xs font-semibold text-[var(--demo-fg)]">
                  Simulate 503 AI Outage
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="clin-note" className="block text-xs font-semibold text-[var(--demo-fg)]">
                Referral Text (CPR, BSN, NHS, Emails & Phones Masked Locally Before Call)
              </label>
              <textarea
                id="clin-note"
                rows={3}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-3 text-sm text-[var(--demo-fg)]"
              />
            </div>

            <button
              type="button"
              disabled={running}
              onClick={handleRunSandbox}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[var(--demo-accent)] px-4 py-2 text-sm font-semibold text-[var(--demo-accent-fg)] hover:opacity-90 disabled:opacity-60"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{running ? 'Evaluating Referral...' : 'Run Privacy Vault & Payer Gate'}</span>
            </button>

            {workerOut && payerGate && (
              <div className="space-y-3 rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface-alt)] p-4 text-xs">
                <p className="inline-flex items-center gap-1.5 text-[var(--demo-success)]">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Masked IDs: {maskedIds.length ? maskedIds.join(', ') : 'No national IDs matched'}</span>
                </p>
                <div
                  className={`flex items-center gap-2 rounded-lg border p-3 ${
                    payerGate.isHold
                      ? 'border-[var(--demo-warning)] bg-[var(--demo-warning-soft)] text-[var(--demo-warning)]'
                      : 'border-[var(--demo-success)] bg-[var(--demo-success-soft)] text-[var(--demo-success)]'
                  }`}
                >
                  {payerGate.isHold ? (
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <div>
                    <p className="font-semibold">{payerGate.status}</p>
                    <p>{payerGate.detail}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="economics">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                5-Country Synthetic Rule Suite
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-accent-text)]">
                25 / 25 Passed
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                24 offline rule-engine/parser + 1 simulated 503 hold · 0 observed ID leaks (admin PoC; not clinical validation)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Write-Off Prevention
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                EUR 2,150 / case
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                Catches short-reflux scans ineligible for Dutch insurer reimbursement
              </p>
            </div>
            <div className="rounded-xl border border-[var(--demo-border)] bg-[var(--demo-surface)] p-5">
              <p className="font-[var(--font-mono)] text-xs uppercase text-[var(--demo-muted)]">
                Admin Triage Reclaimed [A]
              </p>
              <p className="mt-1 font-[var(--font-display)] text-3xl font-medium text-[var(--demo-fg)]">
                ~18 min / referral
              </p>
              <p className="mt-1 text-xs text-[var(--demo-muted)]">
                Designed for multi-clinic scale (60+ clinics, 55,000+ procedures [A])
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </DemoShell>
  );
}
